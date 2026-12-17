import { ImageResponse } from '@vercel/og'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const amount = searchParams.get('amount')
  const mode = searchParams.get('mode')
  const validAmount =
    amount !== null &&
    amount.length <= 32 &&
    /^\$[\d,]+(?:\.\d{1,2})?$/.test(amount)

  if (!validAmount || (mode !== 'cost' && mode !== 'savings')) {
    return Response.json({ error: 'Valid report preview values are required.' }, { status: 400 })
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '72px',
          backgroundColor: '#102a2a',
          color: '#f7f8f6',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 26, color: '#d7f35c', letterSpacing: 4 }}>
          METERLINE · LLM COST REPORT
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 32 }}>
          <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: -3 }}>
            {mode === 'cost' ? 'Cost impact' : 'Estimated savings'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 4 }}>
          <div style={{ fontSize: 90, fontWeight: 800, letterSpacing: -4 }}>{amount}</div>
          <div style={{ fontSize: 34, color: '#b8c5bd' }}>/ month</div>
        </div>
        <div style={{ marginTop: 30, fontSize: 30, color: '#b8c5bd' }}>
          Monthly estimate at published list prices
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
