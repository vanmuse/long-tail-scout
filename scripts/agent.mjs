// Longtail Scout — autonomous research agent (server-side loop).
//
// Every run the agent:
//   1. MONITORS CoinGecko Onchain API for the newest Solana pools.
//   2. SCREENS each token: liquidity, volume, trader mix, pool age,
//      and (via Solana RPC) mint / freeze authority still active.
//   3. SCORES it 0-100 and assigns a verdict: WATCH / CAUTION / AVOID.
//   4. WRITES a structured research brief (evidence, not vibes).
//   5. PUBLISHES public/data/feed.json — the dashboard's data source.
//
// No API key required: the CoinGecko public tier is enough for the demo
// feed. A registered builder's Analyst key (VITE_COINGECKO_API_KEY /
// COINGECKO_API_KEY) raises rate limits and is read from .env when present.
// Never commit a key: .env is git-ignored.
//
// Run:  npm run agent
// The agent is designed to run on a schedule (every 30 min) — see README.

import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const OUT = join(ROOT, 'public', 'data', 'feed.json')

const CG_BASE = 'https://api.coingecko.com/api/v3'
const SOL_RPC = 'https://api.mainnet-beta.solana.com'
const KEY = process.env.COINGECKO_API_KEY || ''

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function headers () {
  const h = { accept: 'application/json' }
  if (KEY) h['x-cg-pro-api-key'] = KEY
  return h
}

async function cg (path, attempt = 1) {
  const res = await fetch(`${CG_BASE}${path}`, { headers: headers() })
  if ((res.status === 429 || res.status === 401) && attempt <= 3) {
    // Keyless tier is flaky: 401 often means "quota window exhausted", not
    // "bad key". Back off and retry; never fail a whole run on one window.
    const wait = 30000 * attempt
    console.log(`  [${res.status} on ${path}] retry ${attempt}/3 after ${wait / 1000}s…`)
    await sleep(wait)
    return cg(path, attempt + 1)
  }
  if (!res.ok) throw new Error(`CoinGecko ${res.status} on ${path}`)
  return res.json()
}

// --- Solana mint-authority check (no key needed) ---------------------------
// Mint account layout (82 bytes):
//   0..3   mint_authority COption discriminant (0 = none)
//   36..43 supply u64, 44 decimals u8, 45 is_initialized u8
//   46..49 freeze_authority COption discriminant
async function mintAuthorities (mintAddresses) {
  const out = {}
  if (!mintAddresses.length) return out
  try {
    const res = await fetch(SOL_RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts',
        params: [mintAddresses, { encoding: 'base64' }]
      })
    })
    const json = await res.json()
    const values = json?.result?.value || []
    values.forEach((acc, i) => {
      const addr = mintAddresses[i]
      const b64 = acc?.data?.[0]
      if (!b64) { out[addr] = { mintAuthority: null, freezeAuthority: null, unknown: true }; return }
      const buf = Buffer.from(b64, 'base64')
      if (buf.length < 82) { out[addr] = { mintAuthority: null, freezeAuthority: null, unknown: true }; return }
      const mintAuth = buf.readUInt32LE(0) === 1
      const freezeAuth = buf.readUInt32LE(46) === 1
      out[addr] = { mintAuthority: mintAuth, freezeAuthority: freezeAuth, unknown: false }
    })
  } catch (e) {
    console.log('  [solana rpc] unavailable:', e.message)
    mintAddresses.forEach((a) => { out[a] = { mintAuthority: null, freezeAuthority: null, unknown: true } })
  }
  return out
}

