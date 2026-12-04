import { useEffect, useMemo, useState } from 'react'
import { fetchNewPoolsLive, fmtUsd, fmtPrice, timeAgo } from './lib/coingecko.js'

const VERDICT = {
  WATCH: { label: 'WATCH', cls: 'v-watch', blurb: 'Passed the screen. Worth a closer look.' },
  CAUTION: { label: 'CAUTION', cls: 'v-caution', blurb: 'Interesting, but something needs a second look.' },
  AVOID: { label: 'AVOID', cls: 'v-avoid', blurb: 'Failed the screen. The evidence says stay away.' }
}

function ScoreBar ({ score }) {
  const cls = score >= 65 ? 's-good' : score >= 40 ? 's-mid' : 's-bad'
  return (
    <div className="score">
      <div className={`score-num ${cls}`}>{score}</div>
      <div className="score-bar"><div className={`score-fill ${cls}`} style={{ width: `${score}%` }} /></div>
    </div>
  )
}

function TokenCard ({ t, onOpen, watched, onWatch }) {
  const v = VERDICT[t.verdict] || VERDICT.CAUTION
  const chg = t.priceChange24hPct
  return (
    <article className="card" onClick={() => onOpen(t)}>
      <div className="card-top">
        <div>
          <div className="sym">{t.symbol}</div>
          <div className="name">{t.name}</div>
        </div>
        <span className={`chip ${v.cls}`}>{v.label}</span>
      </div>
      <ScoreBar score={t.score} />
      <div className="metrics">
        <div><span>Liquidity</span><b>{fmtUsd(t.liquidityUsd)}</b></div>
        <div><span>24h volume</span><b>{fmtUsd(t.volume24hUsd)}</b></div>
        <div><span>Price</span><b>{fmtPrice(t.priceUsd)}</b></div>
        <div><span>24h</span><b className={chg >= 0 ? 'up' : 'down'}>{chg == null ? '—' : `${chg >= 0 ? '+' : ''}${chg.toFixed(1)}%`}</b></div>
      </div>
      <div className="card-foot">
        <span>{timeAgo(t.poolCreatedAt)}</span>
        <button
          className={watched ? 'watch on' : 'watch'}
          onClick={(e) => { e.stopPropagation(); onWatch(t.mint) }}
        >{watched ? '★ Watching' : '☆ Watch'}</button>
      </div>
      {t.flags?.length > 0 && <div className="flags">⚠ {t.flags[0]}{t.flags.length > 1 ? ` (+${t.flags.length - 1} more)` : ''}</div>}
    </article>
  )
}

function Detail ({ t, onClose, watched, onWatch }) {
  const v = VERDICT[t.verdict] || VERDICT.CAUTION
  if (!t) return null
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <button className="x" onClick={onClose}>✕</button>
        <div className="sheet-head">
          <div>
            <div className="sym big">{t.symbol}</div>
            <div className="name">{t.name}</div>
            <div className="mono dim">{t.mint}</div>
          </div>
          <div className="sheet-score">
            <ScoreBar score={t.score} />
            <span className={`chip ${v.cls}`}>{v.label}</span>
          </div>
        </div>
        <p className="verdict-line">{v.blurb}</p>
        <h3>Agent brief</h3>
        <p className="brief">{t.aiBrief || t.brief}</p>
        {t.aiBrief && <p className="brief sub">{t.brief}</p>}
        <h3>Evidence</h3>
        <ul className="evidence">
          <li>Liquidity in pool: <b>{fmtUsd(t.liquidityUsd)}</b></li>
          <li>24h volume: <b>{fmtUsd(t.volume24hUsd)}</b> · 24h price: <b>{t.priceChange24hPct == null ? '—' : `${t.priceChange24hPct.toFixed(1)}%`}</b></li>
          {t.txns24h && <li>24h flow: <b>{t.txns24h.buys} buys / {t.txns24h.sells} sells</b> from <b>{t.txns24h.uniqueTraders} traders</b></li>}
          <li>Pool age: <b>{t.ageLabel}</b> · FDV: <b>{fmtUsd(t.fdvUsd)}</b></li>
          <li>Mint authority: <b>{t.authority?.unknown ? 'unknown (RPC)' : t.authority?.mintAuthority ? 'ACTIVE ⚠' : 'renounced ✓'}</b> · Freeze authority: <b>{t.authority?.unknown ? 'unknown (RPC)' : t.authority?.freezeAuthority ? 'ACTIVE ⚠' : 'renounced ✓'}</b></li>
        </ul>
        {t.flags?.length > 0 && (
          <>
            <h3>Flags</h3>
            <ul className="evidence flags-list">{t.flags.map((f, i) => <li key={i}>⚠ {f}</li>)}</ul>
          </>
        )}
        <div className="links">
          <a href={`https://solscan.io/token/${t.mint}`} target="_blank" rel="noreferrer">Solscan ↗</a>
          <a href={`https://www.coingecko.com/en/coins/solana/${t.mint}`} target="_blank" rel="noreferrer">CoinGecko ↗</a>
          <a href={`https://birdeye.so/token/${t.mint}?chain=solana`} target="_blank" rel="noreferrer">Birdeye ↗</a>
          <button className={watched ? 'watch on' : 'watch'} onClick={() => onWatch(t.mint)}>{watched ? '★ Watching' : '☆ Add to watchlist'}</button>
        </div>
        <p className="dim small">Data by CoinGecko API · Scores are the agent's screen, not financial advice. Verify before you ape.</p>
      </div>
    </div>
  )
}

