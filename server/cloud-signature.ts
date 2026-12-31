import { createHmac, createHash } from "node:crypto";

export const PRODUCTION_CLOUD_ORIGIN = "https://cloud.openmausbot.com";
export function labelledCloudSignature(label: string, secret: string, machineId: string, timestamp: string, nonce: string, body: string | Buffer): string {
  const bodyHash = createHash("sha256").update(body).digest("base64url");
  return createHmac("sha256", secret).update(`${label}\n${machineId}\n${timestamp}\n${nonce}\n${bodyHash}`).digest("base64url");
}
