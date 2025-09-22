import { getDb } from "@/storage/sqlite.client";

export type MetricLabels = Record<string, string | number | boolean>;

export const recordMetric = (
  metricKey: string,
  value: number,
  labels: MetricLabels = {}
): void => {
  const db = getDb();
  const stmt = db.prepare(
    "INSERT INTO metrics (timestamp, metric_key, value, labels) VALUES (?, ?, ?, ?)"
  );
  stmt.run(new Date().toISOString(), metricKey, value, JSON.stringify(labels));
};

export const queryMetrics = (
  metricKey?: string
): Array<{
  timestamp: string;
  metric_key: string;
  value: number;
  labels: unknown;
}> => {
  const db = getDb();
  if (metricKey) {
    const stmt = db.prepare(
      "SELECT timestamp, metric_key, value, labels FROM metrics WHERE metric_key = ? ORDER BY timestamp DESC LIMIT 1000"
    );
    return stmt
      .all(metricKey)
      .map((r) => ({ ...r, labels: safeParse(r.labels) }));
  }
  const stmt = db.prepare(
    "SELECT timestamp, metric_key, value, labels FROM metrics ORDER BY timestamp DESC LIMIT 1000"
  );
  return stmt.all().map((r) => ({ ...r, labels: safeParse(r.labels) }));
};

const safeParse = (v: unknown): unknown => {
  try {
    if (typeof v === "string") return JSON.parse(v);
  } catch {
    /* ignore */
  }
  return v;
};