export default function App () {
  const [feed, setFeed] = useState(null)
  const [err, setErr] = useState(null)
  const [filter, setFilter] = useState('ALL')
  const [onlyWatched, setOnlyWatched] = useState(false)
  const [open, setOpen] = useState(null)
  const [live, setLive] = useState(null)
  const [liveErr, setLiveErr] = useState(null)
  const [watch, setWatch] = useState(() => {
    try { return JSON.parse(localStorage.getItem('scout-watch') || '[]') } catch { return [] }
  })

  useEffect(() => {
    fetch('./data/feed.json')
      .then((r) => { if (!r.ok) throw new Error(`feed ${r.status}`); return r.json() })
      .then(setFeed)
      .catch((e) => setErr(e.message))
  }, [])

  useEffect(() => {
    localStorage.setItem('scout-watch', JSON.stringify(watch))
  }, [watch])

  const toggleWatch = (mint) => setWatch((w) => w.includes(mint) ? w.filter((m) => m !== mint) : [...w, mint])

  const refreshLive = async () => {
    setLiveErr(null)
    try { setLive(await fetchNewPoolsLive(1)) } catch (e) { setLiveErr(e.message) }
  }

  const tokens = feed?.tokens || []
  const counts = useMemo(() => ({
    watch: tokens.filter((t) => t.verdict === 'WATCH').length,
    caution: tokens.filter((t) => t.verdict === 'CAUTION').length,
    avoid: tokens.filter((t) => t.verdict === 'AVOID').length
  }), [tokens])

  const shown = tokens.filter((t) =>
    (filter === 'ALL' || t.verdict === filter) && (!onlyWatched || watch.includes(t.mint)))

  return (
    <div className="app">
      <header>
        <div className="brand">
          <div className="logo">◉</div>
          <div>
            <h1>LONGTAIL SCOUT</h1>
            <p>AI research agent for Solana's long tail</p>
          </div>
        </div>
        <div className="agent-status">
          <span className="dot" />
          <span>Agent {feed ? `last run ${timeAgo(feed.meta.generatedAt)}` : 'loading…'}</span>
          <span className="attrib">Data by CoinGecko API</span>
        </div>
      </header>

      <section className="hero">
        <h2>New Solana tokens, screened before you ape.</h2>
        <p>The agent watches CoinGecko's newest Solana pools around the clock, checks liquidity, flow and on-chain authorities, and writes a plain-language brief for every token — so you see the risk before the chart does.</p>
      </section>

      {err && <div className="banner err">Feed failed to load: {err}. The agent publishes every 30 minutes.</div>}
      {feed && (
        <section className="stats">
          <div><b>{feed.meta.poolsScanned}</b><span>pools scanned</span></div>
          <div><b>{feed.meta.tokensScreened}</b><span>tokens screened</span></div>
          <div><b className="up">{counts.watch}</b><span>watch</span></div>
          <div><b className="warn">{counts.caution}</b><span>caution</span></div>
          <div><b className="down">{counts.avoid}</b><span>avoid</span></div>
        </section>
      )}

      <div className="toolbar">
        <div className="filters">
          {['ALL', 'WATCH', 'CAUTION', 'AVOID'].map((f) => (
            <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>
          ))}
          <button className={onlyWatched ? 'on' : ''} onClick={() => setOnlyWatched(!onlyWatched)}>★ Watchlist ({watch.length})</button>
        </div>
        <button className="live-btn" onClick={refreshLive}>⟳ Refresh live wire</button>
      </div>

      {live && (
        <section className="live">
          <h3>Live wire — fresh from CoinGecko, unscored <span className="dim">(the agent screens these on its next run)</span></h3>
          <div className="wire">
            {live.slice(0, 8).map((t) => (
              <div key={t.poolAddress} className="wire-item">
                <b>{t.symbol}</b><span>{fmtUsd(t.liquidityUsd)} liq</span><span>{timeAgo(t.poolCreatedAt)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      {liveErr && <div className="banner err">Live wire failed: {liveErr} (public API rate limit — try again in a minute).</div>}

      <main className="grid">
        {shown.map((t) => (
          <TokenCard key={t.mint} t={t} onOpen={setOpen} watched={watch.includes(t.mint)} onWatch={toggleWatch} />
        ))}
      </main>
      {shown.length === 0 && !err && <p className="dim empty">No tokens match this filter yet.</p>}

      <section className="method">
        <h3>How the agent screens</h3>
        <ol>
          <li><b>Monitor</b> — newest Solana pools from CoinGecko Onchain API.</li>
          <li><b>Screen</b> — liquidity depth, 24h volume vs liquidity, buy/sell balance, trader mix, pool age.</li>
          <li><b>Verify on-chain</b> — Solana RPC mint &amp; freeze authority: can the team still inflate supply or freeze holders?</li>
          <li><b>Score &amp; brief</b> — 0–100 score, WATCH / CAUTION / AVOID verdict, and a plain-language brief with the evidence.</li>
          <li><b>Publish</b> — this feed refreshes every 30 minutes. Scores are a screen, not financial advice.</li>
        </ol>
      </section>

      <footer>
        <span>Longtail Scout · Built for the CoinGecko Long Tail hackathon (AI Agents track) on Solana.</span>
        <span>Data by CoinGecko API · Prices from on-chain pools · Not financial advice.</span>
      </footer>

      {open && <Detail t={open} onClose={() => setOpen(null)} watched={watch.includes(open.mint)} onWatch={toggleWatch} />}
    </div>
  )
}
