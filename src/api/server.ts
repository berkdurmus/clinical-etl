import express from "express";
import { config } from "@/config";
import { registerFeatureRoutes } from "@/api/routes/features.controller";
import { registerMetricsRoutes } from "@/api/routes/metrics.controller";

export const createServer = () => {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ ok: true }));
  registerFeatureRoutes(app);
  registerMetricsRoutes(app);

  const server = app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`API listening on :${config.port}`);
  });

  return server;
};