// --- Scoring ----------------------------------------------------------------
function scoreToken (t) {
  let score = 55
  const flags = []

  const liq = t.liquidityUsd ?? 0
  const vol24 = t.volume24hUsd ?? 0
  const ageMin = t.ageMinutes ?? 0
  const buys = t.txns24h?.buys ?? 0
  const sells = t.txns24h?.sells ?? 0
  const traders = t.txns24h?.uniqueTraders ?? 0
  const totalTx = buys + sells

  // Liquidity (strongest single signal for a new token)
  if (liq <= 0) { score -= 25; flags.push('No measurable liquidity') }
  else if (liq < 1000) { score -= 18; flags.push(`Very thin liquidity ($${Math.round(liq)})`) }
  else if (liq < 5000) { score -= 8; flags.push(`Thin liquidity ($${Math.round(liq).toLocaleString()})`) }
  else if (liq < 20000) { score += 4 }
  else { score += 10 }

  // Volume vs liquidity: real trading, or a dead pool?
  if (vol24 <= 0 && totalTx > 0) { score -= 6; flags.push('Transactions but ~$0 volume') }
  else if (liq > 0 && vol24 / liq > 5) { score -= 6; flags.push('Volume >5x liquidity — possible wash churn') }
  else if (vol24 > 1000) { score += 6 }
  if (vol24 < 100 && liq > 0 && liq < 5000) { score -= 6; flags.push('Almost no trading yet') }

  // Trader mix: few traders, many txns = bot-like
  if (totalTx >= 20 && traders > 0 && totalTx / traders > 8) {
    score -= 8; flags.push('Bot-like: many txns from few traders')
  }
  if (traders === 0 && totalTx > 0) { score -= 4; flags.push('No unique-trader data') }
  if (traders >= 15) { score += 3 } // real distribution, not a handful of wallets
  if (buys > 0 && sells === 0 && totalTx >= 5) { score += 2 }
  if (sells > buys * 3 && totalTx >= 10) { score -= 8; flags.push('Heavy selling pressure (sells >3x buys)') }

  // Age: brand-new pools are unproven by definition
  if (ageMin < 60) { score -= 3; flags.push('Pool younger than 1 hour') }
  else if (ageMin < 360) { score -= 2 }

  // Price action
  const chg = t.priceChange24hPct ?? 0
  if (chg <= -90) { score -= 10; flags.push(`Down ${chg.toFixed(0)}% in 24h`) }
  else if (chg <= -50) { score -= 5; flags.push(`Down ${chg.toFixed(0)}% in 24h`) }

  // Mint / freeze authority (on-chain, decisive)
  if (t.authority?.mintAuthority === true) { score -= 15; flags.push('Mint authority STILL ACTIVE — supply can be inflated') }
  if (t.authority?.freezeAuthority === true) { score -= 12; flags.push('Freeze authority STILL ACTIVE — holders can be frozen') }
  if (t.authority?.unknown) { flags.push('Authority check unavailable (RPC)') }

  score = Math.max(0, Math.min(100, Math.round(score)))
  const verdict = score >= 65 ? 'WATCH' : score >= 40 ? 'CAUTION' : 'AVOID'
  return { score, verdict, flags }
}

function buildBrief (t) {
  const lines = []
  lines.push(`${t.symbol} (${t.name}) launched ${t.ageLabel} with $${fmtUsd(t.liquidityUsd)} in the pool and $${fmtUsd(t.volume24hUsd)} of 24h volume.`)
  if (t.txns24h) {
    lines.push(`Flow: ${t.txns24h.buys} buys vs ${t.txns24h.sells} sells from ${t.txns24h.uniqueTraders} unique traders in 24h.`)
  }
  if (t.priceChange24hPct != null) {
    // On a minutes-old pool, "24h change" really means "since the pool opened".
    if (t.ageMinutes != null && t.ageMinutes < 60) {
      lines.push(`Price is ${t.priceChange24hPct >= 0 ? 'up' : 'down'} ${Math.abs(t.priceChange24hPct).toFixed(1)}% since the pool opened ${t.ageMinutes}m ago.`)
    } else {
      lines.push(`Price is ${t.priceChange24hPct >= 0 ? 'up' : 'down'} ${Math.abs(t.priceChange24hPct).toFixed(1)}% over 24h.`)
    }
  }
  if (t.authority && !t.authority.unknown) {
    lines.push(t.authority.mintAuthority || t.authority.freezeAuthority
      ? 'On-chain check: mint or freeze authority is still active — the team can change the rules after you buy.'
      : 'On-chain check: mint and freeze authorities are renounced — the team cannot inflate supply or freeze holders.')
  }
  if (t.flags.length) lines.push('Flags: ' + t.flags.join('; ') + '.')
  else lines.push('No red flags from the screen — still early, size any position accordingly.')
  return lines.join(' ')
}

function fmtUsd (n) {
  if (n == null) return '0'
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(Math.round(n))
}

function ageLabel (createdAt) {
  const min = Math.max(0, Math.round((Date.now() - new Date(createdAt).getTime()) / 60000))
  if (min < 60) return `${min}m ago`
  if (min < 1440) return `${Math.floor(min / 60)}h ${min % 60}m ago`
  return `${Math.floor(min / 1440)}d ago`
}

