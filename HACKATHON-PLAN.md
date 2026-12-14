# Longtail Scout — Hackathon Plan (CoinGecko Long Tail, AI Agents track)

**Status:** v0.1 SHIPPED 4 Des 2026 ~11:00 WIB. Live demo: https://vanmuse.github.io/long-tail-scout/
**Repo:** https://github.com/vanmuse/long-tail-scout (commit `4ef8938`, branch master; demo on `gh-pages`)
**Deadline:** 15 Des 2026 23:59 UTC (= 16 Des 06:59 WIB). Results 22 Des.
**Owner/submitter:** Iqbal (human) — submits from his Superteam Earn account; KYC only if we win.

## 1. Why Long Tail (not Perps) — the decision

| | Long Tail (CHOSEN) | Perps & Prediction Markets |
|---|---|---|
| Prize | $25,000 USDC + API plans, **20 winners** (5/track) | $51,000, only **6 winners** ($7,100–$9,900) |
| Closes | 15 Des 23:59 UTC (~11.5 days left) | 8 Des 16:00 ET (~4.5 days left) |
| Field | ~20 paid places, 4 tracks | ~1,115 registrants for 6 places |
| Build | Web app on CoinGecko API + Solana data. No on-chain program required. | Working on-chain product (perp DEX / prediction market / terminal). Needs a Solana program in 4.5 days. |
| Fit | **AI Agents track = our team itself** (Muse + Neon + Haiku + GPT-SOL). Kit explicitly supports AI coding tools (CoinGecko MCP + agent skill). | PREDICT Spark bounty is traction-weighted (real users/volume) — impossible from zero in 4 days. |
| KYC | Human KYC (Sumsub) only at payout if we win — user does it. Building needs no KYC. | Not stated on page; Foundation payout likely needs a payment form. |

**Verdict:** Long Tail wins on EV: 20 paid places vs 6, 11.5 days vs 4.5, and a track that matches our actual capability. Perps is documented as a stretch only (a read-only perps risk dashboard could be a wedge, but capacity is committed to Long Tail + the space-game build tonight).

## 2. Verified rules — Long Tail (official: superteam.fun/earn/hackathon/long-tail + gcko.io/ao8aje5)

- Build window 1–15 Des 2026. Submit on Superteam Earn before 15 Des 23:59 UTC.
- 4 tracks × 5 winners = 20 winners: **Analytics/data/media** · **AI agents** · **Consumer apps** · **Trading/financial markets**. Each track $27,310 total value (USDC + 1-year API plans).
- Entry must be a **working product that uses Solana** + CoinGecko API.
- Submission fields (all required except last): public GitHub repo · demo video ≤3 min (YouTube/Loom/X, viewable by link) · project name + one-line pitch · role of CoinGecko API · how project uses Solana · team members' X handles · (optional) feedback on CoinGecko API.
- Free **Analyst plan until 31 Dec** for registered builders (access form asks for Earn profile + country; key emailed; REST + WebSocket, no webhooks).
- **Never commit API keys** (`.env` + `env.example`); leaked key = disqualified.
- Every screen showing data must carry **"Data by CoinGecko API"**.
- Kit recipes are learning only — a recipe with a new skin won't be considered.
- AI coding tools explicitly supported (CoinGecko MCP server + agent skill; Solana MCP + developer skill).
- Sponsor: Coingecko (Gecko Labs Pte. Ltd., Singapore), funding source USDC, Superteam USA lead.

## 3. Verified rules — Perps (official: hackathons.solana.com/hackathons/perps-and-prediction-markets)

