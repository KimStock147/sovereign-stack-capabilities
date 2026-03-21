// ─────────────────────────────────────────────────────────────
//  Sovereign Stack Capabilities — Discovery Module
//  Search, filter, and rank capabilities for participants
// ─────────────────────────────────────────────────────────────

import {
  Capability,
  CapabilityQuery,
  DiscoveryResult,
} from '../types/index.js';
import {
  listCapabilities,
  getParticipant,
} from './registry.js';
import { loadConfig } from './config.js';

// ─────────────────────────────────────────────────────────────
//  Main Discovery Function
// ─────────────────────────────────────────────────────────────

/**
 * Discover capabilities matching a query.
 * Results are ranked by a composite match score.
 *
 * Score factors:
 *  - Keyword match in name/description/tags     → up to 0.40
 *  - Exact category match                       → 0.20
 *  - Tag overlap                                → up to 0.15
 *  - Reputation score (normalized)              → up to 0.15
 *  - Latency / autonomy / cost model match      → up to 0.10
 */
export function discoverCapabilities(
  query: CapabilityQuery
): DiscoveryResult[] {
  const config = loadConfig();
  const limit = query.limit ?? config.discoveryMaxResults;

  // Start with active capabilities only
  let candidates = listCapabilities('active');

  // ── Hard Filters ────────────────────────────────────────────
  if (query.participantType) {
    candidates = candidates.filter(
      (c) => c.participantType === query.participantType
    );
  }

  if (query.category) {
    candidates = candidates.filter((c) => c.category === query.category);
  }

  if (query.latencyClass) {
    candidates = candidates.filter((c) => c.latencyClass === query.latencyClass);
  }

  if (query.autonomyLevel) {
    candidates = candidates.filter(
      (c) => c.autonomyLevel === query.autonomyLevel
    );
  }

  if (query.costModel) {
    candidates = candidates.filter((c) => c.costModel === query.costModel);
  }

  if (query.maxCost !== undefined) {
    candidates = candidates.filter(
      (c) => c.costAmount === undefined || c.costAmount <= query.maxCost!
    );
  }

  if (query.minReputationScore !== undefined) {
    candidates = candidates.filter(
      (c) => (c.reputationScore ?? 0) >= query.minReputationScore!
    );
  }

  // ── Scoring & Ranking ────────────────────────────────────────
  const maxReputation = Math.max(
    ...candidates.map((c) => c.reputationScore ?? 0),
    1
  );

  const results: DiscoveryResult[] = candidates
    .map((capability) => {
      let participant;
      try {
        participant = getParticipant(capability.participantId);
      } catch {
        return null;
      }

      const score = computeMatchScore(capability, query, maxReputation);
      return { capability, participant, matchScore: score };
    })
    .filter((r): r is DiscoveryResult => r !== null)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);

  console.log(
    `[Discovery] Query returned ${results.length} result(s)` +
    (query.keyword ? ` for "${query.keyword}"` : '')
  );

  return results;
}

// ─────────────────────────────────────────────────────────────
//  Match Score Computation
// ─────────────────────────────────────────────────────────────

function computeMatchScore(
  capability: Capability,
  query: CapabilityQuery,
  maxReputation: number
): number {
  let score = 0;

  // 1. Keyword match (40%)
  if (query.keyword) {
    const kw = query.keyword.toLowerCase();
    const searchable = [
      capability.name,
      capability.description,
      ...capability.tags,
    ]
      .join(' ')
      .toLowerCase();

    if (searchable.includes(kw)) {
      // Bonus for name match vs description match
      if (capability.name.toLowerCase().includes(kw)) {
        score += 0.40;
      } else {
        score += 0.25;
      }
    }
  } else {
    // No keyword → base score
    score += 0.20;
  }

  // 2. Category match (20%)
  if (query.category && capability.category === query.category) {
    score += 0.20;
  } else if (!query.category) {
    score += 0.10; // No preference → partial credit
  }

  // 3. Tag overlap (15%)
  if (query.tags && query.tags.length > 0) {
    const capTags = new Set(capability.tags.map((t) => t.toLowerCase()));
    const queryTags = query.tags.map((t) => t.toLowerCase());
    const overlap = queryTags.filter((t) => capTags.has(t)).length;
    score += 0.15 * (overlap / queryTags.length);
  } else {
    score += 0.075;
  }

  // 4. Reputation (15%)
  const repNormalized = (capability.reputationScore ?? 0) / maxReputation;
  score += 0.15 * repNormalized;

  // 5. Property matches (10%)
  let propertyScore = 0;
  let propertyChecks = 0;

  if (query.latencyClass) {
    propertyChecks++;
    if (capability.latencyClass === query.latencyClass) propertyScore++;
  }
  if (query.autonomyLevel) {
    propertyChecks++;
    if (capability.autonomyLevel === query.autonomyLevel) propertyScore++;
  }
  if (query.costModel) {
    propertyChecks++;
    if (capability.costModel === query.costModel) propertyScore++;
  }

  if (propertyChecks > 0) {
    score += 0.10 * (propertyScore / propertyChecks);
  } else {
    score += 0.05;
  }

  return Math.min(score, 1.0);
}

// ─────────────────────────────────────────────────────────────
//  Convenience Finders
// ─────────────────────────────────────────────────────────────

/**
 * Find all capabilities for a specific participant.
 */
export function findByParticipant(participantId: string): Capability[] {
  return listCapabilities('active').filter(
    (c) => c.participantId === participantId
  );
}

/**
 * Find AI agent capabilities that can operate autonomously.
 */
export function findAutonomousAgents(keyword?: string): DiscoveryResult[] {
  return discoverCapabilities({
    participantType: 'ai',
    autonomyLevel: 'autonomous',
    keyword,
  });
}

/**
 * Find free capabilities by category.
 */
export function findFreeByCategory(
  category: Capability['category']
): DiscoveryResult[] {
  return discoverCapabilities({
    category,
    costModel: 'free',
  });
}
