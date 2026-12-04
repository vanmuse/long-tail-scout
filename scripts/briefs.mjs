// Longtail Scout — AI brief writer.
//
// Reads public/data/feed.json, takes the top 5 tokens by score, and asks
// GLM-5.4 (via ZenMux — CanTrustAI's key is out of credits as of 4 Des 2026,
// every model there returns HTTP 500 "Insufficient credits") to write a
// plain-language analyst brief for each — strictly from the supplied
// evidence, no invented facts, no price predictions. Writes the briefs back
// as `aiBrief`.
//
// The structured brief (scripts/agent.mjs) is always the fallback: if the
// LLM call fails or returns something unusable, the token keeps its
// evidence-based brief and aiBrief stays null.
//
// Run:  node scripts/briefs.mjs
// Cost: ~$0.001 per brief at ZenMux PAYG rates (5 briefs ≈ $0.005/run).

import { readFileSync, writeFileSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const execFileAsync = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const FEED = join(ROOT, 'public', 'data', 'feed.json')
const HELPER = '/home/hatch/workspace/custom-connectors/custom.zenmux/bin/zenmux.py'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function promptFor (t) {
  const lines = [
    'You are a crypto research analyst writing a brief for a retail trader.',
    'Write 2-3 short sentences, plain language, no hype, no financial advice.',
    'Use ONLY the facts below. Do not invent a narrative, team, roadmap or use case.',
    'Do not predict the price. End with one line: the single biggest risk.',
    '',
    `Token: ${t.symbol} (${t.name}), Solana mint ${t.mint}`,
    `Pool opened: ${t.ageLabel}; pair: ${t.pairName}`,
    `Liquidity in pool: $${(t.liquidityUsd ?? 0).toLocaleString()}`,
    `24h volume: $${(t.volume24hUsd ?? 0).toLocaleString()}`,
    `Price change: ${t.priceChange24hPct == null ? 'n/a' : t.priceChange24hPct.toFixed(1) + '%' + (t.ageMinutes < 60 ? ' since the pool opened (pool is only ' + t.ageMinutes + 'm old — do NOT call it a 24h change)' : ' (24h)')}; price: ${t.priceUsd ?? 'n/a'} USD`,
    `24h flow: ${t.txns24h ? `${t.txns24h.buys} buys vs ${t.txns24h.sells} sells from ${t.txns24h.uniqueTraders} traders` : 'n/a'}`,
    `FDV: ${t.fdvUsd ? '$' + t.fdvUsd.toLocaleString() : 'n/a'}`,
    `Mint authority: ${t.authority?.unknown ? 'unknown' : t.authority?.mintAuthority ? 'STILL ACTIVE' : 'renounced'}; freeze authority: ${t.authority?.unknown ? 'unknown' : t.authority?.freezeAuthority ? 'STILL ACTIVE' : 'renounced'}`,
    `Agent score: ${t.score}/100, verdict ${t.verdict}`,
    `Flags: ${t.flags?.length ? t.flags.join('; ') : 'none'}`
  ]
  return lines.join('\n')
}

async function llmBrief (t) {
  const { stdout } = await execFileAsync('python3', [
    HELPER, 'chat',
    '--model', 'z-ai/glm-5.4',
    '--prompt', promptFor(t),
    '--max-tokens', '1000'
  ], { timeout: 90000 })
  const out = JSON.parse(stdout)
  if (out?.http_status !== 200) throw new Error(`ZenMux ${out?.http_status}: ${JSON.stringify(out?.result || out?.body || out).slice(0, 200)}`)
  const text = out?.result?.choices?.[0]?.message?.content?.trim?.() || ''
  if (!text || text.length < 40) throw new Error('empty/short LLM reply')
  // Guard: strip any markdown fences, keep it to ~3 sentences.
  return text.replace(/```/g, '').trim().slice(0, 900)
}

async function main () {
  const feed = JSON.parse(readFileSync(FEED, 'utf8'))
  const ranked = [...feed.tokens].sort((a, b) => b.score - a.score).slice(0, 5)
  console.log(`Briefing top ${ranked.length} tokens with GLM-5.4…`)
  for (const t of ranked) {
    try {
      t.aiBrief = await llmBrief(t)
      console.log(`  ✓ ${t.symbol}: ${t.aiBrief.slice(0, 90)}…`)
    } catch (e) {
      console.log(`  ✗ ${t.symbol}: ${e.message} — keeping structured brief`)
      t.aiBrief = null
    }
    await sleep(3000)
  }
  feed.meta.briefsAt = new Date().toISOString()
  feed.meta.briefsModel = 'z-ai/glm-5.4 (ZenMux)'
  writeFileSync(FEED, JSON.stringify(feed, null, 2))
  console.log('Briefs written to feed.json')
}

main().catch((e) => { console.error('Briefs failed:', e); process.exit(1) })
