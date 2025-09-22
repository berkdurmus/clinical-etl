import { Express } from "express";
import { queryMetrics } from "@/analytics/metrics.service";

export const registerMetricsRoutes = (app: Express): void => {
  app.get("/metrics", (req, res) => {
    const key = req.query["key"] as string | undefined;
    res.json({ items: queryMetrics(key) });
  });
};
