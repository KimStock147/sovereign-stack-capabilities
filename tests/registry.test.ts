// ─────────────────────────────────────────────────────────────
//  SSC — Registry & Discovery Tests
// ─────────────────────────────────────────────────────────────

import { hashCapability } from '../src/core/registry';
import { computeTrustScore } from '../src/core/verification';

describe('Registry — hashCapability', () => {
  const mockCapability = {
    id: 'test-cap-001',
    participantId: 'participant-001',
    participantType: 'human' as const,
    accountId: 'SIGNA-TEST-0001',
    name: 'Test Capability',
    description: 'A test capability for unit testing.',
    category: 'development' as const,
    tags: ['test', 'unit'],
    latencyClass: 'async' as const,
    autonomyLevel: 'supervised' as const,
    costModel: 'free' as const,
    status: 'active' as const,
    publishedAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    expiresAt: new Date('2026-04-01'),
  };

  it('should produce a 64-char SHA256 hash', () => {
    const hash = hashCapability(mockCapability);
    expect(hash).toHaveLength(64);
  });

  it('should produce consistent hashes for identical input', () => {
    expect(hashCapability(mockCapability)).toBe(hashCapability(mockCapability));
  });

  it('should produce different hashes when name changes', () => {
    const modified = { ...mockCapability, name: 'Different Name' };
    expect(hashCapability(mockCapability)).not.toBe(hashCapability(modified));
  });

  it('should produce the same hash regardless of tag order', () => {
    const tagsAB = { ...mockCapability, tags: ['alpha', 'beta'] };
    const tagsBA = { ...mockCapability, tags: ['beta', 'alpha'] };
    expect(hashCapability(tagsAB)).toBe(hashCapability(tagsBA));
  });
});

describe('Verification — computeTrustScore', () => {
  it('returns 0 when no verifications exist', () => {
    // Trust score for unknown capability defaults to 0
    const { score } = computeTrustScore('nonexistent-cap');
    expect(score).toBe(0);
  });
});
