export type NodeStatus = 'trigger' | 'at_risk' | 'invalidated' | 'recovered' | 'ok'

export type TripStatus = 'monitoring' | 'disruption_detected' | 'recovery_in_progress' | 'resolved'

export type BookingNodeType = 'flight' | 'hotel' | 'transfer'

export type AgentName =
  | 'Monitoring Agent'
  | 'Impact Agent'
  | 'Recovery Agent'
  | 'Policy Gatekeeper'
  | 'Status'

export type AgentActionStatus = 'completed' | 'active' | 'pending'

export interface TripLeg {
  origin: string
  destination: string
  departTime: string
  arriveTime: string
}

export interface Trip {
  id: string
  routeLabel: string
  legs: TripLeg[]
  status: TripStatus
  connectionTag: string
  bookingsAffected: number
}

export interface BookingNode {
  id: string
  type: BookingNodeType
  label: string
  detail: string
  status: NodeStatus
  statusLabel: string
}

export interface ImpactBadge {
  id: string
  label: string
  positive: boolean
}

export interface ScoreWeights {
  impact: number
  cost: number
  reliability: number
  policy: number
  preference: number
}

export interface RecoveryPlan {
  id: string
  name: string
  label: string
  score: number
  arrivalDelta: string
  route: string
  stops: number
  recommended: boolean
  impactBadges: ImpactBadge[]
  tradeOff?: string
  note?: string
  requiresApproval?: string
}

export interface AgentAction {
  id: string
  step: number
  agent: AgentName
  message: string
  status: AgentActionStatus
  timestamp: string
}
