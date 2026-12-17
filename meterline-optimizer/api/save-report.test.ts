import type { VercelRequest, VercelResponse } from '@vercel/node'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { connectDB, create } = vi.hoisted(() => ({
  connectDB: vi.fn(),
  create: vi.fn(),
}))

vi.mock('./_db', () => ({
  connectDB,
  Report: { create },
}))

import handler from './save-report'

type ResponseStub = {
  statusCode: number
  body: unknown
  status(code: number): ResponseStub
  json(body: unknown): ResponseStub
}

function createRequest(body: unknown, method = 'POST') {
  return {
    method,
    body,
    headers: { host: 'meterline.test', 'x-forwarded-proto': 'https' },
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

const body = {
  workloads: [{
    provider: 'OpenAI',
    model: 'GPT-6.3 Astra',
    requestsPerMonth: 10_000,
    inputTokens: 1_000,
    outputTokens: 300,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    cachedPrefixPercent: 0,
    batchPercent: 0,
  }],
}

afterEach(() => {
  connectDB.mockReset()
  create.mockReset()
  vi.unstubAllEnvs()
})

describe('public report creation API', () => {
  it('persists only the computed public summary and returns a unique URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://meterline.test')
    create.mockResolvedValue({ _id: '507f1f77bcf86cd799439011' })
    const response = createResponse()

    await handler(createRequest(body), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(201)
    expect(create).toHaveBeenCalledWith({
      publicReport: expect.objectContaining({
        workloads: expect.arrayContaining([
          expect.objectContaining({
            currentModel: { provider: 'OpenAI', name: 'GPT-6.3 Astra' },
            requestsPerMonth: 10_000,
          }),
        ]),
      }),
    })
    expect(JSON.stringify(create.mock.calls[0][0])).not.toMatch(/email|companyName|workload-1/i)
    expect(response.body).toEqual({
      id: '507f1f77bcf86cd799439011',
      shareUrl: 'https://meterline.test/report/507f1f77bcf86cd799439011',
    })
  })

  it('rejects PII and invalid workloads before touching MongoDB', async () => {
    const response = createResponse()

    await handler(
      createRequest({ ...body, email: 'private@example.com', companyName: 'Private Co' }),
      response as unknown as VercelResponse,
    )

    expect(response.statusCode).toBe(400)
    expect(connectDB).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects methods other than POST', async () => {
    const response = createResponse()

    await handler(createRequest(body, 'GET'), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(405)
  })
})
