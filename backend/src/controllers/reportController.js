import { asyncHandler } from '../middleware/asyncHandler.js'
import { getOwnedScan } from '../services/scanRepository.js'

export const getScanReport = asyncHandler(async (request, response) => {
  const scan = await getOwnedScan(request.user.id, request.params.id)
  return response.json({
    report: {
      title: 'Web Application Vulnerability Detection Report',
      generatedAt: new Date().toISOString(),
      scan,
    },
  })
})
