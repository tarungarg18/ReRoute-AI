# Architecture

Target design behind the recovery workspace. Deck: [Final.pptx](Final.pptx).

Diagrams below are **fresh PNGs** (not slide screenshots) so they stay sharp on GitHub.

## System architecture

![System architecture](diagrams/system-architecture.png)

Workspace (this repo) → FastAPI → LangGraph, with Postgres / Redis / pgvector on the side. Tools hit providers; intelligence is trip graph + decision engine + policy RAG.

## End-to-end sequence

![E2E sequence](diagrams/e2e-sequence.png)

Delay in → blast radius → search → score → show plan → **Approve** → execute → itinerary + audit. That Approve step is the HITL gate.

## Trip graph (blast radius)

![Trip graph](diagrams/trip-graph.png)

Demo trip `#IN-4471`: one +180m delay on DEL→DXB puts the connection at risk and invalidates hotel + transfer. Impact is rule-based on the graph.

## Agent pipeline

![Agent pipeline](diagrams/agent-pipeline.png)

Monitoring → Impact → Recovery → Policy → safety gate (auto or HITL) → Execute. The model explains; tools book.

## Decision engine

![Decision engine](diagrams/decision-engine.png)

Weights: Impact 40% · Cost 25% · Reliability 20% · Policy 10% · Pref 5%. Demo ranks: Plan A 92, Plan B 86, Plan C 71.
