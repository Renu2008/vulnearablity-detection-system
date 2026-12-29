import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

zap_opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def api_call(endpoint, params):
    base = os.environ.get("ZAP_API_URL", "http://127.0.0.1:8080").rstrip("/")
    api_key = os.environ.get("ZAP_API_KEY", "")
    query = dict(params)
    if api_key:
        query["apikey"] = api_key
    request_url = f"{base}/JSON/{endpoint}/?{urllib.parse.urlencode(query)}"
    request = urllib.request.Request(request_url, headers={"Accept": "application/json"})
    with zap_opener.open(request, timeout=15) as response:
        return json.loads(response.read().decode("utf-8"))


def wait_for_spider(scan_id):
    deadline = time.monotonic() + 180
    while time.monotonic() < deadline:
        status = api_call("spider/view/status", {"scanId": scan_id}).get("status", "0")
        if status == "100":
            return
        time.sleep(1)
    raise TimeoutError("The passive ZAP spider exceeded its configured time limit.")


def wait_for_passive_queue():
    deadline = time.monotonic() + 90
    stable_empty = 0
    while time.monotonic() < deadline:
        remaining = api_call("pscan/view/recordsToScan", {}).get("recordsToScan", "0")
        if str(remaining) == "0":
            stable_empty += 1
            if stable_empty >= 3:
                return
        else:
            stable_empty = 0
        time.sleep(1)
    raise TimeoutError("The ZAP passive scan queue did not drain before timeout.")


def main():
    scan_request = json.load(sys.stdin)
    target = scan_request["targetUrl"]
    scan_id = str(scan_request["scanId"])
    parsed_target = urllib.parse.urlparse(target)
    if parsed_target.scheme not in ("http", "https") or not parsed_target.hostname:
        raise ValueError("The validated target URL is invalid.")
    target_origin = f"{parsed_target.scheme}://{parsed_target.netloc}"

    context_name = f"securescan-{scan_id}"
    api_call("context/action/newContext", {"contextName": context_name})
    scope_pattern = f"^{re.escape(target_origin)}(/.*)?$"
    api_call("context/action/includeInContext", {
        "contextName": context_name,
        "regex": scope_pattern,
    })

    try:
        spider = api_call("spider/action/scan", {
            "url": target,
            "contextName": context_name,
            "maxChildren": "50",
            "recurse": "true",
            "subtreeOnly": "true",
        })
        spider_id = spider.get("scan")
        if spider_id is None:
            raise RuntimeError("ZAP did not return a spider scan identifier.")
        wait_for_spider(str(spider_id))
        wait_for_passive_queue()

        alerts = api_call("core/view/alerts", {
            "baseurl": target_origin,
            "start": "0",
            "count": "500",
        }).get("alerts", [])

        findings = []
        for alert in alerts:
            affected_url = alert.get("url", "")
            try:
                parsed_alert = urllib.parse.urlparse(affected_url)
            except ValueError:
                continue
            if f"{parsed_alert.scheme}://{parsed_alert.netloc}" != target_origin:
                continue
            risk_text = str(alert.get("risk", alert.get("riskdesc", ""))).strip()
            risk_value = risk_text.split()[0].capitalize() if risk_text else ""
            if risk_value.isdigit():
                risk_value = {"4": "Critical", "3": "High", "2": "Medium", "1": "Low", "0": "Informational"}.get(risk_value, "Informational")
            if not risk_value:
                risk_value = {"4": "Critical", "3": "High", "2": "Medium", "1": "Low", "0": "Informational"}.get(str(alert.get("riskcode", "0")), "Informational")
            severity = risk_value if risk_value in ("Critical", "High", "Medium", "Low") else "Informational"
            findings.append({
                "vulnerabilityName": str(alert.get("name", "Uncategorized finding"))[:255],
                "severity": severity,
                "affectedUrl": affected_url[:2048],
                "description": str(alert.get("description", "No description was returned by ZAP."))[:10000],
                "potentialImpact": str(alert.get("other", alert.get("riskdesc", "Review this passive scanner finding.")))[:10000],
                "recommendedFix": str(alert.get("solution", "Review the finding and apply an appropriate remediation."))[:10000],
                "detectionStatus": "Detected by ZAP passive scan",
            })
        print(json.dumps(findings))
    finally:
        api_call("context/action/removeContext", {"contextName": context_name})


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
