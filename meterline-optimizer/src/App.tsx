import { useEffect, useState, type FormEvent } from 'react'
import { MODEL_TIERS, PROVIDERS, type Provider } from './lib/model-tiers'
import { isIntakeResponse } from './lib/intake-response'
import { analyzeWorkload, type WorkloadAnalysis } from './lib/workload-analysis'
import {
  CURRENCY_OPTIONS,
  formatCurrencyAmount,
  isCurrencyCode,
  parseUsdExchangeRates,
  type CurrencyCode,
  type ExchangeRateSnapshot,
} from './lib/currency'
import { qualityTierLabel } from './lib/pricing-catalog'
import {
  type ApiProvider,
  INFERRED_FIELDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type QualityRequirement,
  type TaskType,
} from './lib/workload-options'
import './App.css'

const STORAGE_KEY = 'meterline-workloads-v1'
const MAX_INTAKE_LENGTH = 4000
const EXCHANGE_RATE_URL =
  'https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR,EUR,GBP,CAD,AUD'

const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: 'Chat',
  classification_extraction: 'Classification / extraction',
  summarization: 'Summarization',
  code_generation: 'Code generation',
  rag_qa: 'RAG / Q&A',
  agentic_multi_step: 'Agentic / multi-step',
}

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: 'Must stay frontier',
  good_enough: 'Good enough is fine',
  cheapest_that_works: 'Cheapest that works',
}

const API_PROVIDER_MAP: Record<ApiProvider, Provider> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google Gemini',
  mistral: 'Mistral',
  deepseek: 'DeepSeek',
  groq: 'Groq (Llama)',
  together: 'Together AI',
}

const API_FIELD_MAP: Record<(typeof INFERRED_FIELDS)[number], keyof Workload> = {
  name: 'name',
  provider: 'provider',
  model: 'model',
  requestsPerMonth: 'requestsPerMonth',
  avgInputTokens: 'inputTokens',
  avgOutputTokens: 'outputTokens',
  taskType: 'taskType',
  qualityRequirement: 'qualityRequirement',
  cachedPrefixPct: 'cachedPrefixPercent',
  batchEligiblePct: 'batchPercent',
}

type Workload = {
  id: string
  name: string
  provider: Provider
  model: string
  requestsPerMonth: string
  inputTokens: string
  outputTokens: string
  taskType: TaskType
  qualityRequirement: QualityRequirement
  cachedPrefixPercent: string
  batchPercent: string
  inferredFields: string[]
}

type StoredWorkload = Omit<
  Workload,
  'name' | 'provider' | 'taskType' | 'qualityRequirement' | 'inferredFields'
> & {
  name?: string
  provider: string
  taskType: string
  qualityRequirement: string
  inferredFields?: string[]
}

const LEGACY_TASK_TYPES: Record<string, TaskType | undefined> = {
  'Chat / assistant': 'chat',
  Coding: 'code_generation',
  Summarization: 'summarization',
  'Extraction / classification': 'classification_extraction',
  'RAG / question answering': 'rag_qa',
  Other: 'agentic_multi_step',
}

const LEGACY_QUALITY_REQUIREMENTS: Record<string, QualityRequirement | undefined> = {
  'High accuracy': 'must_stay_frontier',
  Balanced: 'good_enough',
  'Cost-focused': 'cheapest_that_works',
}

function createWorkload(provider: Provider, id: string): Workload {
  return {
    id,
    name: '',
    provider,
    model: '',
    requestsPerMonth: '',
    inputTokens: '',
    outputTokens: '',
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    cachedPrefixPercent: '0',
    batchPercent: '0',
    inferredFields: [],
  }
}

function isProvider(value: unknown): value is Provider {
  return typeof value === 'string' && (PROVIDERS as readonly string[]).includes(value)
}

function isStoredWorkload(value: unknown): value is StoredWorkload {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>

  return (
    typeof record.id === 'string' &&
    (record.name === undefined || typeof record.name === 'string') &&
    typeof record.provider === 'string' &&
    (isProvider(record.provider) || record.provider === 'Together AI (Llama)') &&
    typeof record.model === 'string' &&
    typeof record.requestsPerMonth === 'string' &&
    typeof record.inputTokens === 'string' &&
    typeof record.outputTokens === 'string' &&
    typeof record.taskType === 'string' &&
    typeof record.qualityRequirement === 'string' &&
    typeof record.cachedPrefixPercent === 'string' &&
    typeof record.batchPercent === 'string' &&
    (record.inferredFields === undefined ||
      (Array.isArray(record.inferredFields) &&
        record.inferredFields.every((field) => typeof field === 'string')))
  )
}

