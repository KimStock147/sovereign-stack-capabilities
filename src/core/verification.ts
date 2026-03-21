// ─────────────────────────────────────────────────────────────
//  Sovereign Stack Capabilities — Verification Module
//  Participants can verify or dispute each other's capabilities,
//  adding a trust layer on top of self-declared registrations.
// ─────────────────────────────────────────────────────────────

import { v4 as uuidv4 } from 'uuid';
import {
  VerificationRecord,
  ParticipantType,
} from '../types/index.js';
import { getCapability, updateCapability, getParticipant } from './registry.js';

// In-memory store (replace with DB in production)
const verificationStore = new Map<string, VerificationRecord[]>();

// ─────────────────────────────────────────────────────────────
//  Submit Verification
// ─────────────────────────────────────────────────────────────

/**
 * Verify or dispute a capability.
 *
 * Rules:
 *  - A participant cannot verify their own capability.
 *  - Each verifier can only submit one verdict per capability.
 *  - Only humans can mark a capability as verified (AI can dispute).
 */
export function submitVerification(
  capabilityId: string,
  verifierId: string,
  verifierType: ParticipantType,
  verdict: 'verified' | 'disputed',
  notes?: string
): VerificationRecord {
  const capability = getCapability(capabilityId);

  // No self-verification
  if (capability.participantId === verifierId) {
    throw new Error('Participants cannot verify their own capabilities.');
  }

  // Prevent duplicate verification
  const existing = getVerificationsForCapability(capabilityId);
  if (existing.some((v) => v.verifierId === verifierId)) {
    throw new Error(
      `Verifier ${verifierId} has already submitted a verdict for capability ${capabilityId}.`
    );
  }

  // Only humans can grant 'verified' status
  if (verdict === 'verified' && verifierType !== 'human') {
    throw new Error(
      'Only human participants can grant verified status to a capability.'
    );
  }

  const record: VerificationRecord = {
    id: uuidv4(),
    capabilityId,
    verifierId,
    verifierType,
    verdict,
    notes,
    timestamp: new Date(),
  };

  const records = verificationStore.get(capabilityId) ?? [];
  records.push(record);
  verificationStore.set(capabilityId, records);

  // Update the capability's verifiedBy list
  if (verdict === 'verified') {
    const verifiedBy = capability.verifiedBy ?? [];
    if (!verifiedBy.includes(verifierId)) {
      verifiedBy.push(verifierId);
      updateCapability(capabilityId, { verifiedBy });
    }
  }

  console.log(
    `[Verification] ${verifierType.toUpperCase()} ${verifierId} ` +
    `marked capability "${capability.name}" as ${verdict.toUpperCase()}`
  );

  return record;
}

// ─────────────────────────────────────────────────────────────
//  Trust Score
// ─────────────────────────────────────────────────────────────

/**
 * Compute a trust score for a capability based on verifications.
 *
 * Score = (verified count) / (verified + disputed count)
 * Returns 0 if no verifications exist.
 */
export function computeTrustScore(capabilityId: string): {
  score: number;
  verifiedCount: number;
  disputedCount: number;
  total: number;
} {
  const records = getVerificationsForCapability(capabilityId);
  const verifiedCount = records.filter((r) => r.verdict === 'verified').length;
  const disputedCount = records.filter((r) => r.verdict === 'disputed').length;
  const total = verifiedCount + disputedCount;

  return {
    score: total === 0 ? 0 : verifiedCount / total,
    verifiedCount,
    disputedCount,
    total,
  };
}

// ─────────────────────────────────────────────────────────────
//  Queries
// ─────────────────────────────────────────────────────────────

export function getVerificationsForCapability(
  capabilityId: string
): VerificationRecord[] {
  return verificationStore.get(capabilityId) ?? [];
}

export function getVerificationsByVerifier(
  verifierId: string
): VerificationRecord[] {
  return Array.from(verificationStore.values())
    .flat()
    .filter((r) => r.verifierId === verifierId);
}
