import { getDb } from "@/storage/sqlite.client";
import { FeatureDefinition, FeatureSetVersion } from "@/types/clinical.types";
import { randomUUID } from "node:crypto";

export type SerializableFeatureDefinition = Omit<
  FeatureDefinition,
  "compute"
> & {
  computeSource: string; // function as string, evaluated at runtime
};

export const createFeatureSet = (
  name: string,
  defs: SerializableFeatureDefinition[],
  activate = false
): FeatureSetVersion => {
  const db = getDb();
  const versionId = randomUUID();
  const createdAt = new Date().toISOString();
  const active = activate ? 1 : 0;
  const insertSet = db.prepare(
    "INSERT INTO feature_sets (version_id, name, created_at, active) VALUES (?, ?, ?, ?)"
  );
  insertSet.run(versionId, name, createdAt, active);
  const insertDef = db.prepare(
    "INSERT INTO feature_definitions (version_id, feature_key, definition_json) VALUES (?, ?, ?)"
  );
  const insertMany = db.transaction(
    (records: SerializableFeatureDefinition[]) => {
      for (const d of records) {
        insertDef.run(versionId, d.featureKey, JSON.stringify(d));
      }
    }
  );
  insertMany(defs);
  if (activate) activateFeatureSet(versionId);
  return { versionId, name, createdAt, active: !!activate };
};

export const activateFeatureSet = (versionId: string): void => {
  const db = getDb();
  db.prepare("UPDATE feature_sets SET active = 0 WHERE active = 1").run();
  db.prepare("UPDATE feature_sets SET active = 1 WHERE version_id = ?").run(
    versionId
  );
};

export const rollbackTo = (versionId: string): void => {
  activateFeatureSet(versionId);
};

export const getActiveFeatureSet = (): FeatureSetVersion | null => {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT version_id as versionId, name, created_at as createdAt, active FROM feature_sets WHERE active = 1 LIMIT 1"
    )
    .get();
  if (!row) return null;
  return { ...row, active: !!row.active } as FeatureSetVersion;
};

export const listFeatureSets = (): FeatureSetVersion[] => {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT version_id as versionId, name, created_at as createdAt, active FROM feature_sets ORDER BY created_at DESC"
    )
    .all();
  return rows.map((r: any) => ({ ...r, active: !!r.active }));
};

export const getFeatureDefinitions = (
  versionId: string
): SerializableFeatureDefinition[] => {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT definition_json FROM feature_definitions WHERE version_id = ?"
    )
    .all(versionId) as Array<{ definition_json: string }>;
  return rows.map((r) => JSON.parse(r.definition_json));
};

export const deserializeDefinition = (
  d: SerializableFeatureDefinition
): FeatureDefinition => {
  const compute = new Function(
    "context",
    `${d.computeSource}`
  ) as FeatureDefinition["compute"];
  return { featureKey: d.featureKey, description: d.description, compute };
};
