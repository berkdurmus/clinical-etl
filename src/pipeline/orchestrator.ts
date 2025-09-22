import {
  ClinicalEvent,
  FeatureRecord,
  FeatureSetVersion,
  PatientId,
} from "@/types/clinical.types";
import { TimelineService } from "@/clinical/timeline.service";
import { DrugInteractionService } from "@/clinical/drug.interactions.service";
import { RiskStratificationService } from "@/clinical/risk.stratification.service";
import { AlertsService } from "@/clinical/alerts.service";
import { FeatureEngine } from "@/features/engine";
import { getDb } from "@/storage/sqlite.client";
import { recordMetric } from "@/analytics/metrics.service";

type PatientWindow = {
  events: ClinicalEvent[];
};

export class PipelineOrchestrator {
  private readonly patientWindows: Map<PatientId, PatientWindow> = new Map();
  private readonly timeline = new TimelineService();
  private readonly interactions = new DrugInteractionService();
  private readonly risk = new RiskStratificationService();
  private readonly alerts = new AlertsService();
  private featureEngine: FeatureEngine | null = null;
  private activeFeatureSet: FeatureSetVersion | null = null;

  public setFeatureEngine(
    engine: FeatureEngine,
    featureSet: FeatureSetVersion
  ): void {
    this.featureEngine = engine;
    this.activeFeatureSet = featureSet;
  }

  public async handleEvent(e: ClinicalEvent): Promise<void> {
    const start = Date.now();
    // Update timeline and windows
    this.timeline.updateWithEvent(e);
    const window = this.patientWindows.get(e.patientId) ?? { events: [] };
    window.events.push(e);
    if (window.events.length > 2000) window.events.shift();
    this.patientWindows.set(e.patientId, window);

    // Clinical alerts and interactions
    const diWarnings = this.interactions.updateWithEvent(e);
    const generatedAlerts = this.alerts.generateAlertsForEvent(e);
    for (const msg of diWarnings) console.warn("[drug-interaction]", msg);
    for (const a of generatedAlerts) console.warn("[alert]", a);

    // Risk update (simple demo)
    const risk = this.risk.computeIncrementalRisk(window.events);
    recordMetric("risk_score", risk.score, { patientId: e.patientId });

    // Features
    if (this.featureEngine && this.activeFeatureSet) {
      const context = {
        patientId: e.patientId,
        recentEvents: window.events,
        timeline: this.timeline.getTimeline(e.patientId),
      };
      const features = await this.featureEngine.computeFeaturesForPatient(
        context
      );
      this.persistFeatures(features);
      recordMetric("features_computed", features.length, {
        version: this.activeFeatureSet.versionId,
      });
    }

    recordMetric("event_processing_latency_ms", Date.now() - start);
  }

  private persistFeatures(features: FeatureRecord[]): void {
    const db = getDb();
    const stmt = db.prepare(
      "INSERT INTO feature_records (patient_id, feature_key, feature_value, feature_set_version, computed_at) VALUES (?, ?, ?, ?, ?)"
    );
    const insertMany = db.transaction((rows: FeatureRecord[]) => {
      for (const r of rows) {
        stmt.run(
          r.patientId,
          r.featureKey,
          JSON.stringify(r.featureValue),
          r.featureSetVersion,
          r.computedAt
        );
      }
    });
    insertMany(features);
  }
}