function restoreWorkload(workload: StoredWorkload): Workload | null {
  const provider =
    PROVIDERS.find((supportedProvider) => supportedProvider === workload.provider) ??
    (workload.provider === 'Together AI (Llama)' ? 'Together AI' : undefined)
  const taskType =
    TASK_TYPES.find((type) => type === workload.taskType) ?? LEGACY_TASK_TYPES[workload.taskType]
  const qualityRequirement =
    QUALITY_REQUIREMENTS.find((requirement) => requirement === workload.qualityRequirement) ??
    LEGACY_QUALITY_REQUIREMENTS[workload.qualityRequirement]

  if (!provider || !taskType || !qualityRequirement) return null

  return {
    ...workload,
    name: workload.name ?? '',
    provider,
    taskType,
    qualityRequirement,
    inferredFields: workload.inferredFields ?? [],
  }
}

function hasWorkloadData(workload: Workload) {
  return Boolean(
    workload.name.trim() ||
      workload.model.trim() ||
      workload.requestsPerMonth ||
      workload.inputTokens ||
      workload.outputTokens ||
      workload.taskType !== 'chat' ||
      workload.qualityRequirement !== 'good_enough' ||
      workload.cachedPrefixPercent !== '0' ||
      workload.batchPercent !== '0',
  )
}

function loadWorkloads(): Workload[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.every(isStoredWorkload)) {
        const restored = parsed.map(restoreWorkload)
        if (restored.every((workload) => workload !== null)) return restored
      }
    }
  } catch {
    // Storage may be unavailable in private browsing; keep the form usable.
  }

  return [createWorkload('OpenAI', 'workload-1')]
}

function persistWorkloads(workloads: Workload[]): string {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads))
    return 'Saved in this browser'
  } catch {
    return 'Could not save: browser storage is unavailable.'
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Unexpected calculation error.'
}

