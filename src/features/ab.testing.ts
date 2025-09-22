import { getDb } from "@/storage/sqlite.client";
import { ABTestAssignment, PatientId } from "@/types/clinical.types";

const hashStringToBucket = (input: string): "A" | "B" => {
  // Simple deterministic hash-based bucketing
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash) % 2 === 0 ? "A" : "B";
};

export const assignPatientToBucket = (
  patientId: PatientId,
  versionA: string,
  versionB: string
): ABTestAssignment => {
  const db = getDb();
  const existing = db
    .prepare(
      "SELECT patient_id, feature_set_version, bucket FROM ab_assignments WHERE patient_id = ?"
    )
    .get(patientId);
  if (existing) {
    return {
      patientId: existing.patient_id,
      featureSetVersion: existing.feature_set_version,
      bucket: existing.bucket,
    };
  }
  const bucket = hashStringToBucket(patientId);
  const featureSetVersion = bucket === "A" ? versionA : versionB;
  db.prepare(
    "INSERT INTO ab_assignments (patient_id, feature_set_version, bucket) VALUES (?, ?, ?)"
  ).run(patientId, featureSetVersion, bucket);
  return { patientId, featureSetVersion, bucket };
};
