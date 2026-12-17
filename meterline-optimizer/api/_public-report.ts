import { z } from 'zod'
import { PROVIDERS } from '../src/lib/model-tiers.js'
import { analyzeWorkload, type WorkloadAnalysis } from '../src/lib/workload-analysis.js'
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from '../src/lib/workload-options.js'

const publicWorkloadInputSchema = z.object({
  provider: z.enum(PROVIDERS),
  model: z.string().trim().min(1).max(120),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  inputTokens: z.number().finite().min(0).max(1_000_000),
  outputTokens: z.number().finite().min(0).max(1_000_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  cachedPrefixPercent: z.number().finite().min(0).max(100),
  batchPercent: z.number().finite().min(0).max(100),
}).strict()

export const publicReportInputSchema = z.object({
  workloads: z.array(publicWorkloadInputSchema).min(1).max(100),
}).strict()

type PublicWorkloadInput = z.infer<typeof publicWorkloadInputSchema>

export const publicReportSchema = z.object({
  workloads: z.array(z.object({
    currentModel: z.object({ provider: z.string().max(80), name: z.string().max(120) }).strict(),
    recommendedModel: z.object({ provider: z.string().max(80), name: z.string().max(120) }).strict(),
    requestsPerMonth: z.number().finite().min(1),
    inputTokens: z.number().finite().min(0),
    outputTokens: z.number().finite().min(0),
    currentMonthlySpend: z.number().finite(),
    optimizedMonthlySpend: z.number().finite(),
    monthlySavings: z.number().finite(),
  }).strict()).min(1).max(100),
  totals: z.object({
    currentMonthlySpend: z.number().finite(),
    optimizedMonthlySpend: z.number().finite(),
    monthlySavings: z.number().finite(),
    annualSavings: z.number().finite(),
  }).strict(),
}).strict()

export type PublicReport = z.infer<typeof publicReportSchema>

function toPublicWorkload(input: PublicWorkloadInput, index: number): WorkloadAnalysis {
  return analyzeWorkload({
    id: `public-${index + 1}`,
    name: '',
    provider: input.provider,
    model: input.model,
    requestsPerMonth: String(input.requestsPerMonth),
    inputTokens: String(input.inputTokens),
    outputTokens: String(input.outputTokens),
    taskType: input.taskType,
    qualityRequirement: input.qualityRequirement,
    cachedPrefixPercent: String(input.cachedPrefixPercent),
    batchPercent: String(input.batchPercent),
  })
}

export function calculatePublicReport(inputs: PublicWorkloadInput[]): PublicReport {
  const analysis = inputs.map(toPublicWorkload)
  const workloads = analysis.map((line, index) => {
    const input = inputs[index]
    if (!input) throw new Error('Public report workload input is missing.')

    return {
      currentModel: {
        provider: line.currentModel.provider,
        name: line.currentModel.model,
      },
      recommendedModel: {
        provider: line.recommendedModel.provider,
        name: line.recommendedModel.model,
      },
      requestsPerMonth: input.requestsPerMonth,
      inputTokens: input.inputTokens,
      outputTokens: input.outputTokens,
      currentMonthlySpend: line.cost.currentMonthlySpend,
      optimizedMonthlySpend: line.cost.optimizedMonthlySpend,
      monthlySavings: line.cost.totalMonthlySavings,
    }
  })
  const totals = workloads.reduce(
    (sum, workload) => ({
      currentMonthlySpend: sum.currentMonthlySpend + workload.currentMonthlySpend,
      optimizedMonthlySpend: sum.optimizedMonthlySpend + workload.optimizedMonthlySpend,
      monthlySavings: sum.monthlySavings + workload.monthlySavings,
    }),
    { currentMonthlySpend: 0, optimizedMonthlySpend: 0, monthlySavings: 0 },
  )

  return {
    workloads,
    totals: { ...totals, annualSavings: totals.monthlySavings * 12 },
  }
}

export function getPublicOrigin(hostHeader?: string, protocolHeader?: string) {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  const vercelUrl = process.env.VERCEL_URL?.trim()
  if (configuredUrl) {
    const url = new URL(configuredUrl)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error('Public site URL must use HTTP or HTTPS.')
    }
    return url.origin
  }

  const host = hostHeader?.split(',')[0]?.trim() || vercelUrl
  if (!host) throw new Error('Public site host is unavailable.')

  const protocol =
    protocolHeader?.split(',')[0]?.trim() || (vercelUrl ? 'https' : 'http')
  if (protocol !== 'http' && protocol !== 'https') {
    throw new Error('Unsupported public site protocol.')
  }
  const url = new URL(`${protocol}://${host}`)
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Invalid public site host.')
  }
  return url.origin
}

