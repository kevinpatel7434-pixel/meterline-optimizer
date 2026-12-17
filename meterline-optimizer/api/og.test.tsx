import { describe, expect, it, vi } from 'vitest'

const ImageResponseMock = vi.hoisted(() => vi.fn())

vi.mock('@vercel/og', () => ({
  ImageResponse: class {
    constructor(...args: unknown[]) {
      ImageResponseMock(...args)
      return new Response(new Uint8Array([137, 80, 78, 71]), {
        headers: { 'Content-Type': 'image/png' },
      })
    }
  },
}))

import { GET } from './og'

describe('dynamic Open Graph image API', () => {
  it('builds a PNG response with the validated savings values and card dimensions', async () => {
    const response = await GET(
      new Request('https://meterline.test/api/og?amount=%241%2C250.00&mode=savings'),
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toContain('image/png')
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0)
    expect(ImageResponseMock).toHaveBeenCalledWith(
      expect.anything(),
      { width: 1200, height: 630 },
    )
  })

  it('rejects invalid preview values', async () => {
    const response = await GET(
      new Request('https://meterline.test/api/og?amount=%3Cscript%3E&mode=savings'),
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Valid report preview values are required.',
    })
  })
})
