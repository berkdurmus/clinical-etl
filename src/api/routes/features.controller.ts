import { Express } from "express";
import {
  activateFeatureSet,
  createFeatureSet,
  getActiveFeatureSet,
  listFeatureSets,
} from "@/features/feature.store";
import { builtinSerializableFeatureDefs } from "@/features/engine";

export const registerFeatureRoutes = (app: Express): void => {
  app.get("/features/sets", (_req, res) => {
    res.json({ items: listFeatureSets(), active: getActiveFeatureSet() });
  });

  app.post("/features/sets/bootstrap", (_req, res) => {
    const set = createFeatureSet(
      "builtin-initial",
      builtinSerializableFeatureDefs,
      true
    );
    res.json({ created: set });
  });

  app.post("/features/sets/:versionId/activate", (req, res) => {
    const { versionId } = req.params;
    activateFeatureSet(versionId);
    res.json({ ok: true });
  });
};
