import type { VercelRequest, VercelResponse } from '@vercel/node';
import { connectDB, Report } from './_db.js';
import { publicReportSchema } from './_public-report.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    const { id } = req.query;
    if (!id || typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) {
        return res.status(400).json({ error: 'A valid report ID is required' });
    }

    try {
        await connectDB();
        const saved = await Report.findById(id).select('publicReport createdAt').lean();
        if (!saved?.publicReport) return res.status(404).json({ error: 'Report not found' });
        const parsedReport = publicReportSchema.safeParse(saved.publicReport);
        if (!parsedReport.success) {
            console.error('Stored public report failed validation:', parsedReport.error);
            return res.status(500).json({ error: 'This report could not be displayed.' });
        }

        return res.status(200).json({
            id: String(saved._id),
            publicReport: parsedReport.data,
            createdAt: saved.createdAt,
        });
    } catch (error) {
        console.error('Unable to load public report:', error);
        return res.status(503).json({ error: 'Public reports are temporarily unavailable.' });
    }
}
