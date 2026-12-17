import type { VercelRequest, VercelResponse } from '@vercel/node'
import { connectDB, Report } from './_db.js'
import {
  formatUsd,
  getPublicOrigin,
  publicReportSchema,
  renderPublicReportPage,
} from './_public-report.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).send('Method not allowed')

  const { id } = req.query
  if (!id || typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).send('A valid report ID is required.')
  }

  try {
    await connectDB()
    const saved = await Report.findById(id).select('publicReport').lean()
    if (!saved?.publicReport) return res.status(404).send('Report not found.')

    const parsedReport = publicReportSchema.safeParse(saved.publicReport)
    if (!parsedReport.success) {
      console.error('Stored public report failed validation:', parsedReport.error)
      return res.status(500).send('This report could not be displayed.')
    }

    const report = parsedReport.data
    const forwardedHost = req.headers['x-forwarded-host']
    const host =
      (typeof forwardedHost === 'string' ? forwardedHost : undefined) ??
      req.headers.host
    const forwardedProtocol = req.headers['x-forwarded-proto']
    const protocol =
      typeof forwardedProtocol === 'string' ? forwardedProtocol : undefined
    const origin = getPublicOrigin(host, protocol)
    const reportUrl = new URL(`/report/${id}`, origin).toString()
    const savings = report.totals.monthlySavings
    const imageUrl = new URL('/api/og', reportUrl)
    imageUrl.searchParams.set('amount', formatUsd(Math.abs(savings)))
    imageUrl.searchParams.set('mode', savings < 0 ? 'cost' : 'savings')
    const html = renderPublicReportPage(report, reportUrl, imageUrl.toString())

    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600')
    return res.status(200).send(html)
  } catch (error) {
    console.error('Unable to render public report:', error)
    return res.status(503).send('Public reports are temporarily unavailable.')
  }
}
