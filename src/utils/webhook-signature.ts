import crypto from "node:crypto";

/** Fenêtre par défaut, en secondes, dans laquelle un horodatage de webhook est accepté. */
export const DEFAULT_TOLERANCE_SECONDS = 300;

/** Signature `base64(HMAC-SHA-256(payload + "@" + timestamp))` d'un webhook. */
export function signWebhook(payload: string, timestamp: number, key: Buffer): string {
  return crypto.createHmac("sha256", key).update(`${payload}@${timestamp}`).digest("base64");
}

export interface VerifyWebhookParams {
  /** Corps brut reçu, tel quel (pas un objet re-sérialisé). */
  payload: string;
  /** En-tête `Afnor-Signature` ; un en-tête répété (tableau) est refusé. */
  signature: string | string[] | undefined;
  /** En-tête `Afnor-Signature-Timestamp` (epoch en secondes). */
  timestamp: string | string[] | undefined;
  /** `signingKey` (base64) renvoyée à la souscription. */
  signingKey: string;
  toleranceSeconds?: number;
  /** Epoch en secondes ; par défaut l'heure courante. */
  now?: number;
}

/**
 * Vérifie un webhook côté récepteur : signature HMAC exacte et horodatage dans la fenêtre
 * `toleranceSeconds`, ce qui borne le rejeu d'un appel intercepté.
 */
export function verifyWebhook({
  payload,
  signature,
  timestamp,
  signingKey,
  toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
  now = Math.floor(Date.now() / 1000),
}: VerifyWebhookParams): boolean {
  if (typeof signature !== "string" || typeof timestamp !== "string" || !/^\d+$/.test(timestamp)) {
    return false;
  }
  // Une tolérance ou une horloge NaN rendrait la comparaison toujours fausse : rejeu illimité.
  if (!Number.isFinite(toleranceSeconds) || toleranceSeconds < 0 || !Number.isFinite(now)) {
    return false;
  }
  const ts = Number(timestamp);
  if (!(Math.abs(now - ts) <= toleranceSeconds)) {
    return false;
  }
  const expected = Buffer.from(signWebhook(payload, ts, Buffer.from(signingKey, "base64")));
  const received = Buffer.from(signature);
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}
