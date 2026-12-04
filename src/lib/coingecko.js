// Client-side CoinGecko access (public tier, no key required).
// The scored feed comes from the agent (public/data/feed.json).
// Live refresh hits the public API directly and is clearly labelled
// unscored — the agent's verdicts only ever come from a full screen run.
const CG = 'https://api.coingecko.com/api/v3'
const KEY = import.meta.env.VITE_COINGECKO_API_KEY || ''

function headers () {
  const h = { accept: 'application/json' }
  if (KEY) h['x-cg-pro-api-key'] = KEY
  return h
}

export async function fetchNewPoolsLive (page = 1) {
  const res = await fetch(`${CG}/onchain/networks/solana/new_pools?page=${page}`, { headers: headers() })
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`)
  const json = await res.json()
  return (json?.data || []).map((p) => {
    const a = p.attributes || {}
    const mint = (p.relationships?.base_token?.data?.id || '').replace('solana_', '')
    return {
      mint,
      poolAddress: a.address,
      name: a.name?.split(' / ')[0] || mint.slice(0, 8),
      symbol: a.name?.split(' / ')[0] || mint.slice(0, 8),
      poolCreatedAt: a.pool_created_at,
      priceUsd: a.base_token_price_usd ? Number(a.base_token_price_usd) : null,
      liquidityUsd: a.reserve_in_usd != null ? Number(a.reserve_in_usd) : 0,
      volume24hUsd: a.volume_usd?.h24 != null ? Number(a.volume_usd.h24) : 0,
      priceChange24hPct: a.price_change_percentage?.h24 != null ? Number(a.price_change_percentage.h24) : null
    }
  })
}

export function fmtUsd (n) {
  if (n == null || isNaN(n)) return '—'
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M'
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K'
  if (n >= 1) return '$' + n.toFixed(0)
  if (n > 0) return '$' + n.toFixed(4)
  return '$0'
}

export function fmtPrice (n) {
  if (n == null || isNaN(n)) return '—'
  if (n >= 1) return '$' + n.toFixed(4)
  return '$' + n.toPrecision(3)
}

export function timeAgo (iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (min < 60) return `${min}m ago`
  if (min < 1440) return `${Math.floor(min / 60)}h ${min % 60}m ago`
  return `${Math.floor(min / 1440)}d ago`
}
