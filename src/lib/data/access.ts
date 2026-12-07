import { capabilitiesFor } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";
import { getFeatures } from "@/lib/feature-settings";
import { DATASETS, datasetAllowed, getDataset } from "./datasets";

/** Datasets the signed-in person may see, given their role and the shop's features. */
export async function allowedDatasets() {
  const [user, features] = await Promise.all([getSessionUser(), getFeatures()]);
  if (!user) return { user: null, datasets: [] };
  const can = capabilitiesFor(user.role);
  return { user, can, features, datasets: DATASETS.filter((d) => datasetAllowed(d, can, features.on)) };
}

export async function allowedDataset(id: string) {
  const { datasets } = await allowedDatasets();
  return datasets.find((d) => d.id === id) ?? (getDataset(id) ? "forbidden" : null);
}
