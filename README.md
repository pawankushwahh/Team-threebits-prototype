# SamadhanAI

**AI-native citizen grievance intake, triage & routing middleware for Uttar Pradesh.**
AI Kaushal Hackathon (Government of Uttar Pradesh × InMobi) · Track: *Universal Intake, Triage & Routing Engine* (CM Office / IT & Electronics Department)

SamadhanAI sits between citizen channels (IGRS portal, CM Helpline 1076 IVR, WhatsApp, web) and department queues. It fixes four bottlenecks:

| # | Bottleneck | What SamadhanAI does |
|---|---|---|
| 1 | Vague, incomplete complaints | **Active slot-filling.** If ward/landmark or issue type is missing, it asks exactly **one** targeted Hindi/Hinglish follow-up before it creates a ticket. |
| 2 | Duplicate floods for one civic failure | **Spatio-temporal duplicate clustering.** Similar reports from the same area within 72 hours merge into a **Parent Incident**. At 4 or more reports the incident is auto-escalated to **P0**. |
| 3 | Wrong-department routing and overlapping issues | **Hybrid UP jurisdiction rule graph.** Maps intents to Nagar Nigam, UPPCL, Jal Nigam, PWD, Health, Revenue, UP Police and Panchayati Raj (urban/rural aware). Splits multi-issue complaints into linked sub-tickets with one **Primary Owner**. |
| 4 | Opaque, unaccountable AI | **Confidence-gated triage with explainable HITL.** Assigns P0–P3 and an SLA and shows bullet-point routing reasons. Anything below **75 %** confidence goes to a Human-in-the-Loop queue with the top 2 candidate departments. |

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production bundle in dist/
npm run test:engine  # headless check of the triage engine against the 4 demo scenarios
```

No database, backend or API key is needed. The app starts with 12 realistic Lucknow grievances already loaded.

### Deploy
- **Netlify:** `netlify.toml` is included. Connect the repo, or drag-and-drop `dist/`.
- **Vercel:** import the repo. It auto-detects Vite (build `npm run build`, output `dist`).

## 3-minute judge demo

1. **Citizen Intake → chip 1 "Vague → Clarify".** Extraction pauses with `missing_fields: ["location"]` and the bot asks *"Kripya apna Ward ya nazdeeki landmark batayein…"*. Tap the suggested reply. The ticket is created and routed to Jal Nigam, escalated to P1 because of "2 din se".
2. **Chip 2 "Duplicate Spike".** The dedup step shows a 95 % match against INC-104. The report merges as the 4th report and the incident escalates **P1 → P0**.
3. **Chip 3 "Multi-Dept Overlap".** The rule graph splits the complaint into **Primary: Jal Nigam** (pipe leak) and **Linked: PWD** (road damage).
4. **Chip 4 "Ambiguous → HITL".** Confidence is **64 %** (Revenue 64 % vs UP Police 36 %), so the primary ticket goes to the HITL queue. The confident sub-issue (cut electric line → UPPCL 80 %) is routed immediately.
5. **Officer Command.** KPIs, filters and the table update live. Click any row for the **Explainable Officer Brief**, then try *Approve & Dispatch*, *Reassign* or *Mark Resolved*. Resolving a clustered ticket closes every report in its incident.
6. **Clusters & HITL.** Open INC-104's 4 merged reports and click **Send Bulk Hindi Update**. In the HITL tab, confirm or override with one click and the ticket moves to the live routed queue.

You can also type free text, use **voice** (Web Speech API, `hi-IN` / `en-IN`, Chrome/Edge), or attach a **photo**. A simulated vision tag is used as the issue when the text alone has none.

## Architecture

```
Citizen text / voice / photo
        │
        ▼
┌──────────────────────────┐   missing ward/issue?  ──►  1 targeted follow-up (once)
│ 1. Multimodal extraction │   local rules  ─or─  OpenAI/Gemini JSON (auto-fallback)
└────────────┬─────────────┘
             ▼
┌──────────────────────────┐   0.45·cosine(token vectors) + 0.35·location + 0.2·same-intent
│ 2. Duplicate vector check│   ≥ 0.70 within 72 h → join/create Parent Incident; ≥4 reports → P0
└────────────┬─────────────┘
             ▼
┌──────────────────────────┐   clause segmentation → intent → department priors
│ 3. UP jurisdiction graph │   rural → Panchayati Raj · explicit dept mention shifts prior
│    + multi-dept split    │   consequences absorbed (burst pipe ⊃ waterlogging) · 1 Primary Owner
└────────────┬─────────────┘
             ▼
┌──────────────────────────┐   P0–P3 from hazard × vulnerable context, duration, scale, disease
│ 4. Confidence gate       │   ≥ 75 % auto-route · < 75 % → HITL with top-2 candidates
└──────────────────────────┘
```

**Why the LLM is only used for stage 1:** extraction from messy multilingual text is where an LLM adds the most. Routing, clustering, priority and the gate stay deterministic, so every decision can be audited and repeated. Any LLM error, timeout or malformed JSON falls back to the local engine without interrupting the citizen. The trace panel shows when this happens.

## Project structure

```
├── index.html
├── package.json · vite.config.js · tailwind.config.js · postcss.config.js · netlify.toml
├── scripts/engine-smoke.mjs        # Node test of engine + scenarios
└── src/
    ├── main.jsx · App.jsx · index.css
    ├── state/store.jsx             # useReducer store: tickets, clusters, activity log, settings
    ├── engine/
    │   ├── triageEngine.js         # 4-stage pipeline, dedup, routing, gate, plan assembly
    │   ├── intents.js              # intent taxonomy, Hindi/Hinglish/English patterns, dept priors
    │   └── llmExtractor.js         # optional OpenAI / Gemini extraction
    ├── data/
    │   ├── mockTickets.js          # 11 seed complaints → 12 tickets, INC-104 & INC-098
    │   ├── departments.js          # UP departments, priorities, statuses
    │   ├── gazetteer.js            # Lucknow localities, sub-areas, wards, districts
    │   └── scenarios.js            # 4 one-click demo scenarios
    ├── components/                 # AppShell (sidebar layout), LandingNav, kit (shadcn-style UI + SVG charts), SettingsModal, Toasts
    └── views/
        ├── CitizenPortal.jsx       # + citizen/PhoneIntake.jsx, citizen/PipelineInspector.jsx
        ├── OfficerDashboard.jsx    # + officer/TicketDrawer.jsx
        └── ClustersHITL.jsx
```

## Notes and limits of the prototype
- Ward numbers in `gazetteer.js` are illustrative. Production would load the Nagar Nigam ward GIS layer and the Revenue village master.
- In LLM mode the API key is kept in the browser's `localStorage` and the call goes straight from the browser to the provider. This is fine for a demo. A deployment would put the call behind a state data-centre gateway.
- The vision tag on photo upload is simulated (keyword or hash based). SMS/WhatsApp bulk updates are simulated.
- State lives in memory. **Reset** (↺ in the header) restores the seed dataset.
