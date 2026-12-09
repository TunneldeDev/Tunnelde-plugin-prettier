import manifest from "../tunnelde-plugin.json" with { type: "json" };
import { createConfigurationClient } from "@tunnelde/plugin-sdk/configuration/client.mjs";

export const defaultSettings = Object.fromEntries(
  manifest.configuration.fields.map((field) => [field.id, field.default]),
);

export async function readSettings(host) {
  const snapshot = await createConfigurationClient(host).snapshot();
  if (snapshot.status !== "ready")
    throw new Error(
      "Review Prettier configuration in Settings → Plugins → Prettier - Code Formatter before formatting.",
    );
  return snapshot.values;
}
