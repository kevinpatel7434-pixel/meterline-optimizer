import type { VercelRequest, VercelResponse } from '@vercel/node';
import { connectDB, Report } from './_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const { id } = req.query;
    if (!id || typeof id !== 'string') return res.status(400).json({ error: 'Report ID required' });

    try {
        await connectDB();
        // Explicitly exclude private lead fields (email, companyName)
        const report = await Report.findById(id).select('-email -companyName -__v').lean();
        if (!report) return res.status(404).json({ error: 'Report not found' });

        return res.status(200).json(report);
    } catch {
        return res.status(400).json({ error: 'Invalid report ID' });
    }
}
