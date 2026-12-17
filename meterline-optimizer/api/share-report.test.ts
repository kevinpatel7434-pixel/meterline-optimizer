import type { VercelRequest, VercelResponse } from '@vercel/node'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { calculatePublicReport } from './_public-report'

const { connectDB, findById } = vi.hoisted(() => ({
  connectDB: vi.fn(),
  findById: vi.fn(),
}))

vi.mock('./_db', () => ({
  connectDB,
  Report: { findById },
}))

import handler from './share-report'

type ResponseStub = {
  statusCode: number
  body: string
  headers: Record<string, string>
  status(code: number): ResponseStub
  setHeader(name: string, value: string): ResponseStub
  send(body: string): ResponseStub
}

function createRequest(id: string) {
  return {
    method: 'GET',
    query: { id },
    headers: { host: 'meterline.test', 'x-forwarded-proto': 'https' },
  } as unknown as VercelRequest
}

function createResponse(): ResponseStub {
  return {
    statusCode: 0,
    body: '',
    headers: {},
    status(code) {
      this.statusCode = code
      return this
    },
    setHeader(name, value) {
      this.headers[name] = value
      return this
    },
    send(body) {
      this.body = body
      return this
    },
  }
}

afterEach(() => {
  connectDB.mockReset()
  findById.mockReset()
  vi.unstubAllEnvs()
})

describe('public report page', () => {
  it('serves report details with dynamic social metadata and a public OG image URL', async () => {
    const id = '507f1f77bcf86cd799439011'
    const publicReport = calculatePublicReport([{
      provider: 'OpenAI',
      model: 'GPT-6.3 Astra',
      requestsPerMonth: 10_000,
      inputTokens: 1_000,
      outputTokens: 300,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      cachedPrefixPercent: 0,
      batchPercent: 0,
    }])
    const lean = vi.fn().mockResolvedValue({ publicReport })
    const select = vi.fn(() => ({ lean }))
    findById.mockReturnValue({ select })
    const response = createResponse()

    await handler(createRequest(id), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(200)
    expect(response.headers['Content-Type']).toBe('text/html; charset=utf-8')
    expect(response.body).toContain('property="og:image"')
    expect(response.body).toContain('name="twitter:card" content="summary_large_image"')
    expect(response.body).toContain('/api/og?amount=')
    expect(response.body).toContain('10,000 requests/mo')
    expect(response.body).toContain('GPT-6.3 Astra')
    expect(response.body).not.toContain('email')
    expect(response.body).not.toContain('companyName')
    expect(findById).toHaveBeenCalledWith(id)
    expect(select).toHaveBeenCalledWith('publicReport')
  })

  it('rejects malformed report IDs without querying MongoDB', async () => {
    const response = createResponse()

    await handler(createRequest('not-an-id'), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(400)
    expect(findById).not.toHaveBeenCalled()
  })
})
