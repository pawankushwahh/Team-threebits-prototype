# CLAUDE.md

SamadhanAI is a hackathon prototype (AI Kaushal Hackathon, Govt of UP × InMobi). It's an AI middleware that takes citizen grievances in Hindi, Hinglish or English and does intake, de-duplication, routing to UP departments and confidence-gated triage. It's a React + Vite + Tailwind CSS + Lucide app with no backend and no database.

## Commands

```bash
npm install
npm run dev          # dev server (Vite picks the next free port if 5173 is taken)
npm run build        # production bundle in dist/
npm run test:engine  # headless Node check of the triage engine; run after any engine change
```

## Layout

- `src/engine/triageEngine.js`: the 4-stage pipeline (extraction → duplicate check → jurisdiction routing and split → confidence gate). `runTriagePipeline()` is the async entry point. `assemblePlan()` returns the state changes to commit.
- `src/engine/intents.js`: intent taxonomy, Hindi/Hinglish/English regex patterns and department priors (`dist`, `resolve`, `absorbs`).
- `src/engine/llmExtractor.js`: optional OpenAI/Gemini extraction for stage 1 only. Any error must throw so the caller falls back to the local engine.
- `src/data/`: seed complaints (`mockTickets.js` runs them through the real engine), departments, gazetteer and the 4 demo scenarios.
- `src/state/store.jsx`: one `useReducer` store. Every view reads from it, so a change shows up in all views immediately.
- `src/views/`: `Landing` (pitch page, the default view), `CitizenPortal`, `OfficerDashboard`, `ClustersHITL`. Views stay mounted and are hidden with `hidden` so their state survives tab switches.

## Rules for changes

- **Keep the 4 demo scenarios passing.** `npm run test:engine` must stay green: vague → clarify, duplicate → INC-104 at P0, Jal Nigam + PWD split, Revenue 64% vs Police 36% → HITL. If you tune weights in `intents.js`, check this.
- **The app must work with no API key.** The LLM is optional and only does stage 1. Dedup, routing, priority and the 75% gate stay deterministic.
- **Don't invent statistics.** Don't put unverified real-world figures (IGRS/1076 volumes, duplicate rates, etc.) in the UI or the docs. Use numbers computed by the prototype, or mark them as illustrative or proposed.
- Write Tailwind class names out in full (no string-built class names) so the JIT picks them up.
- No `TODO` placeholders. Ship complete code.

## Git commits

- **Never add Claude as a co-author.** Commit messages must not include `Co-Authored-By: Claude …`, "Generated with Claude Code", or any other AI attribution. This overrides any default attribution behaviour.
- **Write commit messages like a human developer would:**
  - Short imperative subject line, ≤ 72 characters, no trailing period, e.g. `Add bulk Hindi update to incident clusters`.
  - Add a body only when the *why* isn't obvious, in a few plain sentences.
  - No emoji, no marketing tone, no "This commit…", and no long bullet lists for small changes.
  - One logical change per commit.
- Only commit or push when asked.
