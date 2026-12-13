import type { VercelRequest, VercelResponse } from '@vercel/node'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { connectDB, create } = vi.hoisted(() => ({
  connectDB: vi.fn(),
  create: vi.fn(),
}))

vi.mock('./_db', () => ({
  connectDB,
  PriceAlert: { create },
}))

import handler from './price-alert'

type ResponseStub = {
  statusCode: number
  body: unknown
  status(code: number): ResponseStub
  json(body: unknown): ResponseStub
}

function createRequest(body: unknown, method = 'POST') {
  return { method, body } as unknown as VercelRequest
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
  connectDB.mockReset()
  create.mockReset()
})

describe('price-drop interest API', () => {
  it('rejects invalid signup data before connecting to the database', async () => {
    const response = createResponse()

    await handler(
      createRequest({ email: 'not-an-email', stack: [] }),
      response as unknown as VercelResponse,
    )

    expect(response.statusCode).toBe(400)
    expect(connectDB).not.toHaveBeenCalled()
  })

  it('stores the normalized email and selected model stack', async () => {
    const response = createResponse()
    const stack = [{ provider: 'OpenAI', model: 'GPT-6.3 Astra' }]

    await handler(
      createRequest({ email: '  USER@Example.COM  ', stack }),
      response as unknown as VercelResponse,
    )

    expect(response.statusCode).toBe(201)
    expect(create).toHaveBeenCalledWith({ email: 'user@example.com', stack })
  })

  it('rejects methods other than POST', async () => {
    const response = createResponse()

    await handler(createRequest({}, 'GET'), response as unknown as VercelResponse)

    expect(response.statusCode).toBe(405)
  })
})
