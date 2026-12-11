import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Resend } from 'resend';
import { connectDB, Report } from './_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { email, role, companyName, workloads, results } = req.body || {};
    if (!email || !workloads || !results) {
        return res.status(400).json({ error: 'Email, workloads, and results are required.' });
    }

    try {
        await connectDB();
        const saved = await Report.create({ email, role, companyName, workloads, results });
        const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || `https://${req.headers.host}`;
        const shareUrl = `${baseUrl}/report/${saved._id}`;

        // Send email via Resend (non-blocking if key not set yet)
        if (process.env.RESEND_API_KEY) {
            const resend = new Resend(process.env.RESEND_API_KEY);
            await resend.emails.send({
                from: 'Meterline Optimizer <onboarding@resend.dev>',
                to: email,
                subject: `Your LLM Savings Report: Save $${Math.round(results.totalMonthlySavings)}/mo`,
                html: `
          <h2>Your LLM Cost Optimization Report</h2>
          <p>Current Monthly Spend: <strong>$${results.currentMonthlySpend.toFixed(2)}</strong></p>
          <p>Optimised Monthly Spend: <strong>$${results.optimisedMonthlySpend.toFixed(2)}</strong></p>
          <p>Projected Annual Savings: <strong>$${results.annualSavings.toFixed(2)}</strong></p>
          <p><a href="${shareUrl}">View & Share Your Full Report</a></p>
        `,
            });
        }

        return res.status(201).json({ id: saved._id, shareUrl });
    } catch (error) {
        return res.status(500).json({ error: 'Failed to save report.' });
    }
}
