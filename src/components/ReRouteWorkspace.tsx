import { useState, type ReactElement } from 'react'
import {
  AlertTriangle,
  Building2,
  Car,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  Plane,
  ShieldCheck,
  X,
} from 'lucide-react'
import type {
  AgentAction,
  BookingNode,
  NodeStatus,
  RecoveryPlan,
  ScoreWeights,
  Trip,
} from '../types/recovery'

const SCORE_WEIGHTS: ScoreWeights = {
  impact: 40,
  cost: 25,
  reliability: 20,
  policy: 10,
  preference: 5,
}

const TRIP: Trip = {
  id: 'IN-4471',
  routeLabel: 'DEL (06:10) → DXB (09:40) → SFO (14:25)',
  status: 'disruption_detected',
  connectionTag: 'Connection At Risk',
  bookingsAffected: 3,
  legs: [
    {
      origin: 'DEL',
      destination: 'DXB',
      departTime: '06:10',
      arriveTime: '09:40',
    },
    {
      origin: 'DXB',
      destination: 'SFO',
      departTime: '11:05',
      arriveTime: '14:25',
    },
  ],
}

const NODE_FLIGHT_1: BookingNode = {
  id: 'node-f1',
  type: 'flight',
  label: 'Flight 1 (DEL → DXB)',
  detail: '+180 min Delay',
  status: 'trigger',
  statusLabel: 'Trigger',
}

const NODE_FLIGHT_2: BookingNode = {
  id: 'node-f2',
  type: 'flight',
  label: 'Flight 2 (DXB → SFO)',
  detail: 'Missed Connection',
  status: 'at_risk',
  statusLabel: 'At Risk',
}

const NODE_HOTEL: BookingNode = {
  id: 'node-hotel',
  type: 'hotel',
  label: 'Hotel (SFO Grand Hyatt)',
  detail: 'Arrival past midnight cut-off',
  status: 'invalidated',
  statusLabel: 'Invalidated',
}

const NODE_TRANSFER: BookingNode = {
  id: 'node-transfer',
  type: 'transfer',
  label: 'Transfer (SFO Airport Shuttle)',
  detail: 'Pickup window missed',
  status: 'invalidated',
  statusLabel: 'Invalidated',
}

const PLAN_A: RecoveryPlan = {
  id: 'plan-a',
  name: 'Plan A',
  label: 'Recommended',
  score: 92,
  arrivalDelta: '+2h 10m vs original arrival',
  route: '1-Stop (DEL → DXB → SFO)',
  stops: 1,
  recommended: true,
  impactBadges: [
    { id: 'b1', label: 'Hotel Night Preserved', positive: true },
    { id: 'b2', label: 'Within Corporate Policy', positive: true },
    { id: 'b3', label: 'Preferred Carrier Retained', positive: true },
    { id: 'b4', label: '58m Buffer', positive: true },
  ],
  tradeOff: 'Arrives 35m later than fastest option.',
}

const PLAN_B: RecoveryPlan = {
  id: 'plan-b',
  name: 'Plan B',
  label: 'Fastest',
  score: 86,
  arrivalDelta: '+1h 35m',
  route: '1-Stop (DEL → DXB → SFO)',
  stops: 1,
  recommended: false,
  impactBadges: [],
  note: 'Fastest recovery path',
  requiresApproval: 'Requires Fare Difference approval ($140).',
}

const PLAN_C: RecoveryPlan = {
  id: 'plan-c',
  name: 'Plan C',
  label: 'Lowest Cost',
  score: 71,
  arrivalDelta: '+5h 20m',
  route: '2 Stops (DEL → AUH → SFO)',
  stops: 2,
  recommended: false,
  impactBadges: [],
  note: 'Lowest incremental cost',
  requiresApproval: 'Requires new hotel.',
}

const ACTION_1: AgentAction = {
  id: 'a1',
  step: 1,
  agent: 'Monitoring Agent',
  message: 'Flight EK-511 status delay (+180m) ingested.',
  status: 'completed',
  timestamp: '14:02:11',
}

const ACTION_2: AgentAction = {
  id: 'a2',
  step: 2,
  agent: 'Impact Agent',
  message: 'Resolved Trip Graph blast radius: 3 downstream bookings affected.',
  status: 'completed',
  timestamp: '14:02:18',
}

