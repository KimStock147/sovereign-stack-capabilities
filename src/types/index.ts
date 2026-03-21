// ─────────────────────────────────────────────────────────────
//  Sovereign Stack Capabilities — Shared Types
// ─────────────────────────────────────────────────────────────

export type ParticipantType = 'human' | 'ai' | 'machine';

export type LatencyClass =
  | 'realtime'      // < 100ms
  | 'interactive'   // 100ms – 1s
  | 'batch'         // 1s – 60s
  | 'async';        // > 60s / background

export type AutonomyLevel =
  | 'supervised'    // Requires human approval for every action
  | 'semi'          // Acts independently, notifies humans of major steps
  | 'autonomous';   // Fully autonomous within defined scope

export type CostModel =
  | 'free'
  | 'per_request'
  | 'subscription'
  | 'token_burn'    // Burns SST per use
  | 'negotiated';

export type CapabilityStatus = 'active' | 'inactive' | 'expired' | 'suspended';

/** Physical layer nodes (LoRa relay, HF operator, Starlink gateway) register under 'infrastructure'. */
export type CapabilityCategory =
  | 'development'
  | 'data_analysis'
  | 'content_creation'
  | 'validation'
  | 'governance'
  | 'infrastructure'
  | 'ai_reasoning'
  | 'translation'
  | 'research'
  | 'financial'
  | 'other';

// ─────────────────────────────────────────────────────────────
//  Core Capability Record
// ─────────────────────────────────────────────────────────────

export interface Capability {
  id: string;

  // Owner
  participantId: string;
  participantType: ParticipantType;
  accountId: string;            // Signum account ID

  // Description
  name: string;                 // e.g. "TypeScript Smart Contract Auditing"
  description: string;
  category: CapabilityCategory;
  tags: string[];               // Free-form searchable tags

  // Technical properties
  endpoint?: string;            // Optional URL/address for direct invocation
  latencyClass: LatencyClass;
  autonomyLevel: AutonomyLevel; // Relevant for AI/machine agents

  // Economics
  costModel: CostModel;
  costAmount?: number;          // In SST tokens (if applicable)
  costCurrency?: string;        // 'SST' | 'SIGNA' | 'USD' etc.

  // Trust & status
  status: CapabilityStatus;
  reputationScore?: number;     // Snapshot from SSG at publish time
  verifiedBy?: string[];        // Account IDs that have validated this capability

  // Blockchain anchor
  contentHash: string;          // SHA256 of capability record
  blockchainTxId?: string;      // Signum tx where hash was anchored
  blockchainHeight?: number;

  // Lifecycle
  publishedAt: Date;
  updatedAt: Date;
  expiresAt: Date;
}

// ─────────────────────────────────────────────────────────────
//  Participant Profile
// ─────────────────────────────────────────────────────────────

export interface ParticipantProfile {
  id: string;
  type: ParticipantType;
  accountId: string;
  displayName: string;
  bio?: string;
  capabilities: string[];       // Capability IDs
  reputationScore: number;
  joinedAt: Date;
  lastActiveAt: Date;
}

// ─────────────────────────────────────────────────────────────
//  Discovery / Search
// ─────────────────────────────────────────────────────────────

export interface CapabilityQuery {
  keyword?: string;
  category?: CapabilityCategory;
  tags?: string[];
  participantType?: ParticipantType;
  latencyClass?: LatencyClass;
  autonomyLevel?: AutonomyLevel;
  costModel?: CostModel;
  maxCost?: number;
  minReputationScore?: number;
  status?: CapabilityStatus;
  limit?: number;
}

export interface DiscoveryResult {
  capability: Capability;
  participant: ParticipantProfile;
  matchScore: number;           // 0–1 relevance score
}

// ─────────────────────────────────────────────────────────────
//  Verification
// ─────────────────────────────────────────────────────────────

export interface VerificationRecord {
  id: string;
  capabilityId: string;
  verifierId: string;
  verifierType: ParticipantType;
  verdict: 'verified' | 'disputed';
  notes?: string;
  timestamp: Date;
}

// ─────────────────────────────────────────────────────────────
//  Config
// ─────────────────────────────────────────────────────────────

export interface SSCConfig {
  network: 'testnet' | 'mainnet';
  nodeUrl: string;
  maxCapabilitiesPerParticipant: number;
  minReputationToPublish: number;
  capabilityTtlDays: number;
  discoveryMaxResults: number;
}
