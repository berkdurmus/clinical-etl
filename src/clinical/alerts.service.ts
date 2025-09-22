import { ClinicalAlert, ClinicalEvent } from "@/types/clinical.types";
import { randomUUID } from "node:crypto";

export class AlertsService {
  public generateAlertsForEvent(e: ClinicalEvent): ClinicalAlert[] {
    const alerts: ClinicalAlert[] = [];
    if (e.type === "lab_result") {
      const test = String(e.payload["testName"] ?? "").toLowerCase();
      const value = Number(e.payload["value"]);
      if (test.includes("potassium") && (value < 2.8 || value > 6.2)) {
        alerts.push(
          this.buildAlert(e, "critical", `Critical potassium level: ${value}`)
        );
      }
    }
    if (e.type === "vital_sign") {
      const name = String(e.payload["name"] ?? "").toLowerCase();
      const value = Number(e.payload["value"]);
      if (name === "oxygen_saturation" && value < 88) {
        alerts.push(this.buildAlert(e, "critical", `Low SpO2: ${value}%`));
      }
    }
    return alerts;
  }

  private buildAlert(
    e: ClinicalEvent,
    severity: "info" | "warning" | "critical",
    message: string
  ): ClinicalAlert {
    return {
      alertId: randomUUID(),
      patientId: e.patientId,
      severity,
      timestamp: new Date().toISOString(),
      message,
      meta: { sourceEventId: e.eventId },
    };
  }
}