const ACTION_3: AgentAction = {
  id: 'a3',
  step: 3,
  agent: 'Recovery Agent',
  message: 'Evaluated 14 candidate options across 3 GDS APIs.',
  status: 'completed',
  timestamp: '14:02:41',
}

const ACTION_4: AgentAction = {
  id: 'a4',
  step: 4,
  agent: 'Policy Gatekeeper',
  message: 'Applied hard feasibility filters & corporate fare rules (RAG pass).',
  status: 'completed',
  timestamp: '14:02:47',
}

const ACTION_5: AgentAction = {
  id: 'a5',
  step: 5,
  agent: 'Status',
  message: 'Awaiting Human-in-the-Loop Approval',
  status: 'active',
  timestamp: '14:02:48',
}

type ExecuteState = 'idle' | 'loading' | 'success'

function nodeStatusClasses(status: NodeStatus): string {
  if (status === 'trigger') {
    return 'bg-red-50 text-red-700 border-red-200'
  }
  if (status === 'at_risk') {
    return 'bg-amber-50 text-amber-800 border-amber-200'
  }
  if (status === 'invalidated') {
    return 'bg-red-50 text-red-700 border-red-200'
  }
  if (status === 'recovered') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  return 'bg-slate-50 text-slate-600 border-slate-200'
}

function nodeIcon(type: BookingNode['type']): ReactElement {
  if (type === 'hotel') {
    return <Building2 className="h-4 w-4" aria-hidden="true" />
  }
  if (type === 'transfer') {
    return <Car className="h-4 w-4" aria-hidden="true" />
  }
  return <Plane className="h-4 w-4" aria-hidden="true" />
}

interface BlastNodeCardProps {
  node: BookingNode
}

function BlastNodeCard({ node }: BlastNodeCardProps): ReactElement {
  return (
    <div
      className={`relative flex min-w-0 w-full flex-col gap-2 rounded-lg border bg-white p-3 shadow-sm lg:flex-1 ${
        node.status === 'trigger' || node.status === 'at_risk' ? 'status-border-pulse' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amex-platinum text-amex-navy">
          {nodeIcon(node.type)}
        </div>
        <span
          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${nodeStatusClasses(node.status)}`}
        >
          {node.statusLabel}
        </span>
      </div>
      <div>
        <p className="text-sm font-semibold text-amex-navy">{node.label}</p>
        <p className="mt-1 text-xs text-amex-muted">{node.detail}</p>
      </div>
    </div>
  )
}

interface ScoreAccordionProps {
  open: boolean
  weights: ScoreWeights
}

function ScoreAccordion({ open, weights }: ScoreAccordionProps): ReactElement | null {
  if (!open) {
    return null
  }

  return (
    <div className="mt-3 rounded-lg border border-amex-slate bg-amex-platinum/80 p-3">
      <p className="mb-3 text-xs font-semibold tracking-wide text-amex-navy uppercase">
        Multi-Factor Score Weights
      </p>
      <div className="space-y-2.5">
        <WeightBar label="Impact" percent={weights.impact} />
        <WeightBar label="Cost" percent={weights.cost} />
        <WeightBar label="Reliability" percent={weights.reliability} />
        <WeightBar label="Policy" percent={weights.policy} />
        <WeightBar label="Pref" percent={weights.preference} />
      </div>
    </div>
  )
}

interface WeightBarProps {
  label: string
  percent: number
}

function WeightBar({ label, percent }: WeightBarProps): ReactElement {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 text-xs text-amex-muted">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
        <div
          className="h-full rounded-full bg-amex-accent transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="w-10 text-right text-xs font-medium text-amex-navy">{percent}%</span>
    </div>
  )
}

interface AlternativePlanRowProps {
  plan: RecoveryPlan
}

function AlternativePlanRow({ plan }: AlternativePlanRowProps): ReactElement {
  return (
    <div className="rounded-lg border border-amex-slate bg-white px-4 py-3 transition hover:border-amex-accent/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-amex-navy">
            {plan.name} ({plan.label})
          </span>
          <span className="rounded-md bg-amex-platinum px-2 py-0.5 text-xs font-medium text-amex-navy">
            Score {plan.score}/100
          </span>
        </div>
        <span className="flex items-center gap-1 text-xs text-amex-muted">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {plan.arrivalDelta}
        </span>
      </div>
      <p className="mt-1.5 text-xs text-amex-muted">{plan.route}</p>
      {plan.requiresApproval ? (
        <p className="mt-2 text-xs font-medium text-amber-700">{plan.requiresApproval}</p>
      ) : null}
    </div>
  )
}

