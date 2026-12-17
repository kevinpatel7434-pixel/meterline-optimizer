import type { VercelRequest, VercelResponse } from '@vercel/node'
import { connectDB, Report } from './_db.js'
import {
  calculatePublicReport,
  getPublicOrigin,
  publicReportInputSchema,
} from './_public-report.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const parsed = publicReportInputSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Provide valid model and usage details for the report.' })
  }

  let publicReport
  try {
    publicReport = calculatePublicReport(parsed.data.workloads)
  } catch (error) {
    return res.status(422).json({
      error: error instanceof Error ? error.message : 'Could not calculate this report.',
    })
  }

  const forwardedHost = req.headers['x-forwarded-host']
  const host =
    (typeof forwardedHost === 'string' ? forwardedHost : undefined) ??
    req.headers.host
  const forwardedProtocol = req.headers['x-forwarded-proto']
  const protocol =
    typeof forwardedProtocol === 'string' ? forwardedProtocol : undefined
  let publicOrigin: string
  try {
    publicOrigin = getPublicOrigin(host, protocol)
  } catch (error) {
    console.error('Unable to determine public report origin:', error)
    return res.status(500).json({ error: 'Public report URL is not configured correctly.' })
  }

  try {
    await connectDB()
    const saved = await Report.create({ publicReport })
    const id = String(saved._id)
    const shareUrl = new URL(`/report/${id}`, publicOrigin).toString()
    return res.status(201).json({ id, shareUrl })
  } catch (error) {
    console.error('Unable to create public report:', error)
    return res.status(503).json({
      error: 'Public reports are temporarily unavailable. Please try again later.',
    })
  }
}
