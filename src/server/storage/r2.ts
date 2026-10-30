import { env } from "cloudflare:workers";

export function getR2() {
  return env.R2;
}

export function buildFarmObjectKey(
  farmId: string,
  category: "proofs" | "cows" | "expenses" | "requests" | "problems" | "medical",
  ...parts: string[]
) {
  return ["farm", farmId, category, ...parts].join("/");
}