interface AgentFeedItemProps {
  action: AgentAction
  delayMs: number
}

function AgentFeedItem({ action, delayMs }: AgentFeedItemProps): ReactElement {
  const isActive = action.status === 'active'

  return (
    <li
      className="feed-enter relative flex gap-3 pb-5 last:pb-0"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="flex flex-col items-center">
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-full border ${
            isActive
              ? 'border-amex-gold bg-amex-gold/15 text-amex-navy'
              : 'border-emerald-200 bg-emerald-50 text-emerald-600'
          }`}
        >
          {isActive ? (
            <span className="pulse-dot h-2 w-2 rounded-full bg-amex-gold" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </div>
        <div className="mt-1 w-px flex-1 bg-amex-slate last:hidden" />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-amex-navy">[{action.agent}]</span>
          {isActive ? (
            <span className="pulse-dot inline-flex items-center rounded-md border border-amex-gold/50 bg-amex-gold/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amex-navy uppercase">
              Awaiting Approval
            </span>
          ) : null}
          <span className="ml-auto text-[10px] text-amex-muted">{action.timestamp}</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{action.message}</p>
      </div>
    </li>
  )
}

interface ToastProps {
  message: string
  onDismiss: () => void
}

function SuccessToast({ message, onDismiss }: ToastProps): ReactElement {
  return (
    <div
      role="status"
      className="fixed right-4 bottom-4 z-50 flex max-w-sm items-start gap-3 rounded-lg border border-emerald-200 bg-white p-4 shadow-lg"
    >
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-amex-navy">Recovery Executed</p>
        <p className="mt-0.5 text-xs text-amex-muted">{message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded p-0.5 text-amex-muted transition hover:bg-amex-platinum hover:text-amex-navy"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

export function ReRouteWorkspace(): ReactElement {
  const [scoreOpen, setScoreOpen] = useState<boolean>(false)
  const [altsOpen, setAltsOpen] = useState<boolean>(true)
  const [executeState, setExecuteState] = useState<ExecuteState>('idle')
  const [toastVisible, setToastVisible] = useState<boolean>(false)

  const isDisruption = TRIP.status === 'disruption_detected'
  const statusLabel = isDisruption ? 'Disruption Detected' : 'Monitoring Active'

  function handleApprove(): void {
    if (executeState === 'loading') {
      return
    }
    setExecuteState('loading')
    window.setTimeout(() => {
      setExecuteState('success')
      setToastVisible(true)
    }, 1600)
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-amex-slate/80 bg-amex-deep text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium tracking-[0.18em] text-amex-gold uppercase">
                ReRoute AI
              </p>
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                Autonomous Travel Recovery
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium">
                Trip #{TRIP.id}
              </span>
              <span
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium ${
                  isDisruption
                    ? 'border-red-400/40 bg-red-500/15 text-red-100'
                    : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                }`}
              >
                <span
                  className={`pulse-dot h-2 w-2 rounded-full ${
                    isDisruption ? 'bg-red-400' : 'bg-emerald-400'
                  }`}
                />
                {statusLabel}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
            <Plane className="h-4 w-4 shrink-0 text-amex-gold" aria-hidden="true" />
            <p className="text-sm font-medium tracking-wide">{TRIP.routeLabel}</p>
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-100">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {TRIP.connectionTag} · {TRIP.bookingsAffected} Bookings Affected
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section
          aria-labelledby="blast-radius-heading"
          className="glass-panel status-border-pulse rounded-xl p-4 sm:p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="blast-radius-heading"
                className="text-sm font-semibold tracking-wide text-amex-navy uppercase"
              >
                Disruption Blast Radius
              </h2>
              <p className="mt-0.5 text-xs text-amex-muted">
                Trip graph · 4 affected nodes in recovery scope
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Cascade active
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-row lg:items-stretch">
            <BlastNodeCard node={NODE_FLIGHT_1} />
            <div
              className="hidden w-6 shrink-0 items-center lg:flex"
              aria-hidden="true"
            >
              <div className="h-px w-full bg-gradient-to-r from-red-400 to-amber-400" />
            </div>
            <BlastNodeCard node={NODE_FLIGHT_2} />
            <div
              className="hidden w-6 shrink-0 items-center lg:flex"
              aria-hidden="true"
            >
              <div className="h-px w-full bg-gradient-to-r from-amber-400 to-red-400" />
            </div>
            <BlastNodeCard node={NODE_HOTEL} />
            <div
              className="hidden w-6 shrink-0 items-center lg:flex"
              aria-hidden="true"
            >
              <div className="h-px w-full bg-gradient-to-r from-red-400 to-red-300" />
            </div>
            <BlastNodeCard node={NODE_TRANSFER} />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <article className="relative overflow-hidden rounded-xl border-2 border-amex-accent/35 bg-white p-5 shadow-sm">
              <div className="absolute inset-y-0 left-0 w-1 bg-amex-accent" aria-hidden="true" />
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-amex-navy px-2.5 py-1 text-[11px] font-bold tracking-wide text-white uppercase">
                    <ShieldCheck className="h-3.5 w-3.5 text-amex-gold" aria-hidden="true" />
                    Recommended (Score: {PLAN_A.score}/100)
                  </span>
                  <h2 className="mt-2 text-lg font-semibold text-amex-navy">{PLAN_A.name}</h2>
                </div>
                <div className="text-right">
                  <p className="flex items-center justify-end gap-1.5 text-sm font-medium text-amex-navy">
                    <Clock className="h-4 w-4 text-amex-accent" aria-hidden="true" />
                    {PLAN_A.arrivalDelta}
                  </p>
                  <p className="mt-1 text-xs text-amex-muted">Route: {PLAN_A.route}</p>
                </div>
              </div>

              <div className="mb-4">
                <p className="mb-2 text-[11px] font-semibold tracking-wide text-amex-muted uppercase">
                  Impact Matrix
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hotel Night Preserved
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Within Corporate Policy
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Preferred Carrier Retained
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    58m Buffer
                  </span>
                </div>
              </div>

              {PLAN_A.tradeOff ? (
                <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <span className="font-semibold">Trade-off:</span> △ {PLAN_A.tradeOff}
                </p>
              ) : null}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={executeState === 'loading' || executeState === 'success'}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-amex-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amex-mid disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {executeState === 'loading' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Executing Recovery…
                    </>
                  ) : executeState === 'success' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Recovery Approved
                    </>
                  ) : (
                    'Approve & Execute Recovery'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setScoreOpen((prev) => !prev)}
                  aria-expanded={scoreOpen}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-amex-slate bg-white px-4 py-2.5 text-sm font-medium text-amex-navy transition hover:border-amex-accent/50 hover:bg-amex-platinum"
                >
                  Inspect Multi-Factor Score
                  <ChevronDown
                    className={`h-4 w-4 transition ${scoreOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <ScoreAccordion open={scoreOpen} weights={SCORE_WEIGHTS} />
            </article>

            <div className="rounded-xl border border-amex-slate bg-white">
              <button
                type="button"
                onClick={() => setAltsOpen((prev) => !prev)}
                aria-expanded={altsOpen}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
              >
                <h3 className="text-sm font-semibold text-amex-navy">Alternative Options</h3>
                <ChevronDown
                  className={`h-4 w-4 text-amex-muted transition ${altsOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {altsOpen ? (
                <div className="space-y-2 border-t border-amex-slate px-4 py-3">
                  <AlternativePlanRow plan={PLAN_B} />
                  <AlternativePlanRow plan={PLAN_C} />
                </div>
              ) : null}
            </div>
          </div>

          <aside className="glass-panel rounded-xl p-4 sm:p-5 lg:col-span-1">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-wide text-amex-navy uppercase">
                Agentic Orchestration Live Feed
              </h2>
              <span className="pulse-dot h-2 w-2 rounded-full bg-amex-accent" aria-hidden="true" />
            </div>
            <ol className="relative">
              <AgentFeedItem action={ACTION_1} delayMs={0} />
              <AgentFeedItem action={ACTION_2} delayMs={80} />
              <AgentFeedItem action={ACTION_3} delayMs={160} />
              <AgentFeedItem action={ACTION_4} delayMs={240} />
              <AgentFeedItem action={ACTION_5} delayMs={320} />
            </ol>
          </aside>
        </section>
      </main>

      {toastVisible ? (
        <SuccessToast
          message="Plan A booked. Downstream hotel and transfer hold windows revalidated."
          onDismiss={() => setToastVisible(false)}
        />
      ) : null}
    </div>
  )
}
