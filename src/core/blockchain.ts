// ─────────────────────────────────────────────────────────────
//  Sovereign Stack Capabilities — Blockchain Module
//  Anchors capability hashes to Signum for tamper-proof records
// ─────────────────────────────────────────────────────────────

import { Ledger, LedgerClientFactory } from '@signumjs/core';
import { generateMasterKeys } from '@signumjs/crypto';
import { Amount } from '@signumjs/util';
import { loadConfig } from './config.js';
import { getCapability, setCapabilityTxId } from './registry.js';

let _ledger: Ledger | null = null;

export async function getLedger(): Promise<Ledger> {
  if (_ledger) return _ledger;

  const config = loadConfig();
  _ledger = LedgerClientFactory.createClient({ nodeHost: config.nodeUrl });

  try {
    const info = await _ledger.network.getBlockchainStatus();
    console.log(
      `[SSC Blockchain] Connected — ${config.network} | Height: ${info.numberOfBlocks}`
    );
  } catch (err) {
    throw new Error(`[SSC Blockchain] Cannot connect to ${config.nodeUrl}: ${err}`);
  }

  return _ledger;
}

/**
 * Anchor a capability's content hash on the Signum blockchain.
 * Updates the capability record with the returned transaction ID.
 */
export async function anchorCapabilityOnChain(
  capabilityId: string,
  passphrase: string
): Promise<{ txId: string }> {
  const ledger = await getLedger();
  const keys = generateMasterKeys(passphrase);
  const capability = getCapability(capabilityId);

  const response = await ledger.message.sendMessage({
    message: JSON.stringify({
      ssc: 'v1',
      type: 'capability_hash',
      capabilityId: capability.id,
      hash: capability.contentHash,
      name: capability.name,
      category: capability.category,
      timestamp: new Date().toISOString(),
    }),
    messageIsText: true,
    feePlanck: Amount.fromSigna(0.01).getPlanck(),
    recipientId: keys.publicKey,
    senderPublicKey: keys.publicKey,
    senderPrivateKey: keys.signPrivateKey,
  });

  const txId = response.transaction;

  // Update the capability record
  setCapabilityTxId(capabilityId, txId);

  console.log(
    `[SSC Blockchain] Capability anchored\n` +
    `  Capability: "${capability.name}"\n` +
    `  TxID:       ${txId}\n` +
    `  Hash:       ${capability.contentHash}`
  );

  return { txId };
}

/**
 * Verify a capability's hash against what was anchored on-chain.
 */
export async function verifyCapabilityOnChain(
  capabilityId: string
): Promise<boolean> {
  const ledger = await getLedger();
  const capability = getCapability(capabilityId);

  if (!capability.blockchainTxId) {
    console.log(`[SSC Blockchain] Capability ${capabilityId} has not been anchored.`);
    return false;
  }

  try {
    const tx = await ledger.transaction.getTransaction(capability.blockchainTxId);

    if (!tx.attachment || !('message' in tx.attachment)) return false;

    const payload = JSON.parse(tx.attachment.message as string);
    const verified = payload.hash === capability.contentHash;

    console.log(
      `[SSC Blockchain] Verification ${verified ? '✓ PASSED' : '✗ FAILED'} — ` +
      `"${capability.name}"`
    );

    return verified;
  } catch {
    return false;
  }
}
