import { useState } from 'react'
import { MODEL_TIERS, PROVIDERS, type Provider } from './lib/model-tiers'
import { isIntakeResponse } from './lib/intake-response'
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

  return PROVIDERS.map((provider, index) => createWorkload(provider, `workload-${index + 1}`))
}

function persistWorkloads(workloads: Workload[]): string {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads))
    return 'Saved in this browser'
  } catch {
    return 'Could not save: browser storage is unavailable.'
  }
}

function App() {
  const [workloads, setWorkloads] = useState<Workload[]>(loadWorkloads)
  const [saveStatus, setSaveStatus] = useState('Changes save automatically in this browser.')
  const [intakeText, setIntakeText] = useState('')
  const [isParsing, setIsParsing] = useState(false)
  const [intakeStatus, setIntakeStatus] = useState('')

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
        setIntakeStatus(`${apiError} You can continue with the manual form below.`)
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
      const existingEntries = workloads.filter((workload) =>
        Boolean(
          workload.name.trim() ||
            workload.model.trim() ||
            workload.requestsPerMonth ||
            workload.inputTokens ||
            workload.outputTokens ||
            workload.taskType !== 'chat' ||
            workload.qualityRequirement !== 'good_enough' ||
            workload.cachedPrefixPercent !== '0' ||
            workload.batchPercent !== '0',
        ),
      )
      const updated = [...existingEntries, ...extracted]
      setWorkloads(updated)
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
    setSaveStatus(persistWorkloads(updated))
  }

  function removeWorkload(id: string) {
    const updated = workloads.filter((workload) => workload.id !== id)
    setWorkloads(updated)
    setSaveStatus(persistWorkloads(updated))
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Meterline home">
          <span className="brand-mark" aria-hidden="true">M</span>
          <span>meterline</span>
        </a>
        <span className="topbar-label">LLM COST OPTIMIZER</span>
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
                    {MODEL_TIERS[workload.provider].map(({ tier, model }) => (
                      <option key={model} value={model} label={tier} />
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
      </section>
    </main>
  )
}

export default App