function App() {
  const [workloads, setWorkloads] = useState<Workload[]>(loadWorkloads)
  const [currency, setCurrency] = useState<CurrencyCode>('USD')
  const [exchangeRates, setExchangeRates] = useState<ExchangeRateSnapshot | null>(null)
  const [exchangeRateError, setExchangeRateError] = useState('')
  const [saveStatus, setSaveStatus] = useState('Changes save automatically in this browser.')
  const [intakeText, setIntakeText] = useState('')
  const [isParsing, setIsParsing] = useState(false)
  const [intakeStatus, setIntakeStatus] = useState('')
  const [analysis, setAnalysis] = useState<WorkloadAnalysis[]>([])
  const [calculationStatus, setCalculationStatus] = useState('')
  const [shareUrl, setShareUrl] = useState('')
  const [shareStatus, setShareStatus] = useState('')
  const [isCreatingShare, setIsCreatingShare] = useState(false)
  const [priceAlertEmail, setPriceAlertEmail] = useState('')
  const [priceAlertConsent, setPriceAlertConsent] = useState(false)
  const [priceAlertStatus, setPriceAlertStatus] = useState('')
  const [isSubmittingPriceAlert, setIsSubmittingPriceAlert] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadExchangeRates() {
      try {
        const response = await fetch(EXCHANGE_RATE_URL, { signal: controller.signal })
        if (!response.ok) throw new Error('Exchange-rate service returned an error.')

        const payload: unknown = await response.json()
        setExchangeRates(parseUsdExchangeRates(payload))
      } catch {
        if (!controller.signal.aborted) {
          setExchangeRateError(
            'Could not load exchange rates. Estimates remain in USD; reload to try again.',
          )
        }
      }
    }

    void loadExchangeRates()
    return () => controller.abort()
  }, [])

  function formatCurrency(value: number) {
    return formatCurrencyAmount(value, currency, exchangeRates?.rates[currency] ?? 1)
  }

  function updateWorkload(id: string, updates: Partial<Omit<Workload, 'id'>>) {
    const editedFields = Object.keys(updates)
    const updated = workloads.map((workload) => {
      if (workload.id !== id) return workload

      return {
        ...workload,
        ...updates,
        inferredFields: workload.inferredFields.filter(
          (field) => !editedFields.includes(field),
        ),
      }
    })
    setWorkloads(updated)
    setAnalysis([])
    setShareUrl('')
    setShareStatus('')
    setCalculationStatus('')
    setSaveStatus(persistWorkloads(updated))
  }

  function isInferred(workload: Workload, field: keyof Workload) {
    return workload.inferredFields.includes(field)
  }

  async function parseDescription() {
    const description = intakeText.trim()
    if (!description || isParsing) return

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 25_000)
    setIsParsing(true)
    setIntakeStatus('')

    try {
      const response = await fetch('/api/parse-workload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: description }),
        signal: controller.signal,
      })
      const responseBody: unknown = await response.json()

      if (!response.ok) {
        const apiError =
          typeof responseBody === 'object' &&
          responseBody !== null &&
          'error' in responseBody &&
          typeof responseBody.error === 'string'
            ? responseBody.error
            : 'AI intake is unavailable.'
        const fallbackHint = /manual form/i.test(apiError)
          ? ''
          : ' You can continue with the manual form below.'
        setIntakeStatus(`${apiError}${fallbackHint}`)
        return
      }

      if (!isIntakeResponse(responseBody)) {
        setIntakeStatus(
          'AI returned data that did not match the workload format. Your manual form is still available below.',
        )
        return
      }

      const createdAt = Date.now()
      const extracted = responseBody.workloads.map((workload, index): Workload => ({
        id: `ai-${createdAt}-${index}`,
        name: workload.name,
        provider: API_PROVIDER_MAP[workload.provider],
        model: workload.model,
        requestsPerMonth: String(workload.requestsPerMonth),
        inputTokens: String(workload.avgInputTokens),
        outputTokens: String(workload.avgOutputTokens),
        taskType: workload.taskType,
        qualityRequirement: workload.qualityRequirement,
        cachedPrefixPercent: String(workload.cachedPrefixPct),
        batchPercent: String(workload.batchEligiblePct),
        inferredFields: workload.inferredFields.map((field) => API_FIELD_MAP[field]),
      }))
      const existingEntries = workloads.filter(hasWorkloadData)
      const updated = [...existingEntries, ...extracted]
      setWorkloads(updated)
      setAnalysis([])
      setShareUrl('')
      setShareStatus('')
      setSaveStatus(persistWorkloads(updated))
      setIntakeStatus(
        `Added ${extracted.length} workload${extracted.length === 1 ? '' : 's'}. Review the highlighted AI-inferred values and edit them below.`,
      )
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'AbortError'
      setIntakeStatus(
        timedOut
          ? 'AI intake timed out. Your manual form is still available below; you can also try again.'
          : 'Could not reach AI intake. Your manual form is still available below; you can also try again.',
      )
    } finally {
      window.clearTimeout(timeoutId)
      setIsParsing(false)
    }
  }

  function addWorkload() {
    const id = `workload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const updated = [...workloads, createWorkload('OpenAI', id)]
    setWorkloads(updated)
    setAnalysis([])
    setShareUrl('')
    setShareStatus('')
    setCalculationStatus('')
    setSaveStatus(persistWorkloads(updated))
  }

  function removeWorkload(id: string) {
    const updated = workloads.filter((workload) => workload.id !== id)
    setWorkloads(updated)
    setAnalysis([])
    setShareUrl('')
    setShareStatus('')
    setCalculationStatus('')
    setSaveStatus(persistWorkloads(updated))
  }

  function calculateResults() {
    setShareUrl('')
    setShareStatus('')
    const populatedWorkloads = workloads.filter(hasWorkloadData)
    if (populatedWorkloads.length === 0) {
      setCalculationStatus('Add at least one workload before calculating costs.')
      setAnalysis([])
      return
    }

    try {
      const results = populatedWorkloads.map((workload, index) => {
        try {
          return analyzeWorkload(workload)
        } catch (error) {
          throw new Error(`Workload ${index + 1}: ${getErrorMessage(error)}`)
        }
      })
      setAnalysis(results)
      setCalculationStatus('')
      setPriceAlertStatus('')
      window.setTimeout(
        () => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }),
        0,
      )
    } catch (error) {
      setAnalysis([])
      setCalculationStatus(getErrorMessage(error))
    }
  }

  async function createShareableReport() {
    if (isCreatingShare || analysis.length === 0) return

    setIsCreatingShare(true)
    setShareStatus('')
    try {
      const reportWorkloads = analysis.map((line) => {
        const workload = workloads.find((entry) => entry.id === line.workloadId)
        if (!workload) throw new Error('A workload changed. Recalculate before sharing.')

        return {
          provider: workload.provider,
          model: workload.model,
          requestsPerMonth: Number(workload.requestsPerMonth),
          inputTokens: Number(workload.inputTokens),
          outputTokens: Number(workload.outputTokens),
          taskType: workload.taskType,
          qualityRequirement: workload.qualityRequirement,
          cachedPrefixPercent: Number(workload.cachedPrefixPercent),
          batchPercent: Number(workload.batchPercent),
        }
      })
      const response = await fetch('/api/save-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workloads: reportWorkloads }),
      })
      const responseBody: unknown = await response.json()

      if (!response.ok) {
        const apiError =
          typeof responseBody === 'object' &&
          responseBody !== null &&
          'error' in responseBody &&
          typeof responseBody.error === 'string'
            ? responseBody.error
            : 'Could not create a public report.'
        throw new Error(apiError)
      }

      if (
        typeof responseBody !== 'object' ||
        responseBody === null ||
        !('id' in responseBody) ||
        typeof responseBody.id !== 'string' ||
        !/^[a-f\d]{24}$/i.test(responseBody.id)
      ) {
        throw new Error('The report service returned an invalid public link.')
      }

      setShareUrl(new URL(`/report/${responseBody.id}`, window.location.origin).toString())
      setShareStatus('Public report ready. It contains model names, usage volumes, and cost estimates only.')
    } catch (error) {
      setShareStatus(
        error instanceof Error ? error.message : 'Could not create a public report. Try again.',
      )
    } finally {
      setIsCreatingShare(false)
    }
  }

  async function copyShareUrl() {
    if (!shareUrl) return
    try {
      await window.navigator.clipboard.writeText(shareUrl)
      setShareStatus('Public report link copied.')
    } catch {
      setShareStatus('Copy was blocked by the browser. Select and copy the public report URL.')
    }
  }

  async function submitPriceAlert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmittingPriceAlert) return

    setIsSubmittingPriceAlert(true)
    setPriceAlertStatus('')
    try {
      const response = await fetch('/api/price-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: priceAlertEmail,
          stack: analysis.map(({ currentModel }) => ({
            provider: currentModel.provider,
            model: currentModel.model,
          })),
        }),
      })
      const responseBody: unknown = await response.json()
      if (!response.ok) {
        const apiError =
          typeof responseBody === 'object' &&
          responseBody !== null &&
          'error' in responseBody &&
          typeof responseBody.error === 'string'
            ? responseBody.error
            : 'Could not save your request.'
        setPriceAlertStatus(apiError)
        return
      }

      setPriceAlertStatus(
        'Your interest is recorded. Automated price monitoring and email alerts are not live yet.',
      )
      setPriceAlertEmail('')
      setPriceAlertConsent(false)
    } catch {
      setPriceAlertStatus(
        'Could not reach the signup service. Your workload estimate is still available.',
      )
    } finally {
      setIsSubmittingPriceAlert(false)
    }
  }

  const totals = analysis.reduce(
    (result, line) => ({
      current: result.current + line.cost.currentMonthlySpend,
      optimized: result.optimized + line.cost.optimizedMonthlySpend,
      model: result.model + line.cost.modelDowngradeSavings,
      caching: result.caching + line.cost.promptCachingSavings,
      batch: result.batch + line.cost.batchSavings,
      routing: result.routing + line.cost.smartRoutingSavings,
      meterline: result.meterline + line.cost.meterlineDiscountSavings,
    }),
    { current: 0, optimized: 0, model: 0, caching: 0, batch: 0, routing: 0, meterline: 0 },
  )
  const totalMonthlySavings = totals.current - totals.optimized
  const hasFurtherOptimizationSavings =
    totals.model > 0 || totals.caching > 0 || totals.batch > 0 || totals.routing > 0
  const isAlreadyEfficient = !hasFurtherOptimizationSavings && totals.model >= 0
  const leverRows = [
    { label: 'Model selection', value: totals.model },
    { label: 'Prompt caching', value: totals.caching },
    { label: '24-hour batch', value: totals.batch },
    { label: 'Smart routing', value: totals.routing },
    { label: 'Meterline discount', value: totals.meterline },
  ]
  const maxLeverValue = Math.max(1, ...leverRows.map(({ value }) => Math.abs(value)))
  const shareText =
    totalMonthlySavings >= 0
      ? `I estimated ${formatCurrencyAmount(totalMonthlySavings, 'USD', 1)} in monthly LLM savings with Meterline.`
      : `I compared LLM costs with Meterline and found a ${formatCurrencyAmount(Math.abs(totalMonthlySavings), 'USD', 1)} monthly cost impact.`
  const xShareUrl = new URL('https://twitter.com/intent/tweet')
  xShareUrl.searchParams.set('text', shareText)
  if (shareUrl) xShareUrl.searchParams.set('url', shareUrl)

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Meterline home">
          <span className="brand-mark" aria-hidden="true">M</span>
          <span>meterline</span>
        </a>
        <div className="topbar-tools">
          <span className="topbar-label">LLM COST OPTIMIZER</span>
          <label className="currency-picker" htmlFor="display-currency">
            Currency
            <select
              id="display-currency"
              value={currency}
              disabled={!exchangeRates}
              onChange={(event) => {
                if (isCurrencyCode(event.currentTarget.value)) {
                  setCurrency(event.currentTarget.value)
                }
              }}
            >
              {CURRENCY_OPTIONS.map(({ code, label }) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>
          </label>
          <span className="currency-rate-status" role="status">
            {exchangeRateError ||
              (exchangeRates ? `Rates as of ${exchangeRates.date}` : 'Loading exchange rates...')}
          </span>
        </div>
      </header>

      <section className="intro">
        <p className="eyebrow">WORKLOAD INPUT</p>
        <h1>Tell us what you run.</h1>
        <p className="intro-copy">
          Add your AI models and monthly usage. Your entries are saved automatically in this
          browser, so they will still be here when you come back.
        </p>
      </section>

      <section className="intake-section" aria-labelledby="plain-english-heading">
        <div>
          <p className="eyebrow">OPTIONAL AI ASSIST</p>
          <h2 id="plain-english-heading">Describe your workload</h2>
          <p>
            Add a plain-English description to draft workload rows. Review highlighted estimates
            before calculating costs. AI is optional; manual entry always works.
          </p>
        </div>
        <label className="intake-field" htmlFor="workload-description">
          <span>Workload description</span>
          <textarea
            id="workload-description"
            rows={4}
            maxLength={MAX_INTAKE_LENGTH}
            placeholder="e.g. Our support chat handles about 20,000 requests a month, with around 900 input tokens and 250 output tokens per request. We use GPT-6.2 Sol, and the system prompt is mostly repeated."
            value={intakeText}
            onChange={(event) => setIntakeText(event.target.value)}
          />
        </label>
        <div className="intake-actions">
          <button
            className="add-button"
            type="button"
            onClick={parseDescription}
            disabled={!intakeText.trim() || isParsing}
          >
            {isParsing ? 'Parsing workload…' : 'Draft workload rows'}
          </button>
          <span>{intakeText.length}/{MAX_INTAKE_LENGTH}</span>
        </div>
        <p className="intake-status" role="status" aria-live="polite">
          {intakeStatus}
        </p>
      </section>

      <section className="workloads-section" aria-labelledby="workloads-heading">
        <div className="section-heading">
          <div>
            <h2 id="workloads-heading">Your model workloads</h2>
            <p>
              Add one line per model workload. Use separate lines for different tasks, even when
              they share a provider.
            </p>
          </div>
          <button className="add-button" type="button" onClick={addWorkload}>
            <span aria-hidden="true">+</span> Add workload
          </button>
        </div>

        <div className="save-status" role="status" aria-live="polite">
          <span className="save-dot" aria-hidden="true" />
          {saveStatus}
        </div>

        <div className="workload-list">
          {workloads.map((workload, index) => (
            <article className="workload-card" key={workload.id}>
              <div className="card-heading">
                <div className="card-index">{String(index + 1).padStart(2, '0')}</div>
                <div className="card-title">
                  <h3>{workload.name.trim() || workload.model.trim() || 'New workload'}</h3>
                  <span>
                    {workload.provider}{workload.model.trim() ? ` · ${workload.model}` : ''}
                  </span>
                </div>
                <button
                  className="remove-button"
                  type="button"
                  onClick={() => removeWorkload(workload.id)}
                  aria-label={`Remove ${workload.name || workload.model || workload.provider} workload`}
                >
                  Remove
                </button>
              </div>

              <div className="field-grid">
                <label className="field">
                  <span>Workload name {isInferred(workload, 'name') && <small className="inferred-marker">AI inferred</small>}</span>
                  <input
                    type="text"
                    placeholder="e.g. Support chat"
                    value={workload.name}
                    onChange={(event) => updateWorkload(workload.id, { name: event.target.value })}
                  />
                </label>

                <label className="field">
                  <span>Provider {isInferred(workload, 'provider') && <small className="inferred-marker">AI inferred</small>}</span>
                  <select
                    value={workload.provider}
                    onChange={(event) => {
                      if (isProvider(event.target.value)) {
                        updateWorkload(workload.id, { provider: event.target.value, model: '' })
                      }
                    }}
                  >
                    {PROVIDERS.map((provider) => (
                      <option key={provider} value={provider}>{provider}</option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Model name {isInferred(workload, 'model') && <small className="inferred-marker">AI inferred</small>}</span>
                  <input
                    type="text"
                    list={`models-${workload.id}`}
                    placeholder="Choose a suggested tier or enter a model"
                    value={workload.model}
                    onChange={(event) => updateWorkload(workload.id, { model: event.target.value })}
                  />
                  <datalist id={`models-${workload.id}`}>
                    {MODEL_TIERS[workload.provider].map(({ tier, model, publicPrice }) => (
                      <option
                        key={model}
                        value={model}
                        label={publicPrice === false ? `${tier} · no public rate` : tier}
                      />
                    ))}
                  </datalist>
                </label>

                <label className="field">
                  <span>Requests / month {isInferred(workload, 'requestsPerMonth') && <small className="inferred-marker">AI inferred</small>}</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="e.g. 100000"
                    value={workload.requestsPerMonth}
                    onChange={(event) =>
                      updateWorkload(workload.id, { requestsPerMonth: event.target.value })
                    }
                  />
                </label>

                <label className="field">
                  <span>Avg input tokens / request {isInferred(workload, 'inputTokens') && <small className="inferred-marker">AI inferred</small>}</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 1200"
                    value={workload.inputTokens}
                    onChange={(event) => updateWorkload(workload.id, { inputTokens: event.target.value })}
                  />
                </label>

                <label className="field">
                  <span>Avg output tokens / request {isInferred(workload, 'outputTokens') && <small className="inferred-marker">AI inferred</small>}</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 400"
                    value={workload.outputTokens}
                    onChange={(event) =>
                      updateWorkload(workload.id, { outputTokens: event.target.value })
                    }
                  />
                </label>

                <label className="field">
                  <span>Task type {isInferred(workload, 'taskType') && <small className="inferred-marker">AI inferred</small>}</span>
                  <select
                    value={workload.taskType}
                    onChange={(event) => {
                      const taskType = TASK_TYPES.find((type) => type === event.target.value)
                      if (taskType) updateWorkload(workload.id, { taskType })
                    }}
                  >
                    {TASK_TYPES.map((taskType) => (
                      <option key={taskType} value={taskType}>{TASK_TYPE_LABELS[taskType]}</option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Quality requirement {isInferred(workload, 'qualityRequirement') && <small className="inferred-marker">AI inferred</small>}</span>
                  <select
                    value={workload.qualityRequirement}
                    onChange={(event) => {
                      const qualityRequirement = QUALITY_REQUIREMENTS.find(
                        (requirement) => requirement === event.target.value,
                      )
                      if (qualityRequirement) {
                        updateWorkload(workload.id, { qualityRequirement })
                      }
                    }}
                  >
                    {QUALITY_REQUIREMENTS.map((requirement) => (
                      <option key={requirement} value={requirement}>
                        {QUALITY_LABELS[requirement]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>
                    Repeated input prefix <small>%</small>
                    {isInferred(workload, 'cachedPrefixPercent') && <small className="inferred-marker">AI inferred</small>}
                  </span>
                  <small>Share of input tokens reused across requests</small>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={workload.cachedPrefixPercent}
                    onChange={(event) =>
                      updateWorkload(workload.id, { cachedPrefixPercent: event.target.value })
                    }
                  />
                </label>

                <label className="field">
                  <span>
                    Requests that can wait up to 24 hours <small>%</small>
                    {isInferred(workload, 'batchPercent') && <small className="inferred-marker">AI inferred</small>}
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={workload.batchPercent}
                    onChange={(event) =>
                      updateWorkload(workload.id, { batchPercent: event.target.value })
                    }
                  />
                </label>
              </div>
            </article>
          ))}
        </div>

        {workloads.length === 0 && (
          <div className="empty-state">
            <h3>No workloads added yet</h3>
            <p>Add a workload to start entering your monthly model usage.</p>
            <button className="add-button" type="button" onClick={addWorkload}>
              <span aria-hidden="true">+</span> Add your first workload
            </button>
          </div>
        )}

        <div className="calculate-panel">
          <div>
            <h3>Ready to see the estimate?</h3>
            <p>Uses published token prices and applies each lever in sequence.</p>
            {calculationStatus && (
              <p className="calculation-error" role="alert">{calculationStatus}</p>
            )}
          </div>
          <button className="add-button calculate-button" type="button" onClick={calculateResults}>
            Calculate savings
          </button>
        </div>
      </section>

      {analysis.length > 0 && (
        <section className="results-section" id="results" aria-labelledby="results-heading">
          <div className="results-heading">
            <div>
              <p className="eyebrow">YOUR ESTIMATE</p>
              <h2 id="results-heading">A clearer view of your LLM spend.</h2>
              <p>
                Public USD list-rate snapshot reviewed 2026-12-13; annual impact is monthly
                savings × 12.
              </p>
            </div>
            <div className="results-heading-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => document.getElementById('workloads-heading')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Edit workloads
              </button>
              <button
                className="add-button"
                type="button"
                onClick={createShareableReport}
                disabled={isCreatingShare || Boolean(shareUrl)}
              >
                {isCreatingShare ? 'Creating link…' : shareUrl ? 'Public link created' : 'Create public link'}
              </button>
            </div>
          </div>

          {(shareUrl || shareStatus) && (
            <aside className="share-panel" aria-label="Share your report">
              <p className="share-privacy">
                Public reports show model names, usage volumes, and savings. Email, company name,
                and workload labels are not included.
              </p>
              {shareUrl && (
                <div className="share-link-row">
                  <a href={shareUrl} target="_blank" rel="noreferrer">{shareUrl}</a>
                  <div className="share-actions">
                    <button className="secondary-button" type="button" onClick={copyShareUrl}>
                      Copy link
                    </button>
                    <a className="secondary-button" href={xShareUrl.toString()} target="_blank" rel="noreferrer">
                      Share on X
                    </a>
                  </div>
                </div>
              )}
              <p className="share-status" role="status" aria-live="polite">{shareStatus}</p>
            </aside>
          )}

          <div className="metric-grid">
            <article className="metric-card">
              <span>Current monthly spend</span>
              <strong>{formatCurrency(totals.current)}</strong>
            </article>
            <article className="metric-card metric-card-primary">
              <span>Optimized monthly spend</span>
              <strong>{formatCurrency(totals.optimized)}</strong>
            </article>
            <article className="metric-card">
              <span>{totalMonthlySavings >= 0 ? 'Annual savings' : 'Annual cost impact'}</span>
              <strong>{formatCurrency(totalMonthlySavings * 12)}</strong>
            </article>
          </div>

          {totalMonthlySavings > 1000 && (
            <aside className="meterline-callout">
              <p className="eyebrow">METERLINE COMMITTED CAPACITY</p>
              <h3>Capture an assumed 20% discount on the optimized list-price spend.</h3>
              <p>
                That contributes {formatCurrency(totals.meterline)} in monthly savings in this
                estimate. The discount is an assignment assumption, not a live quote.
              </p>
            </aside>
          )}

          <section className="lever-chart" aria-labelledby="lever-chart-heading">
            <div className="result-section-heading">
              <h3 id="lever-chart-heading">Where the change comes from</h3>
              <p>Each lever is measured against the previous stage, so the amounts do not overlap.</p>
            </div>
            <div className="lever-list">
              {leverRows.map(({ label, value }) => (
                <div className="lever-row" key={label}>
                  <span>{label}</span>
                  <div
                    className="lever-track"
                    role="img"
                    aria-label={`${label}: ${formatCurrency(value)} per month`}
                  >
                    <div
                      className={`lever-bar${value < 0 ? ' lever-bar-negative' : ''}`}
                      style={{ width: `${(Math.abs(value) / maxLeverValue) * 100}%` }}
                    />
                  </div>
                  <strong className={value < 0 ? 'negative-value' : ''}>
                    {formatCurrency(value)}
                  </strong>
                </div>
              ))}
            </div>
            <p className="assumptions-note">
              Order: quality-eligible model selection → caching on that selected model → batch
              pricing for eligible traffic → route an assumed 30% of easy requests to a small
              model when cheaper → apply Meterline&apos;s flat 20% discount once. Routing is
              disabled for “must stay frontier”; validate any lower-tier routed traffic with your
              own evaluations.
            </p>
            <p className="assumptions-note">
              Cache hits are estimated from a 30-day uniform request distribution and each
              provider&apos;s cache rates/minimum prefix; a 60-minute window is assumed when TTL
              is not published. Actual cache hit rates are opportunistic. Batch and cache
              discounts are combined only where provider pricing documents stacking; otherwise
              the lower-cost supported option is used.
            </p>
          </section>

          <section className="line-results" aria-labelledby="line-results-heading">
            <div className="result-section-heading">
              <h3 id="line-results-heading">Workload recommendations</h3>
              <p>Quality bands are task-specific screening criteria, not a quality guarantee.</p>
            </div>
            <div className="line-result-list">
              {analysis.map((line) => (
                <article className="line-result-card" key={line.workloadId}>
                  <div className="line-result-heading">
                    <div>
                      <p className="eyebrow">{line.currentModel.provider}</p>
                      <h4>{line.workloadName}</h4>
                    </div>
                    <strong className={line.cost.totalMonthlySavings < 0 ? 'negative-value' : ''}>
                      {formatCurrency(line.cost.totalMonthlySavings)} / mo
                    </strong>
                  </div>
                  <div className="recommendation-row">
                    <div>
                      <span>Current</span>
                      <strong>
                        <a
                          href={line.currentModel.pricingSource}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {line.currentModel.model}
                        </a>
                      </strong>
                      <small>{formatCurrency(line.cost.currentMonthlySpend)} / mo</small>
                    </div>
                    <span className="recommendation-arrow" aria-hidden="true">→</span>
                    <div>
                      <span>Recommended</span>
                      <strong>
                        <a
                          href={line.recommendedModel.pricingSource}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {line.recommendedModel.model}
                        </a>
                      </strong>
                      <small>{formatCurrency(line.cost.optimizedMonthlySpend)} / mo after levers</small>
                    </div>
                  </div>
                  <p className="recommendation-reason">{line.reason}</p>
                  <div className="option-table-wrap">
                    <table className="option-table">
                      <thead>
                        <tr>
                          <th scope="col">Top quality-eligible option</th>
                          <th scope="col">List cost / mo</th>
                          <th scope="col">Quality tier</th>
                          <th scope="col">Trade-off</th>
                        </tr>
                      </thead>
                      <tbody>
                        {line.options.map((option) => (
                          <tr key={option.model.id}>
                            <td>
                              <a
                                href={option.model.pricingSource}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {option.model.model}
                              </a>
                              <small>{option.model.provider}</small>
                            </td>
                            <td>{formatCurrency(option.monthlyListCost)}</td>
                            <td>{qualityTierLabel(option.qualityTier)}</td>
                            <td>
                              {option.qualityTier === 'frontier'
                                ? 'Highest assigned task tier; generally the highest list cost.'
                                : option.qualityTier === 'balanced'
                                  ? 'Balanced capability and list cost; validate on your prompts.'
                                  : 'Lowest assigned quality band; validate before broad rollout.'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <a
                    className="source-link"
                    href={line.recommendedModel.pricingSource}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Recommended model official pricing source
                  </a>
                </article>
              ))}
            </div>
          </section>

          {(totalMonthlySavings < 50 || isAlreadyEfficient) && (
            <aside className="price-alert-callout">
              <p className="eyebrow">NO MADE-UP SAVINGS</p>
              <h3>
                {totalMonthlySavings < 0
                  ? 'Meeting the selected quality bar raises this estimate.'
                  : isAlreadyEfficient
                    ? 'This stack is already efficient at published list rates.'
                    : `There is less than ${formatCurrency(50)}/month in estimated savings.`}
              </h3>
              <p>
                Estimated monthly savings are {formatCurrency(totalMonthlySavings)}. You can
                register interest in price-drop updates; automated monitoring and email alerts
                are not live yet.
              </p>
              <form className="price-alert-form" onSubmit={submitPriceAlert}>
                <label htmlFor="price-alert-email">Email address</label>
                <div>
                  <input
                    id="price-alert-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={priceAlertEmail}
                    onChange={(event) => setPriceAlertEmail(event.target.value)}
                    placeholder="you@company.com"
                  />
                  <button className="add-button" type="submit" disabled={isSubmittingPriceAlert}>
                    {isSubmittingPriceAlert ? 'Saving…' : 'Tell me when prices drop'}
                  </button>
                </div>
                <label className="alert-consent">
                  <input
                    type="checkbox"
                    required
                    checked={priceAlertConsent}
                    onChange={(event) => setPriceAlertConsent(event.target.checked)}
                  />
                  I agree to store this email address with the model stack shown above.
                </label>
                <small className="alert-disclaimer">
                  This records interest only; do not enter API keys or sensitive prompt data.
                </small>
                <p className="price-alert-status" role="status" aria-live="polite">
                  {priceAlertStatus}
                </p>
              </form>
            </aside>
          )}
        </section>
      )}
    </main>
  )
}

export default App
