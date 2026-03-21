// ─────────────────────────────────────────────────────────────
//  Sovereign Stack Capabilities — Configuration Loader
// ─────────────────────────────────────────────────────────────

import * as dotenv from 'dotenv';
import { SSCConfig } from '../types/index.js';

dotenv.config();

let _config: SSCConfig | null = null;

export function loadConfig(): SSCConfig {
  if (_config) return _config;

  const network = (process.env.SIGNUM_NETWORK ?? 'testnet') as
    | 'testnet'
    | 'mainnet';

  const defaultNodeUrl =
    network === 'mainnet'
      ? 'https://europe.signum.network'
      : 'https://europe3.testnet.signum.network';

  _config = {
    network,
    nodeUrl: process.env.SIGNUM_NODE_URL ?? defaultNodeUrl,
    maxCapabilitiesPerParticipant: parseInt(
      process.env.MAX_CAPABILITIES_PER_PARTICIPANT ?? '50', 10
    ),
    minReputationToPublish: parseInt(
      process.env.MIN_REPUTATION_TO_PUBLISH ?? '0', 10
    ),
    capabilityTtlDays: parseInt(
      process.env.CAPABILITY_TTL_DAYS ?? '90', 10
    ),
    discoveryMaxResults: parseInt(
      process.env.DISCOVERY_MAX_RESULTS ?? '20', 10
    ),
  };

  console.log(
    `[SSC Config] Loaded — Network: ${_config.network} | Node: ${_config.nodeUrl}`
  );

  return _config;
}