export function formatUsd(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(amount)
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function renderPublicReportPage(
  report: PublicReport,
  reportUrl: string,
  imageUrl: string,
) {
  const { totals } = report
  const headline =
    totals.monthlySavings >= 0
      ? `Estimated ${formatUsd(totals.monthlySavings)} monthly savings`
      : `Estimated ${formatUsd(Math.abs(totals.monthlySavings))} higher monthly cost`
  const description =
    `${report.workloads.length} workload${report.workloads.length === 1 ? '' : 's'} · ` +
    `${formatUsd(totals.currentMonthlySpend)} current monthly spend · ` +
    `${formatUsd(totals.optimizedMonthlySpend)} optimized estimate`
  const rows = report.workloads.map((workload, index) => {
    const monthlyImpact =
      workload.monthlySavings >= 0
        ? `${formatUsd(workload.monthlySavings)} estimated savings/mo`
        : `${formatUsd(Math.abs(workload.monthlySavings))} higher cost/mo`
    return `
    <tr>
      <th scope="row">Workload ${index + 1}</th>
      <td>${escapeHtml(workload.currentModel.provider)} · ${escapeHtml(workload.currentModel.name)}<br>
        <small>Recommended: ${escapeHtml(workload.recommendedModel.provider)} · ${escapeHtml(workload.recommendedModel.name)}</small>
      </td>
      <td>${workload.requestsPerMonth.toLocaleString('en-US')} requests/mo<br>
        <small>${workload.inputTokens.toLocaleString('en-US')} input + ${workload.outputTokens.toLocaleString('en-US')} output tokens/request</small>
      </td>
      <td>${formatUsd(workload.currentMonthlySpend)} → ${formatUsd(workload.optimizedMonthlySpend)}<br>
        <small>${monthlyImpact}</small>
      </td>
    </tr>`
  }).join('')

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(headline)} | Meterline</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Meterline">
  <meta property="og:title" content="${escapeHtml(headline)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(reportUrl)}">
  <meta property="og:image" content="${escapeHtml(imageUrl)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(headline)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(imageUrl)}">
  <style>
    *{box-sizing:border-box}body{margin:0;background:#f7f8f6;color:#102a2a;font:16px/1.5 system-ui,sans-serif}
    main{max-width:1040px;margin:auto;padding:36px 22px 64px}.brand{font-weight:800;letter-spacing:-.4px;color:#102a2a;text-decoration:none}
    .eyebrow{margin:48px 0 8px;color:#64831b;font-size:12px;font-weight:750;letter-spacing:1.5px}
    h1{max-width:760px;margin:0;font-size:clamp(34px,6vw,58px);letter-spacing:-2px;line-height:1.08}
    .intro{color:#64716e}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:28px 0}
    .metric,.table-wrap{border:1px solid #e4e9e6;border-radius:12px;background:white}
    .metric{padding:18px}.metric span{display:block;color:#64716e;font-size:13px}.metric strong{display:block;margin-top:8px;font-size:23px}
    .table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:720px}th,td{text-align:left;vertical-align:top;padding:15px;border-bottom:1px solid #edf0ed}
    thead th{color:#64716e;font-size:12px}tbody th{white-space:nowrap}small{color:#64716e;font-size:12px}
    .note{color:#64716e;font-size:13px;margin:18px 0}.cta{display:inline-block;margin-top:12px;padding:12px 18px;border-radius:8px;background:#d7f35c;color:#13251f;font-weight:750;text-decoration:none}
    @media(max-width:640px){.metrics{grid-template-columns:1fr}.eyebrow{margin-top:34px}}
  </style>
</head>
<body><main>
  <a class="brand" href="/">METERLINE</a>
  <p class="eyebrow">PUBLIC LLM COST ESTIMATE</p>
  <h1>${escapeHtml(headline)}</h1>
  <p class="intro">${escapeHtml(description)}</p>
  <section class="metrics" aria-label="Monthly cost summary">
    <article class="metric"><span>Current monthly spend</span><strong>${formatUsd(totals.currentMonthlySpend)}</strong></article>
    <article class="metric"><span>Optimized monthly estimate</span><strong>${formatUsd(totals.optimizedMonthlySpend)}</strong></article>
    <article class="metric"><span>Annualized estimate</span><strong>${formatUsd(totals.annualSavings)}</strong></article>
  </section>
  <div class="table-wrap"><table>
    <thead><tr><th>Workload</th><th>Models</th><th>Monthly volume</th><th>Cost comparison</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
  <p class="note">Estimates use published list pricing and the volumes shown. Savings are not a quote or guarantee. Names and contact details are not included in this public report.</p>
  <a class="cta" href="/">Build your own LLM cost report</a>
</main></body></html>`
}
