# Architecture

How ReRoute AI is put together. The UI in this repo covers the experience layer; the rest is the target design from our Round 1 deck ([Final.pptx](Final.pptx)).

## System layers

```mermaid
flowchart TB
  subgraph EXP["Experience"]
    UI["Recovery workspace<br/>REST + WebSocket"]
  end

  subgraph SVC["Service"]
    API["FastAPI<br/>auth · events · idempotency · audit"]
  end

  subgraph ORCH["Orchestration"]
    LG["LangGraph<br/>typed state · retries · HITL"]
  end

  subgraph INTEL["Intelligence"]
    TG["Trip dependency graph"]
    DE["Recovery decision engine"]
    RAG["Policy & benefits RAG"]
  end

  subgraph TOOLS["Tools"]
    FS["Flight search / rebook"]
    HT["Hotel modify"]
    TR["Transfer"]
    NT["Notify"]
  end

  subgraph EXT["Providers"]
    P["Status · offers · hotel · maps · messaging"]
  end

  subgraph DATA["Data"]
    PG[(Postgres)]
    RD[(Redis)]
    PV[(pgvector)]
  end

  UI --> API --> LG
  LG --> TG & DE & RAG
  LG --> FS & HT & TR & NT
  FS & HT & TR --> EXT
  API --> PG & RD & PV
```

Hard rules we want in production:

- Every booking call carries an idempotency key
- Anything above a cost/impact threshold needs traveller approval
- Agent steps and scores get written to an audit log
- Policy answers should cite a source chunk
- Provider APIs get circuit breakers and cached fallbacks

The prototype today is the decision-first React screen (`src/components/ReRouteWorkspace.tsx`) with typed models in `src/types/recovery.ts`. Backend wiring is not live yet.

## Trip graph

Bookings depend on each other. If the first leg slips by three hours, the connection, hotel, and transfer all need a second look.

```mermaid
flowchart LR
  F1["Flight 1<br/>DEL → DXB<br/>+180 min"]
  F2["Flight 2<br/>DXB → SFO<br/>At risk"]
  H["Hotel<br/>Past cut-off"]
  T["Transfer<br/>Pickup missed"]

  F1 -->|MCT broken| F2
  F2 --> H
  F2 --> T
```

We check four things on the graph:

| Lens | Question |
|------|----------|
| Time | Is the connection still legal after the new arrival? |
| Booking | What needs change, extend, cancel, or reissue? |
| Place | Does an alternate route change airport or city? |
| Policy | Does the option pass fare rules and corporate/card rules? |

That impact pass is deterministic. The model doesn’t invent which nodes broke.

## Decision engine

```mermaid
flowchart TD
  A[Impact analysis] --> B[Candidate generation]
  B --> C[Feasibility filter]
  C --> D[Policy & fare check]
  D --> E[Preference match]
  E --> F[Score & recommend]
```

Demo weights: Impact 40%, Cost 25%, Reliability 20%, Policy 10%, Preference 5%.

| Plan | Score | Arrival | Route | Catch |
|------|-------|---------|-------|-------|
| A Recommended | 92 | +2h 10m | 1 stop DEL→DXB→SFO | Hotel kept, in policy, preferred carrier |
| B Fastest | 86 | +1h 35m | 1 stop | Needs fare-difference approval |
| C Lowest cost | 71 | +5h 20m | 2 stops via AUH | New hotel required |

Plan A is the balanced pick — not the quickest, not the cheapest, but the one that doesn’t quietly trash the rest of the trip.

## Agents

Narrow roles, rules in the middle, tools at the edge. The LLM can reason and explain; it doesn’t call payment or booking APIs itself.

```mermaid
flowchart LR
  M[Monitoring] --> I[Impact]
  I --> R[Recovery]
  R --> P[Policy]
  P --> G{Inside auto threshold?}
  G -->|Yes| A[Auto-execute]
  G -->|No| H[Ask traveller]
  A --> X[Execution]
  H --> X
  X --> C[Notify]
```

Tools we expect: flight search/rebook, hotel modify, transfer book, notify, audit write. All of those should be idempotent.

## Types in this repo

```text
Trip            id, legs, status, connection tag, bookings affected
BookingNode     flight | hotel | transfer + status
RecoveryPlan    score, arrival delta, route, badges, trade-off
AgentAction     agent name, step, message, status
```
