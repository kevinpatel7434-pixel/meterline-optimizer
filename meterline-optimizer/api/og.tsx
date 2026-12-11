import { ImageResponse } from '@vercel/og';

export const config = { runtime: 'edge' };

export default async function handler(req: Request) {
    const { searchParams } = new URL(req.url);
    const savings = searchParams.get('savings') || '$1,250';
    const pct = searchParams.get('pct') || '42%';

    return new ImageResponse(
        (
            <div
                style={{
                    height: '100%',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    padding: '60px',
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    fontFamily: 'sans-serif',
                }}
            >
                <div style={{ fontSize: 28, color: '#38bdf8', marginBottom: 16 }}>
                    METERLINE LLM COST OPTIMIZER
                </div>
                <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
                    Save {savings}/month ({pct})
                </div>
                <div style={{ fontSize: 30, color: '#94a3b8', marginTop: 24 }}>
                    Smart routing, prompt caching & batch optimization audit
                </div>
            </div>
        ),
        { width: 1200, height: 630 }
    );
}
