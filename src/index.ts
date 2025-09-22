import { createServer } from "@/api/server";
import { config, isKafkaConfigured } from "@/config";
import { startKafkaConsumer } from "@/ingestion/kafka.consumer";
import { startMockSource } from "@/ingestion/mock.source";
import { PipelineOrchestrator } from "@/pipeline/orchestrator";
import {
  FeatureEngine,
  builtinSerializableFeatureDefs,
} from "@/features/engine";
import {
  activateFeatureSet,
  createFeatureSet,
  getActiveFeatureSet,
} from "@/features/feature.store";

const orchestrator = new PipelineOrchestrator();

async function ensureFeatureSet(): Promise<void> {
  let active = getActiveFeatureSet();
  if (!active) {
    const set = createFeatureSet(
      "builtin-initial",
      builtinSerializableFeatureDefs,
      true
    );
    activateFeatureSet(set.versionId);
    active = set;
  }
  const engine = new FeatureEngine({ featureSetVersion: active.versionId });
  orchestrator.setFeatureEngine(engine, active);
}

async function startIngestion(): Promise<() => Promise<void>> {
  if (!config.mockMode && isKafkaConfigured()) {
    return startKafkaConsumer(
      {
        clientId: "clinical-etl",
        brokers: config.kafkaBrokers,
        groupId: config.kafkaGroupId,
        topics: ["clinical.events"],
      },
      (e) => orchestrator.handleEvent(e)
    );
  }
  // Mock source for easy local run
  return startMockSource(
    { filePath: "./data/sample_events.json", intervalMs: 300 },
    (e) => orchestrator.handleEvent(e)
  );
}

async function main(): Promise<void> {
  await ensureFeatureSet();
  createServer();
  await startIngestion();
}

// eslint-disable-next-line no-console
main().catch((err) => console.error(err));
