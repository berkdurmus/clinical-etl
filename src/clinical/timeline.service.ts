import {
  ClinicalEvent,
  PatientId,
  PatientTimelineEntry,
} from "@/types/clinical.types";

export class TimelineService {
  private readonly patientToTimeline: Map<PatientId, PatientTimelineEntry[]> =
    new Map();

  public updateWithEvent(event: ClinicalEvent): void {
    const entries = this.patientToTimeline.get(event.patientId) ?? [];
    entries.push({
      timestamp: event.timestamp,
      type: event.type,
      summary: this.summarize(event),
      details: event.payload,
    });
    // Keep only last 7 days worth in memory (simplified by capping length)
    if (entries.length > 5000) entries.shift();
    this.patientToTimeline.set(event.patientId, entries);
  }

  public getTimeline(patientId: PatientId): PatientTimelineEntry[] {
    return this.patientToTimeline.get(patientId) ?? [];
  }

  private summarize(event: ClinicalEvent): string {
    switch (event.type) {
      case "lab_result":
        return `Lab: ${String(event.payload["testName"] ?? "")}=${String(
          event.payload["value"] ?? ""
        )}`;
      case "vital_sign":
        return `Vital: ${String(event.payload["name"] ?? "")}=${String(
          event.payload["value"] ?? ""
        )}`;
      case "medication_order":
        return `Medication: ${String(event.payload["medication"] ?? "")}`;
      case "diagnosis":
        return `Diagnosis: ${String(event.payload["code"] ?? "")}`;
      default:
        return event.type;
    }
  }
}
