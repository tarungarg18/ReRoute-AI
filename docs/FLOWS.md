# Flows

How a disruption moves through ReRoute AI, and how the screen is laid out. See also [ARCHITECTURE.md](ARCHITECTURE.md) and [Final.pptx](Final.pptx).

## When one delay spreads

```mermaid
flowchart LR
  D[Flight delay] --> M[Missed connection]
  M --> H[Hotel at risk]
  H --> T[Transfer invalid]
  T --> P[Rest of trip under stress]
```

Today the traveller usually owns that chain — multiple apps, multiple calls, not much time.

## Monitor → Understand → Decide → Recover

```mermaid
flowchart TB
  subgraph MONITOR
    M1[Status feeds]
    M2[Weather / airport]
    M3[Min connection times]
  end

  subgraph UNDERSTAND
    U1[Build trip graph]
    U2[Mark at-risk nodes]
  end

  subgraph DECIDE
    D1[Search options]
    D2[Hard filters]
    D3[Policy + preferences]
    D4[Score]
  end

  subgraph RECOVER
    R1[Auto-run low risk]
    R2[One-tap approve if needed]
    R3[Book via tools]
  end

  MONITOR --> UNDERSTAND --> DECIDE --> RECOVER
```

## First few minutes after a disruption

```mermaid
sequenceDiagram
  participant Feed as Flight feed
  participant Sys as ReRoute AI
  participant Trav as Traveller

  Feed->>Sys: Delay ingested
  Sys->>Sys: Resolve blast radius on trip graph
  Sys->>Sys: Search flights, hotel, transfer options
  Sys->>Sys: Score feasible plans
  Sys->>Trav: Show recommended plan (approval if needed)
  Trav->>Sys: Approve
  Sys->>Sys: Execute bookings
  Sys->>Trav: Updated itinerary + audit trail
```

Three things we care about here:

1. Only one decision point for the traveller when cost/impact is high  
2. If a booking call fails, roll back and escalate — don’t fail quietly  
3. Keep a trail of what ran, what scored, and which policy bits were used  

## Scoring path

```mermaid
flowchart TD
  start([Disruption + graph]) --> s1[Impact]
  s1 --> s2[Candidates]
  s2 --> s3[Feasibility]
  s3 --> s4[Policy / fare]
  s4 --> s5[Preferences]
  s5 --> s6[Ranked plans]
```

## Screen layout

```mermaid
flowchart TB
  subgraph Top
    H[Brand · trip · status · route]
    B[Blast radius nodes]
  end

  subgraph Main
    direction LR
    L[Plan A + alternatives]
    R[Agent live feed]
  end

  Top --> Main
```

The point of the UI is simple: lead with the recommendation, show what broke, say the downside out loud, and keep the agent trail visible so the automation isn’t a black box.

## Walking through the demo

1. Open the app — trip #IN-4471, disruption on the route strip.  
2. Read the blast radius left to right.  
3. Open Plan A, check the badges and the “35m later than fastest” note.  
4. Expand the score weights.  
5. Skim Plan B (fare delta) and Plan C (extra stop / new hotel).  
6. Follow the feed to “awaiting approval”, then hit Approve & Execute.
