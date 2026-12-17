import { describe, expect, it } from 'vitest'
import {
  calculatePublicReport,
  getPublicOrigin,
  publicReportInputSchema,
  publicReportSchema,
  renderPublicReportPage,
} from './_public-report'

const workload = {
  provider: 'OpenAI',
  model: 'GPT-6.3 Astra',
  requestsPerMonth: 10_000,
  inputTokens: 1_000,
  outputTokens: 300,
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  cachedPrefixPercent: 0,
  batchPercent: 0,
} as const

describe('public report data', () => {
  it('rejects contact details and user-defined workload labels from the share payload', () => {
    expect(
      publicReportInputSchema.safeParse({
        workloads: [{ ...workload, name: 'Acme internal bot' }],
        email: 'person@example.com',
        companyName: 'Acme',
      }).success,
    ).toBe(false)
  })

  it('recalculates a PII-free summary from model and volume inputs', () => {
    const report = calculatePublicReport([publicReportInputSchema.parse({ workloads: [workload] }).workloads[0]])

    expect(report.workloads).toHaveLength(1)
    expect(report.workloads[0]).toMatchObject({
      currentModel: { provider: 'OpenAI', name: 'GPT-6.3 Astra' },
      requestsPerMonth: 10_000,
      inputTokens: 1_000,
      outputTokens: 300,
    })
    expect(report.totals.annualSavings).toBe(report.totals.monthlySavings * 12)
    expect(publicReportSchema.safeParse(report).success).toBe(true)
    expect(JSON.stringify(report)).not.toMatch(/email|companyName|Acme/i)
  })

  it('renders shareable Open Graph and Twitter metadata while escaping model text', () => {
    const report = calculatePublicReport([workload])
    report.workloads[0].currentModel.name = '<script>alert(1)</script>'
    const html = renderPublicReportPage(report, 'https://meterline.test/report/1', 'https://meterline.test/api/og?amount=%24100')

    expect(html).toContain('property="og:image"')
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).not.toContain('<script>alert(1)</script>')
  })

  it('builds the canonical origin from configured site URLs or a validated request host', () => {
    expect(getPublicOrigin('meterline.test', 'https')).toBe('https://meterline.test')
    expect(() => getPublicOrigin('attacker.test/path', 'https')).toThrow('Invalid public site host.')
  })
})
