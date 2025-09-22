import { ClinicalEvent, RiskScore } from "@/types/clinical.types";

export class RiskStratificationService {
  public computeIncrementalRisk(events: ClinicalEvent[]): RiskScore {
    // Simple heuristic: each critical lab or vital adds to risk
    let score = 0;
    const factors: string[] = [];
    for (const e of events) {
      if (e.type === "lab_result") {
        const value = Number(e.payload["value"]);
        const test = String(e.payload["testName"] ?? "");
        if (test.toLowerCase().includes("troponin") && value > 0.4) {
          score += 0.3;
          factors.push("elevated_troponin");
        }
      } else if (e.type === "vital_sign") {
        const name = String(e.payload["name"] ?? "").toLowerCase();
        const value = Number(e.payload["value"]);
        if (name === "resp_rate" && value > 24) {
          score += 0.2;
          factors.push("tachypnea");
        }
        if (name === "systolic_bp" && value < 90) {
          score += 0.3;
          factors.push("hypotension");
        }
      }
    }
    if (score > 1) score = 1;
    return { patientId: events[0]?.patientId ?? "unknown", score, factors };
  }
}
