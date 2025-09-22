import fs from "node:fs";
import path from "node:path";
import { ClinicalEvent } from "@/types/clinical.types";

export type MockSourceOptions = {
  filePath: string;
  intervalMs?: number;
};

export const startMockSource = async (
  options: MockSourceOptions,
  onEvent: (e: ClinicalEvent) => Promise<void> | void
): Promise<() => Promise<void>> => {
  const fullPath = path.resolve(options.filePath);
  const raw = fs.readFileSync(fullPath, "utf-8");
  const events: ClinicalEvent[] = JSON.parse(raw);
  let i = 0;
  const interval = setInterval(async () => {
    if (i >= events.length) {
      clearInterval(interval);
      return;
    }
    const e = events[i++];
    await onEvent(e);
  }, options.intervalMs ?? 500);

  return async () => {
    clearInterval(interval);
  };
};
