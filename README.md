# Longtail Scout — AI research agent for Solana's long tail

**CoinGecko Long Tail hackathon · AI Agents track · 1–15 Dec 2026**

An autonomous AI agent that discovers, screens and explains new Solana tokens —
so you see the risk before the chart does.

## What it does

Every 30 minutes the agent runs a loop:

1. **Monitor** — CoinGecko Onchain API, newest Solana pools.
2. **Screen** — liquidity depth, 24h volume vs liquidity, buy/sell balance,
   trader mix (bot-like?), pool age.
3. **Verify on-chain** — Solana RPC mint & freeze authority: can the team still
   inflate supply or freeze holders?
4. **Score & brief** — 0–100 score, `WATCH` / `CAUTION` / `AVOID` verdict, and a
   plain-language brief with the evidence. Top tokens get an LLM brief
   (GLM-5.4 via ZenMux); the structured evidence brief is always the fallback.
5. **Publish** — this dashboard (`public/data/feed.json`) + a live wire of fresh
   pools, clearly labelled unscored.

Scores are a screen, not financial advice. Verify before you ape.

## Run it

```bash
npm install
npm run agent:full   # fetch + screen + brief (writes public/data/feed.json)
npm run dev          # local dev server
npm run build        # static build -> dist/ (deploy anywhere static, e.g. GitHub Pages)
```

The app works **without any API key** on CoinGecko's public tier (rate-limited).
Registered Long Tail builders get a free Analyst plan key via the access form —
put it in `.env` as `COINGECKO_API_KEY` (and `VITE_COINGECKO_API_KEY` for the
live wire). Never commit a key: `.env` is git-ignored and only `env.example`
is shared.

## How the agent scores (transparent)

| Signal | Effect |
|---|---|
| Liquidity ≥ $20K / $5–20K / $1–5K / < $1K | +10 / +4 / −8 / −18 |
| 24h volume > $1K | +6 |
| Volume > 5× liquidity (wash churn) | −6 |
| Almost no trading (< $100 vol, thin pool) | −6 |
| Bot-like (many txns, few traders) | −8 |
| Heavy selling (sells > 3× buys) | −8 |
| ≥ 15 unique traders (real distribution) | +3 |
| Mint authority still active | −15 |
| Freeze authority still active | −12 |
| Pool younger than 1 hour | −3 |

Verdicts: **WATCH ≥ 65** · **CAUTION 40–64** · **AVOID < 40**.

## Data & attribution

Data by CoinGecko API. Prices from on-chain pools. Solana data via public RPC.
Built for the CoinGecko Long Tail hackathon (AI Agents track) on Solana.

## Repo

- Agent: `scripts/agent.mjs` (monitor → screen → score → publish)
- AI briefs: `scripts/briefs.mjs` (GLM-5.4 via ZenMux)
- Dashboard: Vite + React, static export
- Plan & verified rules: `HACKATHON-PLAN.md`
