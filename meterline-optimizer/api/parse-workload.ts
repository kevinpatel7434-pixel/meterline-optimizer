import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

// Simple in-memory rate limiter & daily spend guard
const ipHits = new Map<string, { count: number; resetAt: number }>();
let dailyEstimatedCostUsd = 0;
let dayResetAt = Date.now() + 24 * 60 * 60 * 1000;

const WorkloadSchema = z.object({
    workloads: z.array(
        z.object({
            name: z.string(),
            provider: z.enum(['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq']),
            model: z.string(),
            requestsPerMonth: z.number().min(1),
            avgInputTokens: z.number().min(1),
            avgOutputTokens: z.number().min(1),
            taskType: z.enum(['chat', 'rag', 'coding', 'extraction', 'classification', 'reasoning']),
            qualityRequirement: z.enum(['flagship', 'balanced', 'budget']),
            cachedPrefixPct: z.number().min(0).max(100),
            batchEligiblePct: z.number().min(0).max(100),
            inferredFields: z.array(z.string()).default([]),
        })
    ).min(1),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    // 1. Daily $5 spend cap check
    if (Date.now() > dayResetAt) {
        dailyEstimatedCostUsd = 0;
        dayResetAt = Date.now() + 24 * 60 * 60 * 1000;
    }
    if (dailyEstimatedCostUsd >= 5.0) {
        return res.status(429).json({ error: 'Daily AI budget reached. Please use the manual form.' });
    }

    // 2. IP Rate limit (Max 15 requests per hour per IP)
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || 'unknown';
    const now = Date.now();
    const record = ipHits.get(ip) || { count: 0, resetAt: now + 3600_000 };
    if (now > record.resetAt) {
        record.count = 0;
        record.resetAt = now + 3600_000;
    }
    if (record.count >= 15) {
        return res.status(429).json({ error: 'Rate limit exceeded. Try again later or use manual form.' });
    }
    record.count += 1;
    ipHits.set(ip, record);

    // 3. Call Gemini 2.5 Flash
    const { text } = req.body || {};
    if (!text || typeof text !== 'string' || text.length > 2000) {
        return res.status(400).json({ error: 'Please provide valid workload text (max 2000 chars).' });
    }

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `Extract LLM API workloads from the user description into valid JSON matching:
{ "workloads": [{ "name": string, "provider": "openai"|"anthropic"|"google"|"mistral"|"deepseek"|"groq", "model": string, "requestsPerMonth": number, "avgInputTokens": number, "avgOutputTokens": number, "taskType": "chat"|"rag"|"coding"|"extraction"|"classification"|"reasoning", "qualityRequirement": "flagship"|"balanced"|"budget", "cachedPrefixPct": number, "batchEligiblePct": number, "inferredFields": string[] }] }
List any assumed fields inside inferredFields. User text: "${text}"`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' },
        });

        dailyEstimatedCostUsd += 0.002; // Conservative tracking per call
        const parsedJson = JSON.parse(response.text || '{}');
        const validated = WorkloadSchema.parse(parsedJson);

        return res.status(200).json(validated);
    } catch (err) {
        return res.status(422).json({
            error: 'Could not automatically parse workload. Switched to manual entry.',
            fallback: true,
        });
    }
}
