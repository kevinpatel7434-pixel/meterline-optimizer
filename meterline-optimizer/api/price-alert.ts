import type { VercelRequest, VercelResponse } from '@vercel/node'
import { z } from 'zod'
import { connectDB, PriceAlert } from './_db.js'

const requestSchema = z.object({
  email: z.string().trim().email().max(254),
  stack: z
    .array(
      z.object({
        provider: z.string().trim().min(1).max(80),
        model: z.string().trim().min(1).max(120),
      }),
    )
    .min(1)
    .max(20),
})

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const parsed = requestSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Enter a valid email and at least one model.' })
  }

  try {
    await connectDB()
    await PriceAlert.create({
      email: parsed.data.email.toLowerCase(),
      stack: parsed.data.stack,
    })
    return res.status(201).json({ saved: true })
  } catch (error) {
    console.error('Unable to save price-drop interest:', error)
    return res.status(503).json({
      error: 'Price-drop signups are temporarily unavailable. Please try again later.',
    })
  }
}
