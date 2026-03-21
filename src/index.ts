// ─────────────────────────────────────────────────────────────
//  Sovereign Stack Capabilities (SSC) — Main Entry Point
//  Full demo: register participants, publish capabilities,
//  discover, verify, and anchor on Signum.
// ─────────────────────────────────────────────────────────────

import { loadConfig } from './core/config.js';
import {
  registerParticipant,
  publishCapability,
  renewCapability,
  listCapabilities,
  listParticipants,
} from './core/registry.js';
import {
  discoverCapabilities,
  findAutonomousAgents,
} from './core/discovery.js';
import {
  submitVerification,
  computeTrustScore,
} from './core/verification.js';

// ─────────────────────────────────────────────────────────────
//  Re-export public API
// ─────────────────────────────────────────────────────────────

export * from './types/index.js';
export * from './core/config.js';
export * from './core/registry.js';
export * from './core/discovery.js';
export * from './core/verification.js';
export * from './core/blockchain.js';

// ─────────────────────────────────────────────────────────────
//  Demo
// ─────────────────────────────────────────────────────────────

async function runDemo() {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║  Sovereign Stack Capabilities — Demo Flow    ║');
  console.log('╚══════════════════════════════════════════════╝\n');

  const config = loadConfig();
  console.log(`Network: ${config.network} | TTL: ${config.capabilityTtlDays} days\n`);

  // ── 1. Register Participants ───────────────────────────────
  console.log('── Step 1: Register Participants ────────────────');

  const alice = registerParticipant({
    id: 'participant-alice-001',
    type: 'human',
    accountId: 'SIGNA-ALICE-XXXX-0001',
    displayName: 'Alice (Human Developer)',
    bio: 'Full-stack developer specializing in blockchain and TypeScript.',
    reputationScore: 250,
  });

  const aiAgent = registerParticipant({
    id: 'participant-ai-agent-001',
    type: 'ai',
    accountId: 'SIGNA-AI-AGENT-0001',
    displayName: 'Sovereign AI Agent v1',
    bio: 'Autonomous AI agent for code analysis, validation, and data processing.',
    reputationScore: 140,
  });

  const bob = registerParticipant({
    id: 'participant-bob-002',
    type: 'human',
    accountId: 'SIGNA-BOB-XXXX-0002',
    displayName: 'Bob (Smart Contract Auditor)',
    reputationScore: 310,
  });

  console.log(`Registered ${listParticipants().length} participants.\n`);

  // ── 2. Publish Capabilities ────────────────────────────────
  console.log('── Step 2: Publish Capabilities ─────────────────');

  const cap1 = publishCapability({
    participantId: alice.id,
    participantType: 'human',
    accountId: alice.accountId,
    name: 'TypeScript Smart Contract Development',
    description: 'Design and implement Signum smart contracts in TypeScript using @signumjs.',
    category: 'development',
    tags: ['typescript', 'smart-contracts', 'signum', 'blockchain'],
    latencyClass: 'async',
    autonomyLevel: 'supervised',
    costModel: 'negotiated',
    reputationScore: alice.reputationScore,
  });

  const cap2 = publishCapability({
    participantId: aiAgent.id,
    participantType: 'ai',
    accountId: aiAgent.accountId,
    name: 'Automated Code Analysis & Validation',
    description:
      'AI-powered static analysis, security scanning, and validation of TypeScript and Solidity code.',
    category: 'validation',
    tags: ['code-analysis', 'security', 'ai', 'typescript', 'validation'],
    endpoint: 'https://api.sovereign-ai.example/v1/analyze',
    latencyClass: 'interactive',
    autonomyLevel: 'autonomous',
    costModel: 'token_burn',
    costAmount: 5,
    costCurrency: 'SST',
    reputationScore: aiAgent.reputationScore,
  });

  const cap3 = publishCapability({
    participantId: bob.id,
    participantType: 'human',
    accountId: bob.accountId,
    name: 'Smart Contract Security Audit',
    description:
      'Manual security audit of smart contracts with detailed vulnerability reports.',
    category: 'validation',
    tags: ['security', 'audit', 'smart-contracts', 'validation'],
    latencyClass: 'batch',
    autonomyLevel: 'supervised',
    costModel: 'per_request',
    costAmount: 100,
    costCurrency: 'SIGNA',
    reputationScore: bob.reputationScore,
  });

  console.log(`\nPublished ${listCapabilities('active').length} active capabilities.\n`);

  // ── 3. Peer Verification ───────────────────────────────────
  console.log('── Step 3: Peer Verification ────────────────────');

  submitVerification(cap1.id, bob.id, 'human', 'verified',
    'Alice delivered excellent smart contract work on our last project.');
  submitVerification(cap2.id, alice.id, 'human', 'verified',
    'AI analysis caught 3 edge cases I missed — impressive accuracy.');
  submitVerification(cap3.id, alice.id, 'human', 'verified',
    'Bob\'s audit report was thorough and well-documented.');

  const cap1Trust = computeTrustScore(cap1.id);
  const cap2Trust = computeTrustScore(cap2.id);
  console.log(
    `\nTrust scores:\n` +
    `  "${cap1.name}": ${(cap1Trust.score * 100).toFixed(0)}% (${cap1Trust.verifiedCount} verified)\n` +
    `  "${cap2.name}": ${(cap2Trust.score * 100).toFixed(0)}% (${cap2Trust.verifiedCount} verified)`
  );

  // ── 4. Discovery ───────────────────────────────────────────
  console.log('\n── Step 4: Capability Discovery ─────────────────');

  // Keyword search
  const codeResults = discoverCapabilities({ keyword: 'validation', limit: 5 });
  console.log(`\nSearch "validation" → ${codeResults.length} result(s):`);
  codeResults.forEach((r, i) => {
    console.log(
      `  ${i + 1}. "${r.capability.name}" ` +
      `[${r.capability.participantType}] score=${r.matchScore.toFixed(2)}`
    );
  });

  // Find autonomous AI agents
  const agents = findAutonomousAgents();
  console.log(`\nAutonomous AI agents → ${agents.length} found:`);
  agents.forEach((r) => {
    console.log(
      `  • "${r.capability.name}" | ` +
      `cost: ${r.capability.costAmount ?? 0} ${r.capability.costCurrency ?? 'free'} | ` +
      `latency: ${r.capability.latencyClass}`
    );
  });

  // Filter: free capabilities
  const freeValidation = discoverCapabilities({
    category: 'development',
    costModel: 'negotiated',
  });
  console.log(`\nNegotiated-rate development capabilities → ${freeValidation.length} found`);

  // ── 5. Renew a Capability ──────────────────────────────────
  console.log('\n── Step 5: Renew Capability TTL ─────────────────');
  const renewed = renewCapability(cap2.id);
  console.log(
    `Renewed "${renewed.name}" — new expiry: ${renewed.expiresAt.toISOString()}`
  );

  // ── 6. Summary ─────────────────────────────────────────────
  console.log('\n── Final Summary ────────────────────────────────');
  const allCaps = listCapabilities('active');
  console.log(`Active capabilities: ${allCaps.length}`);
  console.log(`Participants:        ${listParticipants().length}`);
  console.log(`  Human:             ${listParticipants().filter(p => p.type === 'human').length}`);
  console.log(`  AI:                ${listParticipants().filter(p => p.type === 'ai').length}`);

  console.log('\n✅ SSC Demo complete.\n');
}

runDemo().catch(console.error);
