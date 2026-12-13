import type { VercelRequest, VercelResponse } from '@vercel/node'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { generateContent } = vi.hoisted(() => ({
  generateContent: vi.fn(),
}))

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent }
  },
}))

import handler from './parse-workload'

type ResponseStub = {
  statusCode: number
  body: unknown
  status(code: number): ResponseStub
  json(body: unknown): ResponseStub
}

const originalApiKey = process.env.GEMINI_API_KEY

function createRequest(text = 'Support chat uses 20,000 requests per month.') {
  return {
    method: 'POST',
    body: { text },
    headers: { 'x-forwarded-for': `192.0.2.${Math.floor(Math.random() * 200) + 1}` },
  } as unknown as VercelRequest
}

function createResponse(): ResponseStub {
  return {
    statusCode: 0,
    body: null,
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

afterEach(() => {
  if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY
  else process.env.GEMINI_API_KEY = originalApiKey
  generateContent.mockReset()
})

describe('plain-English workload API', () => {
  it('returns a manual-entry fallback when Gemini is not configured', async () => {
    delete process.env.GEMINI_API_KEY
    const response = createResponse()

    await handler(createRequest(), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(503)
    expect(response.body).toMatchObject({ fallback: true })
    expect(generateContent).not.toHaveBeenCalled()
  })

  it('returns schema-validated JSON workloads when extraction succeeds', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key'
    const workload = {
      name: 'Support chat',
      provider: 'openai',
      model: 'GPT-6.2 Sol',
      requestsPerMonth: 20_000,
      avgInputTokens: 900,
      avgOutputTokens: 250,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      cachedPrefixPct: 60,
      batchEligiblePct: 10,
      inferredFields: ['avgInputTokens'],
    }
    generateContent.mockResolvedValue({ text: JSON.stringify({ workloads: [workload] }) })
    const response = createResponse()

    await handler(createRequest(), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ workloads: [workload] })
    expect(generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gemini-4-hydrogen',
        config: expect.objectContaining({
          responseMimeType: 'application/json',
          responseJsonSchema: expect.any(Object),
        }),
      }),
    )
  })

  it('falls back if the generated JSON cannot be parsed or validated', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key'
    generateContent.mockResolvedValue({ text: '{"workloads":[]}' })
    const response = createResponse()

    await handler(createRequest(), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(422)
    expect(response.body).toMatchObject({ fallback: true })
  })

  it('returns a clear manual-entry fallback when Gemini times out', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key'
    const timeout = Object.assign(new Error('request timed out'), { name: 'TimeoutError' })
    generateContent.mockRejectedValue(timeout)
    const response = createResponse()

    await handler(createRequest(), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(422)
    expect(response.body).toMatchObject({
      error: expect.stringContaining('timed out'),
      fallback: true,
    })
  })
})
