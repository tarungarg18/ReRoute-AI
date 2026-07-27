# ReRoute AI

Autonomous travel-disruption concierge for American Express Codestreet 2026.

**Team Jugaad** — Tara Chand, Siddhant, Tausique Shams (IIT Guwahati)

A flight delay rarely ends at the flight. Connections slip, hotels miss cut-off, transfers go invalid. ReRoute AI watches the itinerary, figures out what broke, ranks recovery options, and asks for one approval when it matters.

Round 1 deck: [docs/Final.pptx](docs/Final.pptx)

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

| Command | What it does |
|---------|----------------|
| `npm run dev` | Dev server |
| `npm run build` | Typecheck + production build |
| `npm run preview` | Preview the build |
| `npm run lint` | Lint |

## Why this exists

Disruptions are expensive and messy — roughly 8.2 min of reactionary delay per European flight (2023), hundreds of millions of passengers hit globally, and travellers still stitch recovery together across apps and phone calls.

The usual tools either show you that something broke, or leave you to weigh trade-offs yourself while a boarding call is happening. We wanted one place that shows the blast radius and a ranked plan you can actually approve.

## What the app does

This repo is the recovery workspace UI for demo trip **#IN-4471**: DEL (06:10) → DXB (09:40) → SFO (14:25).

- Header with trip status and route summary
- Blast-radius strip for the four affected bookings
- Plan A recommended (score 92), with Plans B and C underneath
- Live agent feed ending on human approval
- Approve & Execute (loading + toast) and a score breakdown accordion

Weights used in the demo: Impact 40%, Cost 25%, Reliability 20%, Policy 10%, Preference 5%.

## Docs

| File | What’s in it |
|------|----------------|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture + E2E sequence (PNG) |
| [docs/FLOWS.md](docs/FLOWS.md) | Short UI demo path |
| [docs/Final.pptx](docs/Final.pptx) | Round 1 presentation |

## Stack

**What we built here**

- React 19 + TypeScript
- Tailwind CSS 4
- Vite 8
- Lucide icons

**What we’re designing toward** (see architecture doc)

- FastAPI service layer
- LangGraph orchestration with human-in-the-loop
- Trip graph + decision engine + policy RAG
- Postgres / Redis / pgvector
- Idempotent booking tools

## Layout

```text
src/
  components/ReRouteWorkspace.tsx   # main screen
  types/recovery.ts                 # Trip, BookingNode, RecoveryPlan, AgentAction
docs/
  ARCHITECTURE.md
  FLOWS.md
  Final.pptx
  diagrams/
    system-architecture.png
    e2e-sequence.png
    trip-graph.png
    agent-pipeline.png
    decision-engine.png
```

## Demo scenario

| Booking | Status | Detail |
|---------|--------|--------|
| Flight 1 DEL → DXB | Trigger | +180 min delay |
| Flight 2 DXB → SFO | At risk | Missed connection |
| Hotel (SFO Grand Hyatt) | Invalidated | Past midnight cut-off |
| Transfer (airport shuttle) | Invalidated | Pickup window missed |

Plan A wins at 92 not because it’s fastest or cheapest — it keeps the hotel night, stays in policy, keeps the preferred carrier, and leaves a usable connection buffer.

## Look and feel

Navy `#002663` / `#00173D`, light platinum surfaces, clear status colours (red / amber / green). The screen is built to decide first, not to look like a control panel.

## License

Built for Codestreet 2026 evaluation. Not Amex production software.
