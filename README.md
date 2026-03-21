# Sovereign Stack Capabilities (SSC)

> *The capability registry and discovery engine for the Sovereign Stack — a directory of what every participant and node in the network can do.*

Part of the [Sovereign Stack](https://github.com/[your-org]/sovereign-stack-blueprint) — a censorship-resistant community communications network built on the Signum blockchain.

---

## Where SSC sits

```
┌────────────────────────────────────────────┐
│          GOVERNANCE LAYER                  │
│  SSP · SSC (this repo) · SSG · SSI         │
├────────────────────────────────────────────┤
│          SIGNUM BLOCKCHAIN                 │
├────────────────────────────────────────────┤
│          PHYSICAL LAYER (Phase 4)          │
│  Starlink · HF JS8Call · LoRa Meshtastic   │
└────────────────────────────────────────────┘
```

SSC sits in the governance layer, but its reach extends to the physical layer: radio nodes, mesh relays, and HF operators are first-class capability entries alongside software services and AI agents.

---

## Core Responsibilities

- Publish and manage structured capability records
- Hash and anchor capabilities on the Signum blockchain
- Manage peer verification (human-only for `verified` status)
- Provide a scored discovery engine across all capability types
- Route all reputation events to SSG with `source: 'SSC'`

---

## Capability Categories

| Category | Examples |
|---|---|
| `development` | Code review, testing, deployment |
| `data_analysis` | Data pipelines, ML inference |
| `validation` | Content validation, fact-checking |
| `governance` | Proposal review, arbitration |
| `infrastructure` | Mesh relay, HF operator, Starlink node |
| `ai_reasoning` | AI advisory, summarisation |
| `research` | Literature review, sourcing |
| `other` | Anything that doesn't fit above |

**Note:** `infrastructure` covers physical layer capabilities — LoRa mesh relay nodes, HF radio operators, and Starlink gateway nodes are registered here. This is how the governance layer discovers what physical infrastructure is available on the network.

---

## Verification Rules

| Verdict | Who can submit | Effect |
|---|---|---|
| `verified` | Humans only | +5 reputation to capability owner (via SSG) |
| `disputed` | Human or AI | −3 reputation to capability owner (via SSG) |

Only humans can grant `verified` status. AI participants can submit disputes.

---

## Discovery Scoring

Results are ranked by a composite score:
- Keyword match: 40%
- Category match: 20%
- Tag overlap: 15%
- Reputation score: 15%
- Property match (latency, autonomy, cost): 10%

---

## Quick Start

```bash
git clone https://github.com/[your-org]/sovereign-stack-capabilities
cd sovereign-stack-capabilities
npm install
cp .env.example .env
npm start
npm test
```

Or via the SDK:

```bash
npm install @signum/sovereign-stack
# stack.publishCapability(...) and stack.discoverCapabilities(...)
```

---

## Configuration

| Parameter | Default | Description |
|---|---|---|
| `MAX_CAPABILITIES_PER_PARTICIPANT` | 50 | Per-participant limit |
| `CAPABILITY_TTL_DAYS` | 90 | Auto-expiry |
| `DISCOVERY_MAX_RESULTS` | 20 | Max results per query |

---

## License

MIT
