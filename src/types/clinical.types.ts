export type PatientId = string;
export type EncounterId = string;

export type ClinicalEventType =
  | "vital_sign"
  | "lab_result"
  | "medication_order"
  | "diagnosis"
  | "procedure"
  | "note"
  | "admission"
  | "discharge";

export interface ClinicalEvent {
  eventId: string;
  patientId: PatientId;
  encounterId?: EncounterId;
  type: ClinicalEventType;
  timestamp: string; // ISO
  payload: Record<string, unknown>;
}

export interface PatientTimelineEntry {
  timestamp: string;
  type: ClinicalEventType;
  summary: string;
  details: Record<string, unknown>;
}

export interface FeatureDefinition {
  featureKey: string; // e.g., "last_24h_max_troponin"
  description: string;
  compute: (context: FeatureComputationContext) => Promise<FeatureValue>;
}

export interface FeatureComputationContext {
  patientId: PatientId;
  recentEvents: ClinicalEvent[]; // windowed set provided by orchestrator
  timeline: PatientTimelineEntry[];
}

export type FeatureValue = number | string | boolean | null;

export interface FeatureRecord {
  patientId: PatientId;
  featureKey: string;
  featureValue: FeatureValue;
  featureSetVersion: string;
  computedAt: string; // ISO
}

export interface FeatureSetVersion {
  versionId: string; // semantic or uuid
  name: string; // human-readable name
  createdAt: string; // ISO
  active: boolean;
}

export interface ABTestAssignment {
  patientId: PatientId;
  featureSetVersion: string;
  bucket: "A" | "B";
}

export interface RiskScore {
  patientId: PatientId;
  score: number; // 0..1
  factors: string[];
}

export type AlertSeverity = "info" | "warning" | "critical";

export interface ClinicalAlert {
  alertId: string;
  patientId: PatientId;
  severity: AlertSeverity;
  timestamp: string; // ISO
  message: string;
  meta?: Record<string, unknown>;
}
