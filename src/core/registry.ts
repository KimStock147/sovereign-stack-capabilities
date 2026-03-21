// ─────────────────────────────────────────────────────────────
//  Sovereign Stack Capabilities — Registry Module
//  Publish, update, renew, and manage capability records
// ─────────────────────────────────────────────────────────────

import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import {
  Capability,
  CapabilityStatus,
  ParticipantProfile,
} from '../types/index.js';
import { loadConfig } from './config.js';

// In-memory stores (replace with DB in production)
const capabilityStore = new Map<string, Capability>();
const participantStore = new Map<string, ParticipantProfile>();

// ─────────────────────────────────────────────────────────────
//  Participant Management
// ─────────────────────────────────────────────────────────────

export function registerParticipant(
  profile: Omit<ParticipantProfile, 'capabilities' | 'joinedAt' | 'lastActiveAt'>
): ParticipantProfile {
  if (participantStore.has(profile.id)) {
    throw new Error(`Participant ${profile.id} is already registered.`);
  }

  const full: ParticipantProfile = {
    ...profile,
    capabilities: [],
    joinedAt: new Date(),
    lastActiveAt: new Date(),
  };

  participantStore.set(profile.id, full);
  console.log(`[Registry] Participant registered: ${profile.displayName} (${profile.type})`);
  return full;
}

export function getParticipant(participantId: string): ParticipantProfile {
  const p = participantStore.get(participantId);
  if (!p) throw new Error(`Participant not found: ${participantId}`);
  return p;
}

export function updateParticipantActivity(participantId: string): void {
  const p = getParticipant(participantId);
  p.lastActiveAt = new Date();
  participantStore.set(participantId, p);
}

// ─────────────────────────────────────────────────────────────
//  Capability Publishing
// ─────────────────────────────────────────────────────────────

/**
 * Publish a new capability to the registry.
 * The capability record is hashed (SHA256) for blockchain anchoring.
 */
export function publishCapability(
  draft: Omit<
    Capability,
    'id' | 'contentHash' | 'status' | 'publishedAt' | 'updatedAt' | 'expiresAt'
  >
): Capability {
  const config = loadConfig();

  // Validate participant exists
  const participant = getParticipant(draft.participantId);

  // Enforce cap
  if (participant.capabilities.length >= config.maxCapabilitiesPerParticipant) {
    throw new Error(
      `Participant ${draft.participantId} has reached the maximum capability limit ` +
      `(${config.maxCapabilitiesPerParticipant}).`
    );
  }

  // Reputation gate
  if (participant.reputationScore < config.minReputationToPublish) {
    throw new Error(
      `Insufficient reputation to publish. ` +
      `Required: ${config.minReputationToPublish}, Have: ${participant.reputationScore}`
    );
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + config.capabilityTtlDays * 24 * 60 * 60 * 1000
  );

  const capability: Capability = {
    ...draft,
    id: uuidv4(),
    status: 'active',
    contentHash: '',
    publishedAt: now,
    updatedAt: now,
    expiresAt,
  };

  // Hash the canonical record for blockchain anchoring
  capability.contentHash = hashCapability(capability);

  capabilityStore.set(capability.id, capability);

  // Register with participant
  participant.capabilities.push(capability.id);
  participant.lastActiveAt = now;
  participantStore.set(participant.id, participant);

  console.log(
    `[Registry] Capability published: "${capability.name}"\n` +
    `  ID:       ${capability.id}\n` +
    `  Owner:    ${capability.participantType} (${capability.accountId})\n` +
    `  Category: ${capability.category}\n` +
    `  Hash:     ${capability.contentHash}`
  );

  return capability;
}

// ─────────────────────────────────────────────────────────────
//  Capability Updates
// ─────────────────────────────────────────────────────────────

/**
 * Update an existing capability.
 * Re-hashes the record; caller should re-anchor on blockchain.
 */
export function updateCapability(
  capabilityId: string,
  updates: Partial<
    Omit<Capability, 'id' | 'participantId' | 'publishedAt' | 'contentHash' | 'blockchainTxId'>
  >
): Capability {
  const capability = getCapability(capabilityId);

  const updated: Capability = {
    ...capability,
    ...updates,
    updatedAt: new Date(),
  };

  // Re-hash after update
  updated.contentHash = hashCapability(updated);
  updated.blockchainTxId = undefined; // needs re-anchoring

  capabilityStore.set(capabilityId, updated);

  console.log(`[Registry] Capability updated: "${updated.name}" (${capabilityId})`);
  return updated;
}

/**
 * Renew a capability's TTL (reset expiry clock).
 */
export function renewCapability(capabilityId: string): Capability {
  const config = loadConfig();
  const capability = getCapability(capabilityId);

  const newExpiry = new Date(
    Date.now() + config.capabilityTtlDays * 24 * 60 * 60 * 1000
  );

  return updateCapability(capabilityId, {
    expiresAt: newExpiry,
    status: 'active',
  });
}

/**
 * Deactivate a capability (soft delete).
 */
export function deactivateCapability(capabilityId: string): Capability {
  return updateCapability(capabilityId, { status: 'inactive' });
}

/**
 * Attach a blockchain transaction ID after on-chain anchoring.
 */
export function setCapabilityTxId(
  capabilityId: string,
  txId: string,
  blockHeight?: number
): Capability {
  const capability = getCapability(capabilityId);
  capability.blockchainTxId = txId;
  if (blockHeight) capability.blockchainHeight = blockHeight;
  capabilityStore.set(capabilityId, capability);
  return capability;
}

// ─────────────────────────────────────────────────────────────
//  Expiry Sweep
// ─────────────────────────────────────────────────────────────

/**
 * Sweep expired capabilities and mark them as 'expired'.
 * Should be called periodically (e.g. via cron).
 */
export function sweepExpiredCapabilities(): number {
  const now = new Date();
  let count = 0;

  for (const [id, cap] of capabilityStore) {
    if (cap.status === 'active' && cap.expiresAt < now) {
      cap.status = 'expired';
      capabilityStore.set(id, cap);
      count++;
    }
  }

  if (count > 0) {
    console.log(`[Registry] Swept ${count} expired capabilities.`);
  }

  return count;
}

// ─────────────────────────────────────────────────────────────
//  Queries
// ─────────────────────────────────────────────────────────────

export function getCapability(capabilityId: string): Capability {
  const cap = capabilityStore.get(capabilityId);
  if (!cap) throw new Error(`Capability not found: ${capabilityId}`);
  return cap;
}

export function listCapabilities(status?: CapabilityStatus): Capability[] {
  const all = Array.from(capabilityStore.values());
  return status ? all.filter((c) => c.status === status) : all;
}

export function listParticipants(): ParticipantProfile[] {
  return Array.from(participantStore.values());
}

// ─────────────────────────────────────────────────────────────
//  Hashing
// ─────────────────────────────────────────────────────────────

/**
 * Produce a deterministic SHA256 hash of a capability record.
 * Used for blockchain anchoring and tamper detection.
 */
export function hashCapability(capability: Omit<Capability, 'contentHash'>): string {
  const canonical = JSON.stringify({
    id: capability.id,
    participantId: capability.participantId,
    name: capability.name,
    description: capability.description,
    category: capability.category,
    tags: [...capability.tags].sort(),
    latencyClass: capability.latencyClass,
    autonomyLevel: capability.autonomyLevel,
    costModel: capability.costModel,
    costAmount: capability.costAmount,
    endpoint: capability.endpoint,
    updatedAt: capability.updatedAt.toISOString(),
  });

  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}