// --- Main run ---------------------------------------------------------------
async function main () {
  console.log('Longtail Scout agent — run started', new Date().toISOString())

  // 1. MONITOR — newest Solana pools, 2 pages
  let pools = []
  for (const page of [1, 2]) {
    const json = await cg(`/onchain/networks/solana/new_pools?page=${page}`)
    const items = json?.data || []
    console.log(`  new_pools page ${page}: ${items.length} pools`)
    pools = pools.concat(items)
    await sleep(5000) // gentle on the keyless tier
  }

  // De-duplicate by base token, keep the newest pool per token
  const byToken = new Map()
  for (const p of pools) {
    const a = p.attributes || {}
    const rel = p.relationships?.base_token?.data?.id || ''
    const mint = rel.replace('solana_', '')
    if (!mint || byToken.has(mint)) continue
    byToken.set(mint, { pool: p, mint })
  }
  console.log(`  unique tokens: ${byToken.size}`)

  // 2. ENRICH — token metadata (name/symbol) for the top candidates
  const entries = [...byToken.values()].map(({ pool, mint }) => {
    const a = pool.attributes || {}
    return {
      mint,
      poolAddress: a.address,
      poolCreatedAt: a.pool_created_at,
      ageMinutes: Math.max(0, Math.round((Date.now() - new Date(a.pool_created_at).getTime()) / 60000)),
      ageLabel: ageLabel(a.pool_created_at),
      priceUsd: a.base_token_price_usd ? Number(a.base_token_price_usd) : null,
      liquidityUsd: a.reserve_in_usd != null ? Number(a.reserve_in_usd) : 0,
      volume24hUsd: a.volume_usd?.h24 != null ? Number(a.volume_usd.h24) : 0,
      priceChange24hPct: a.price_change_percentage?.h24 != null ? Number(a.price_change_percentage.h24) : null,
      txns24h: a.transactions?.h24
        ? {
            buys: a.transactions.h24.buys ?? 0,
            sells: a.transactions.h24.sells ?? 0,
            buyers: a.transactions.h24.buyers ?? 0,
            sellers: a.transactions.h24.sellers ?? 0,
            uniqueTraders: (a.transactions.h24.buyers ?? 0) + (a.transactions.h24.sellers ?? 0)
          }
        : null,
      fdvUsd: a.fdv_usd != null ? Number(a.fdv_usd) : null,
      marketCapUsd: a.market_cap_usd != null ? Number(a.market_cap_usd) : null,
      name: a.name?.split(' / ')[0] || mint.slice(0, 8),
      symbol: a.name?.split(' / ')[0] || mint.slice(0, 8),
      pairName: a.name || ''
    }
  })

  // 2. ENRICH — token metadata. NOTE: the per-token endpoint needs an API
  // key (401 on the public tier), so it only runs when COINGECKO_API_KEY
  // is set (free Analyst plan for registered builders). Names/symbols
  // already come from new_pools, so the feed works without it.
  // Rank by liquidity so the most relevant tokens are screened first.
  entries.sort((x, y) => (y.liquidityUsd || 0) - (x.liquidityUsd || 0))
  const top = entries.slice(0, 40)

  if (KEY) {
    for (const t of top) {
      try {
        const info = await cg(`/onchain/networks/solana/tokens/${t.mint}`)
        const attr = info?.data?.attributes || {}
        if (attr.name) t.name = attr.name
        if (attr.symbol) t.symbol = attr.symbol
        if (attr.address) t.mint = attr.address
      } catch (e) { console.log(`  token info failed for ${t.mint.slice(0, 8)}: ${e.message}`) }
      await sleep(2200)
    }
  } else {
    console.log('  (no API key: skipping per-token enrichment — 401 on public tier)')
  }

  // 3. SCREEN — mint/freeze authority via Solana RPC (batched)
  const auth = await mintAuthorities(top.map((t) => t.mint))
  for (const t of top) t.authority = auth[t.mint] || { unknown: true }

  // 4. SCORE + BRIEF
  for (const t of top) {
    const { score, verdict, flags } = scoreToken(t)
    t.score = score
    t.verdict = verdict
    t.flags = flags
    t.brief = buildBrief(t)
    t.aiBrief = null // filled by scripts/briefs.mjs (Haiku) when available
  }

  // 5. PUBLISH
  const feed = {
    meta: {
      generatedAt: new Date().toISOString(),
      source: 'CoinGecko Onchain API (public tier) + Solana RPC',
      agent: 'longtail-scout/0.1.0',
      network: 'solana',
      poolsScanned: pools.length,
      tokensScreened: top.length,
      attribution: 'Data by CoinGecko API'
    },
    tokens: top
  }
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, JSON.stringify(feed, null, 2))
  console.log(`  published ${top.length} tokens -> ${OUT}`)
  for (const t of top.slice(0, 10)) {
    console.log(`   [${t.verdict.padEnd(7)} ${String(t.score).padStart(3)}] ${t.symbol}  liq $${fmtUsd(t.liquidityUsd)}  vol $${fmtUsd(t.volume24hUsd)}  ${t.ageLabel}`)
  }
  console.log('Agent run complete.')
}

main().catch((e) => { console.error('Agent failed:', e); process.exit(1) })
