import { useState } from 'react'
import './App.css'

const STORAGE_KEY = 'meterline-workloads-v1'

const PROVIDERS = [
  'OpenAI',
  'Anthropic',
  'Google Gemini',
  'Mistral',
  'DeepSeek',
  'Groq (Llama)',
  'Together AI (Llama)',
] as const

const TASK_TYPES = [
  'Chat / assistant',
  'Coding',
  'Summarization',
  'Extraction / classification',
  'RAG / question answering',
  'Other',
] as const

const QUALITY_REQUIREMENTS = ['Cost-focused', 'Balanced', 'High accuracy'] as const

type Provider = (typeof PROVIDERS)[number]

type Workload = {
  id: string
  provider: Provider
  model: string
  requestsPerMonth: string
  inputTokens: string
  outputTokens: string
  taskType: string
  qualityRequirement: string
  cachedPrefixPercent: string
  batchPercent: string
}

function createWorkload(provider: Provider, id: string): Workload {
  return {
    id,
    provider,
    model: '',
    requestsPerMonth: '',
    inputTokens: '',
    outputTokens: '',
    taskType: TASK_TYPES[0],
    qualityRequirement: QUALITY_REQUIREMENTS[1],
    cachedPrefixPercent: '0',
    batchPercent: '0',
  }
}

function isProvider(value: unknown): value is Provider {
  return typeof value === 'string' && (PROVIDERS as readonly string[]).includes(value)
}

function isWorkload(value: unknown): value is Workload {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>

  return (
    typeof record.id === 'string' &&
    isProvider(record.provider) &&
    typeof record.model === 'string' &&
    typeof record.requestsPerMonth === 'string' &&
    typeof record.inputTokens === 'string' &&
    typeof record.outputTokens === 'string' &&
    typeof record.taskType === 'string' &&
    typeof record.qualityRequirement === 'string' &&
    typeof record.cachedPrefixPercent === 'string' &&
    typeof record.batchPercent === 'string'
  )
}

function loadWorkloads(): Workload[] {
  const providers: Provider[] = [
    'OpenAI',
    'Anthropic',
    'Google Gemini',
    'Mistral',
    'DeepSeek',
    'Groq (Llama)',
  ]

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.every(isWorkload)) return parsed
    }
  } catch {
    // Storage may be unavailable in private browsing; keep the form usable.
  }

  return providers.map((provider, index) => createWorkload(provider, `workload-${index + 1}`))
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

  function updateWorkload(id: string, updates: Partial<Omit<Workload, 'id'>>) {
    const updated = workloads.map((workload) =>
      workload.id === id ? { ...workload, ...updates } : workload,
    )
    setWorkloads(updated)
    setSaveStatus(persistWorkloads(updated))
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

      <section className="workloads-section" aria-labelledby="workloads-heading">
        <div className="section-heading">
          <div>
            <h2 id="workloads-heading">Your model workloads</h2>
            <p>Start with one row per provider, then add or remove workloads as needed.</p>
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
                  <h3>{workload.model.trim() || 'New model'}</h3>
                  <span>{workload.provider}</span>
                </div>
                <button
                  className="remove-button"
                  type="button"
                  onClick={() => removeWorkload(workload.id)}
                  aria-label={`Remove ${workload.model || workload.provider} workload`}
                >
                  Remove
                </button>
              </div>

              <div className="field-grid">
                <label className="field">
                  <span>Provider</span>
                  <select
                    value={workload.provider}
                    onChange={(event) => {
                      if (isProvider(event.target.value)) {
                        updateWorkload(workload.id, { provider: event.target.value })
                      }
                    }}
                  >
                    {PROVIDERS.map((provider) => (
                      <option key={provider} value={provider}>{provider}</option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Model name</span>
                  <input
                    type="text"
                    placeholder="e.g. GPT-4.1, Claude Sonnet"
                    value={workload.model}
                    onChange={(event) => updateWorkload(workload.id, { model: event.target.value })}
                  />
                </label>

                <label className="field">
                  <span>Requests / month</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 100000"
                    value={workload.requestsPerMonth}
                    onChange={(event) =>
                      updateWorkload(workload.id, { requestsPerMonth: event.target.value })
                    }
                  />
                </label>

                <label className="field">
                  <span>Avg input tokens / request</span>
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
                  <span>Avg output tokens / request</span>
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
                  <span>Task type</span>
                  <select
                    value={workload.taskType}
                    onChange={(event) => updateWorkload(workload.id, { taskType: event.target.value })}
                  >
                    {TASK_TYPES.map((taskType) => (
                      <option key={taskType} value={taskType}>{taskType}</option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Quality requirement</span>
                  <select
                    value={workload.qualityRequirement}
                    onChange={(event) =>
                      updateWorkload(workload.id, { qualityRequirement: event.target.value })
                    }
                  >
                    {QUALITY_REQUIREMENTS.map((requirement) => (
                      <option key={requirement} value={requirement}>{requirement}</option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Cached prefix <small>%</small></span>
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
                  <span>Batch requests <small>%</small></span>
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
