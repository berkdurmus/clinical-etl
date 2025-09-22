import {
  ClinicalEvent,
  FeatureComputationContext,
  FeatureDefinition,
  FeatureRecord,
} from "@/types/clinical.types";
import {
  getFeatureDefinitions,
  deserializeDefinition,
} from "@/features/feature.store";

export interface FeatureEngineOptions {
  featureSetVersion: string;
}

export class FeatureEngine {
  private readonly defs: FeatureDefinition[];

  constructor(private readonly options: FeatureEngineOptions) {
    this.defs = getFeatureDefinitions(options.featureSetVersion).map(
      deserializeDefinition
    );
  }

  public async computeFeaturesForPatient(
    context: FeatureComputationContext
  ): Promise<FeatureRecord[]> {
    const records: FeatureRecord[] = [];
    for (const def of this.defs) {
      try {
        const value = await def.compute(context);
        records.push({
          patientId: context.patientId,
          featureKey: def.featureKey,
          featureValue: value,
          featureSetVersion: this.options.featureSetVersion,
          computedAt: new Date().toISOString(),
        });
      } catch (err) {
        // Skip faulty feature computation; in production, log and alert
      }
    }
    return records;
  }
}

// Example built-in features to seed an initial feature set
export const builtinSerializableFeatureDefs = [
  {
    featureKey: "recent_lab_count",
    description: "Count of lab results in recent window",
    computeSource: `return context.recentEvents.filter(e => e.type === 'lab_result').length;`,
  },
  {
    featureKey: "has_iv_medication",
    description: "Whether any IV medications have been ordered recently",
    computeSource: `return context.recentEvents.some(e => e.type === 'medication_order' && (e.payload && e.payload['route'] === 'IV'));`,
  },
];
