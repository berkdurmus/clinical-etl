## Clinical ETL (Real-Time Feature Engineering)

A TypeScript streaming ETL pipeline for clinical data that:

- Builds patient timelines in real-time
- Performs automated ML feature engineering with versioned feature sets and rollback
- Supports A/B testing for feature effectiveness
- Emits clinical alerts and computes risk scores
- Tracks performance and feature impact metrics in SQLite

### Architecture

```
Ingestion (Kafka | Mock) → Orchestrator →
  - Timeline Service
  - Drug Interaction Service
  - Risk Stratification
  - Alerts Service
  - Feature Engine (versioned) → Feature Store (SQLite)
Metrics (SQLite) ← API (Express)
```

Key directories:

```
src/
  api/                 Express routes and server
  analytics/           Metrics recording and queries (SQLite)
  clinical/            Timeline, drug interactions, risk, alerts
  features/            Feature engine, store, A/B testing
  ingestion/           Kafka consumer and mock source
  pipeline/            Orchestrator that wires everything
  storage/             SQLite client and schema
  types/               Domain types
data/
  sample_events.json   Mock streaming data
```

Path alias: imports use `@/` (configured in `tsconfig.json`).

---

## Getting Started

Prerequisites:
- Node.js 18+
- Optional: Kafka broker if running in Kafka mode

Install dependencies:

```bash
npm install
```

Run in mock mode (default, replays `data/sample_events.json`):

```bash
npm run dev
```

Build and run (production):

```bash
npm run build
npm start
```

The API listens on port 4000 by default.

---

## Configuration

Environment variables:

- `PORT` (default: `4000`)
- `MOCK_MODE` (default: `true`) – set to `false` to use Kafka
- `KAFKA_BROKERS` – comma-separated list, e.g. `localhost:9092`
- `KAFKA_GROUP_ID` (default: `clinical-etl-consumer`)
- `SQLITE_PATH` (default: `./data/metrics.sqlite`)

Note: ensure the `data/` directory exists when overriding `SQLITE_PATH` to a path under it.

Kafka mode example:

```bash
export MOCK_MODE=false
export KAFKA_BROKERS=localhost:9092
npm run dev
```

---

## REST API

Health:

```bash
curl http://localhost:4000/health
```

Metrics (optional `key` filter):

```bash
curl "http://localhost:4000/metrics?key=risk_score" | jq
```

Feature sets:

```bash
# List sets and the active set
curl http://localhost:4000/features/sets | jq

# Bootstrap the built-in feature set and activate it
curl -X POST http://localhost:4000/features/sets/bootstrap | jq

# Activate an existing version by id
curl -X POST http://localhost:4000/features/sets/<versionId>/activate | jq
```

---

## Data Flow (Mock Mode)

1. `data/sample_events.json` is streamed at a fixed interval.
2. The orchestrator updates the timeline, evaluates drug interactions, computes risk, and generates alerts.
3. The feature engine computes features for the active feature set and writes to `feature_records`.
4. Metrics such as `risk_score`, `features_computed`, and `event_processing_latency_ms` are recorded.

---

## Feature Engineering & Versioning

- Feature sets are stored in SQLite with version metadata.
- A feature definition is serialized with a `computeSource` function body string and evaluated at runtime.
- You can create a new set (akin to a commit), activate it, or roll back to a previous version.

WARNING: evaluating dynamic code is powerful but dangerous. Do not load untrusted definitions.

### A/B Testing

- `src/features/ab.testing.ts` assigns patients deterministically to bucket "A" or "B" and ties them to the corresponding feature set version.
- Extend the orchestrator to compute features for both versions if you want side-by-side comparisons.

---

## Analytics & Storage

- SQLite is used via `better-sqlite3` for metrics and feature storage.
- Metrics table captures timestamp, metric key, numeric value, and labels (JSON stringified).
- Query metrics via `/metrics` and filter by `key`.

---

## Troubleshooting

- If the server starts but you see no metrics, wait a few seconds for mock events to flow.
- Ensure `data/` exists and is writable if using the default `SQLITE_PATH`.
- Kafka mode requires reachable brokers and topic `clinical.events` (configurable in code).
- If path alias resolution fails in production, ensure `npm run build` is used before `npm start` (runtime uses `tsconfig-paths`).

---

## Roadmap Ideas

- Pluggable rules engine for alerts and risk scoring
- Windowed state backed by a cache (e.g., Redis) for large scale
- More robust schema, migrations, and observability dashboards
- Feature importance reporting and model feedback loop integration

