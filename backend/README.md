# SecureScan backend setup

The API uses MySQL for account and scan records. It never writes credentials into source files.

## Requirements

- Node.js 20 or newer
- MySQL 8.0 or a compatible MySQL server
- Python 3 for the optional OWASP ZAP passive integration
- OWASP ZAP only if `SCAN_MODE=zap-passive` is enabled

## Database and environment

From PowerShell at the project root, install the existing dependencies and create your private environment file:

```powershell
npm install
npm --prefix backend install
Copy-Item .env.example .env
```

Edit `.env` and set a random JWT secret and your local MySQL credentials. Never commit `.env`.

Create the database and tables with the MySQL command-line client:

```powershell
Get-Content .\database.sql | mysql --user=root --password --default-character-set=utf8mb4
```

Alternatively, open the root `database.sql` in MySQL Workbench, connect to your local server, and execute the full script. The script creates any missing schema objects and applies additive scan-column migrations; it does not delete user or scan records.

1. In MySQL, create a dedicated account with access only to this database (replace the example password before running):

   ```sql
   CREATE USER 'securescan_app'@'localhost' IDENTIFIED BY '<replace-with-a-unique-strong-password>';
   GRANT SELECT, INSERT, UPDATE, DELETE ON securescan_db.* TO 'securescan_app'@'localhost';
   FLUSH PRIVILEGES;
   ```

   Enter that account and password in `.env`.
2. Replace `JWT_SECRET` with a random value of at least 32 characters. For example, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. Keep `.env` private; it is excluded by `.gitignore`.

The API refuses to start if the JWT secret or MySQL configuration is missing, if it cannot connect to the configured database, or if the required tables/columns have not been created. The root `database.sql` creates missing tables and applies the documented additive migrations without deleting scan or user records.

For MySQL's `caching_sha2_password` authentication, use a current MySQL 8 server and the project's current `mysql2` dependency. Do not downgrade the MySQL account to an insecure authentication plugin to work around a client or TLS setup issue. A remote MySQL connection requires TLS; set `DB_SSL=true` and configure a trusted server certificate.

## Safe scan modes

`SCAN_MODE=demo` is the default. It records a scan and returns clearly labeled sample findings without resolving or contacting the submitted host.

Real scanning is intentionally restricted to **passive ZAP only**. Active scanning is rejected by the API and disabled in the UI. To use the optional scanner:

1. Run ZAP on the same host as this backend, bound to `127.0.0.1` only. Configure an API key and do not expose the ZAP API port to the network.
2. Install Python and set `PYTHON_BIN` if its command is not `python` (`python3` on Unix-like systems).
3. Change `SCAN_MODE=zap-passive`, set `ZAP_API_URL=http://127.0.0.1:8080`, and set the matching `ZAP_API_KEY`.
4. Set `AUTHORIZED_SCAN_HOSTS` to exact hostnames you own and have explicit permission to assess. Do not use wildcard entries. The API checks DNS results and blocks loopback, private, link-local, reserved, and metadata addresses by default.
5. Keep outbound network rules on the ZAP host restricted to those authorized test systems. The allowlist is a safeguard, not a substitute for network egress controls or written authorization.

Private targets are rejected in normal environments. They can only be permitted when `NODE_ENV=development`, `ALLOW_PRIVATE_TARGETS=true`, and the exact host is in `AUTHORIZED_SCAN_HOSTS`; use this only for an isolated test lab. Demo mode is preferable for local development.

## Run

In separate terminals from the project root:

```powershell
npm run backend:dev
npm run dev
```

The Vite development server proxies `/api` to `http://127.0.0.1:5000`. For deployments, configure an HTTPS reverse proxy and set `VITE_API_URL` to the API origin/path. Keep the frontend and API origins in `CLIENT_ORIGIN`.

The API includes a health endpoint at `/api/health`. Run backend unit tests with `npm --prefix backend test` and create a production frontend bundle with `npm run build`.

## API behavior

- Register and login issue an expiring JWT. Private routes require `Authorization: Bearer <token>`.
- A scan request requires `authorization_confirmed: true`; this records the user's confirmation but does not independently prove ownership.
- Scan history is filtered by authenticated user and paginated. Each scan's findings are stored under that scan ID.
- Recommendations are derived from finding types in the signed-in user's completed scans.
- Reports are retrieved from `/api/scans/:id/report`; PDF creation remains in the existing React frontend.
- Dashboard summary metrics, scan activity, and recent findings are retrieved from `/api/dashboard` and scoped to the signed-in user.