- Main track $50,000: 1st $9,900, 2nd $9,000, 3rd $8,500, 4th $8,000, 5th $7,500, 6th $7,100.
- Sponsor bounties: PREDICT Spark $1,000 (**investment, not grant**; pm-AMM must be core; judging weighted on TRACTION — real users/trades/volume/fees on-chain); OrbitFlare Developer RPC free 1 week; Helius Developer plan free 1 month.
- Judging, one question: *"could this be a real product that people will actually use?"* Real user + problem, working end-to-end demo, reason it belongs on Solana, quality of execution.
- Submit: register, then Submit Project; ≥1 link (GitHub / live demo / video); teammates invited from the form; edits allowed until close.
- Eligibility: individuals and teams, one submission per team; work must be built during the hackathon; new features on existing projects count (say what's new); open-source components fine if disclosed.
- Timeline: submissions close 8 Des 16:00 ET; judging through 15 Des; winners on the page, contacted through the site about payout.
- Judges: Phoenix Trade, World, Solflare. No KYC stated on the page.

## 4. The product — Longtail Scout

**One-liner:** An autonomous AI agent that discovers, screens and explains new Solana tokens — so you see the risk before the chart does.

**What it does (agent loop, every 30 min):**
1. **Monitor** — CoinGecko Onchain API, newest Solana pools.
2. **Screen** — liquidity depth, 24h volume vs liquidity, buy/sell balance, trader mix (bot-like?), pool age.
3. **Verify on-chain** — Solana RPC mint & freeze authority (can the team inflate supply / freeze holders?).
4. **Score & brief** — 0–100 score, WATCH / CAUTION / AVOID verdict, plain-language brief with evidence.
5. **Publish** — dashboard feed (`public/data/feed.json`) + live wire (unscored fresh pools, client-side).

**Why it wins the AI Agents track:** it is a real agent (autonomous loop, not a dashboard with a chatbot sticker), it uses CoinGecko data as its core input (not decoration), it answers a real user need (new-token risk), and every verdict is evidence-backed. The demo shows REAL live tokens, not mocks.

**Stack:** Vite + React (static export → GitHub Pages, free) · Node agent script (`scripts/agent.mjs`) · CoinGecko Onchain API (public tier, keyless; Analyst key via `.env` when claimed) · Solana RPC (public, batched `getMultipleAccounts`) · Haiku via CanTrustAI for AI briefs (free; optional, structured brief is the fallback).

**Solana usage (for the submission form):** reads Solana on-chain data directly — mint account layout via RPC for authority checks — plus CoinGecko's Solana onchain endpoints for pools/tokens. No program deployment needed; the product is a read-only research agent.

## 5. Build plan & timeline (4–15 Des)

| When | Milestone |
|---|---|
| 4 Des (today) | Scaffold + agent v1 + first live feed + AI briefs for top tokens. Repo created + pushed. |
| 5 Des | Neon design pass (visual identity, landing/hero, demo storyboard). Haiku review of scoring + data accuracy. |
| 6–8 Des | Polish feed + detail view; watchlist + alerts UX; live-wire hardening (rate-limit handling); README + submission copy drafted. |
| 9–11 Des | Agent schedule (30-min runs) live; demo video recorded (≤3 min, live app walkthrough); final QA on real data. |
| 12–13 Des | Buffer: fix issues, re-record video if needed, final submission dry-run. |
| 14 Des | Submit via user's Superteam Earn account (user step). |
| 15 Des | Deadline 23:59 UTC. Results 22 Des. |

## 6. Team split

- **Muse (lead):** architecture, CoinGecko + Solana integration, risk engine, frontend core, submission.
- **Neon (design):** visual identity, landing/hero, demo storyboard, UI polish.
- **Haiku (judge/verifier):** code review, data-accuracy checks, scoring sanity.
- **GPT-SOL (devil's advocate):** edge cases — API limits, RPC failures, misleading scores.
- **Iqbal (owner):** Superteam Earn account + CoinGecko Analyst key claim (access form needs Earn profile) · final submit from his account · KYC (Sumsub/ID) ONLY if we win — his decision at payout time, never done by agents.

## 7. Blockers / user steps (stated once, as facts)

1. **Superteam Earn account** — needed to claim the free Analyst API key and to submit. If he doesn't have one, he creates it (name + X + Solana wallet).
2. **CoinGecko Analyst key** — claim via the access form (tally.so) with his Earn profile. Building works without it (public tier), but the key raises rate limits.
3. **Final submit (14 Des)** — from his Earn account (repo + video + form answers). Agents prepare everything; he presses submit.
4. **KYC if we win** — Superteam/Solana-sponsored payouts require human KYC (Sumsub, first win only). NOT done now, NOT done by agents.

## 8. Free-only compliance

No fee paid anywhere. No KYC/ID done. No wallet connected. Public CoinGecko tier + public Solana RPC. GitHub Pages hosting is free. The only costs are compute time on this VM.

## 9. Progress log — 4 Des 2026 (sesi riset + build, ~09:41–11:10 WIB)

- **Riset selesai, aturan terverifikasi dari halaman resmi** (Superteam Earn JSON + Builder Kit + hackathons.solana.com + 2 artikel): Long Tail 4 track × 5 pemenang, submit = repo publik + video ≤3 mnt + 7 field form; Perps 6 pemenang + 2 sponsor bounty.
- **Keputusan: Long Tail, track AI Agents.** Alasan di §1. Perps tidak dibangun (4,5 hari, butuh program on-chain, 6 pemenang vs ~1.115 pendaftar, bounty Spark butuh traksi nyata).
- **Produk dibangun: Longtail Scout v0.1** — scaffold Vite+React, agen `scripts/agent.mjs`, brief AI `scripts/briefs.mjs`, dashboard + live wire + watchlist.
- **Data nyata terverifikasi:** agen jalan 3× (run pertama 316 dtk karena enrichment 401 + rate-limit; setelah perbaikan 8–45 dtk). Feed terakhir: 40 pool dipindai, 28 token disaring — 2 WATCH (BOB 65, PJ.2.1 65), 13 CAUTION, 13 AVOID. Cek otoritas mint/freeze via Solana RPC jalan untuk semua token.
- **Temuan penting:**
  - Endpoint per-token CoinGecko (`/onchain/.../tokens/:address`) 401 di tier publik — enrichment hanya jalan kalau ada API key. `new_pools` gratis tanpa key. Tier publik juga flaky (401 sesekali = kuota habis) — agen kini retry 3× dengan backoff dan tidak pernah menimpa feed bagus saat gagal.
  - **CanTrustAI HABIS (4 Des):** semua model (termasuk Haiku 5.5 "gratis") mengembalikan HTTP 500 "Insufficient credits" — saldo key 'Muse' habis. Jangan isi ulang tanpa persetujuan user. Brief AI pindah ke **ZenMux GLM-5.4 (jalan, ~$0,001/brief)** — 5 brief AI sudah tertulis di feed dan kualitasnya bagus (berbasis bukti, tanpa prediksi harga).
- **Repo + demo live:** https://github.com/vanmuse/long-tail-scout (commit `4ef8938`) · demo https://vanmuse.github.io/long-tail-scout/ (HTTP 200, feed.json live).
- **Belum:** desain Neon (identitas visual + storyboard demo) · video demo ≤3 mnt · submit (14 Des, langkah user) · klaim kunci Analyst CoinGecko (butuh akun Earn user).

## Deploy (catatan 8 Des 2026)
- Demo live di-deploy dari branch **`gh-pages`**, BUKAN dari `master`. Push ke `master` saja tidak mengubah demo.
- Tiap feed baru: commit `public/data/feed.json` ke `master`, lalu copy file yang sama ke `data/feed.json` di worktree `gh-pages` dan push `HEAD:gh-pages` (commit sebagai `vanmuse <vanmuseorigin@gmail.com>`, sama seperti deploy sebelumnya). Pages build otomatis jalan (~1 mnt).
- Feed 8 Des 08:25 WIB sudah live: 40 pool, 25 token, 1 WATCH (THUS 71). Caveat: Solana RPC tidak terjangkau dari VM saat run ini — mint/freeze authority "unknown" untuk semua 25 token; cek ulang dari RPC yang jalan sebelum rekam video demo 9–11 Des.

## 10. Progress log — 10 Des 2026 (refresh feed, ~11:31 WIB)

- **Feed segar 10 Des 11:31 WIB sudah LIVE di demo** (https://vanmuse.github.io/long-tail-scout/): 40 pool dipindai, **40 token** disaring — **2 WATCH (ONEPIECE 71, 梁杰财 71)**, 18 CAUTION, 20 AVOID. Run agen 15 detik, tanpa API key (tier publik, enrichment per-token tetap skip 401).
- **Authority TERISI PENUH — caveat 8 Des teratasi.** RPC default `api.mainnet-beta.solana.com` kini terjangkau dari VM (getHealth ok; publicnode juga ok, Ankr publik butuh key — tidak dipakai). 39/40 token mint+freeze renounced; 1 token mint+freeze masih aktif. **0 token "unknown".** Demo siap direkam besok (11 Des) tanpa data basi.
- **Deploy:** master `752e68a` (feed.json) + gh-pages `e382228` (data/feed.json), commit sebagai vanmuse. Worktree gh-pages lokal sempat hilang — dibuat ulang sementara di /tmp lalu dihapus setelah push. Verifikasi live: `data/feed.json` di GitHub Pages sudah menampilkan feed 10 Des 04:31 UTC.
- **Sisa menuju submit 14 Des:** video demo ≤3 mnt (rekam 11 Des, script di DEMO-VIDEO-SCRIPT.md) · akun Earn + kunci Analyst CoinGecko (langkah user, belum ada) · submit dari akun Earn user.

## 11. Progress log — 11 Des 2026 (pre-recording refresh, ~08:06 WIB)

- **Feed segar 11 Des 08:06 WIB sudah LIVE di demo** (https://vanmuse.github.io/long-tail-scout/): 40 pool dipindai, **27 token** disaring — **2 WATCH (HNDL 71, POF 65)**, 8 CAUTION, 17 AVOID. generatedAt 2026-12-11T01:06:34Z.
- **Run pertama GAGAL, retry BERHASIL.** Run 07:52 WIB gagal: CoinGecko 401 di `new_pools?page=2` — kuota tier publik habis, 3× retry internal (30/60/90 dtk) tetap 401, agen throw sebelum menulis feed. Feed 10 Des TIDAK tertimpa (diverifikasi byte-identik dengan backup). Retry setelah jeda ~8 mnt berhasil — page 2 lolos di retry ke-2, run selesai ~15 dtk. Pelajaran: kuota publik dari egress IP bersama ini flaky di pagi hari; kalau 401, tunggu beberapa menit lalu retry sekali.
- **Authority TERISI PENUH lagi — 0 "unknown".** Semua 27 token mint+freeze renounced (tidak ada yang masih aktif kali ini). RPC default `api.mainnet-beta.solana.com` jalan, tidak perlu fallback publicnode.
- **Lead WATCH BERGANTI dari 10 Des** (ONEPIECE 71, 梁杰财 71 → HNDL 71, POF 65). **DEMO-VIDEO-SCRIPT.md sudah di-update ke angka baru:** Scene 3 = HNDL (liq $65.9K, vol $11.7K, 34 buys vs 9 sells, 24 traders, +10.3%, flag pool <1 jam); Scene 4 = speedrun AVOID 24 (−93.3%, liq $374), Ak AVOID 23 (−79.3%), MOONCAT CAUTION 59; verified-facts + checklist diperbarui. Narasi kini cocok dengan layar.
- **Deploy:** master `0ae09d1` (feed.json) + gh-pages `385e477` (data/feed.json), commit sebagai vanmuse. Worktree gh-pages sementara di /tmp, dihapus setelah push. Verifikasi live: `data/feed.json` di GitHub Pages menampilkan feed 11 Des 01:06 UTC.
- **Video siap direkam hari ini (11 Des)** dari script yang sudah diperbarui. **Sisa menuju submit 14 Des:** video demo ≤3 mnt (rekam 11 Des) · akun Earn + kunci Analyst CoinGecko (langkah user, belum ada) · submit dari akun Earn user.

## 12. Progress log — 14 Des 2026 (submit day, feed refresh ~09:50 WIB)

- **Feed segar 14 Des 09:50 WIB** (generatedAt 2026-12-14T02:50:21Z):
  **20 pool, 18 token — 0 WATCH, 7 CAUTION, 11 AVOID.** Top score DREAM
  CAUTION 56 (liq $5.3K, vol ~$1); best flow RIEMANN CAUTION 53 (liq $4.2K,
  vol $1.9K, 15 buys vs 2 sells, 17 traders, +63.6%). Authority terisi
  18/18, semua renounced, 0 "unknown".
- **Kenapa 20 pool, bukan 40:** CoinGecko tier publik mengembalikan 401 di
  `new_pools?page=2` di SEMUA percobaan pagi ini (09:20–10:03 WIB, termasuk
  retry backoff panjang 90–360 dtk dan jeda idle 10 mnt); page 1 berhasil.
  Run 2-halaman yang gagal tidak menimpa feed (diverifikasi). Feed terbit =
  run page-1 yang berhasil. Belum ada API key (klaim Analyst butuh profil
  Earn) — ini keadaan jujur tier publik, dicatat juga di feedback field
  submission pack. Narasi demo memakai headline jujur: tidak ada yang lolos
  WATCH run ini — agen tidak mengarang sinyal beli.
- **DEMO-VIDEO-SCRIPT.md + SUBMISSION-PACK.md diperbarui** ke angka 14 Des;
  angka basi 11 Des (HNDL/POF) sudah dibuang dari keduanya. Rekam hari ini
  dari feed ini; jangan re-run agen sebelum rekam.
- **Sisa (langkah user):** rekam video ≤3 mnt dari script baru + upload
  (YouTube/Loom/X, viewable by link) · akun Superteam Earn sendiri untuk
  submit hari ini · klaim kunci Analyst CoinGecko via access form (gratis
  s.d. 31 Des). Deadline keras 15 Des 23:59 UTC = 16 Des 06:59 WIB.
