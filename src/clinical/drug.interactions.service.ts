import { ClinicalEvent, PatientId } from "@/types/clinical.types";

type InteractionRule = {
  meds: [string, string];
  message: string;
};

const RULES: InteractionRule[] = [
  {
    meds: ["warfarin", "amiodarone"],
    message: "Increased INR risk when combining warfarin and amiodarone",
  },
  {
    meds: ["metformin", "contrast dye"],
    message: "Risk of lactic acidosis with metformin and contrast dye",
  },
];

export class DrugInteractionService {
  private readonly patientToRecentMeds: Map<
    PatientId,
    { medication: string; timestamp: string }[]
  > = new Map();

  public updateWithEvent(event: ClinicalEvent): string[] {
    if (event.type !== "medication_order") return [];
    const list = this.patientToRecentMeds.get(event.patientId) ?? [];
    const medication = String(event.payload["medication"] ?? "").toLowerCase();
    list.push({ medication, timestamp: event.timestamp });
    // Trim memory
    if (list.length > 1000) list.shift();
    this.patientToRecentMeds.set(event.patientId, list);
    return this.checkInteractions(list).map(
      (m) => `${m} for patient ${event.patientId}`
    );
  }

  private checkInteractions(meds: { medication: string }[]): string[] {
    const names = meds.map((m) => m.medication);
    const warnings: string[] = [];
    for (const rule of RULES) {
      const [a, b] = rule.meds;
      if (names.includes(a) && names.includes(b)) warnings.push(rule.message);
    }
    return warnings;
  }
}
