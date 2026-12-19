import crypto from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

import * as store from "./store.ts";
import { config } from "../config.ts";
import { checkWebhookUrl } from "../utils/ssrf.ts";
import { signWebhook } from "../utils/webhook-signature.ts";
import type {
  CreateWebhookParams,
  Flow,
  FlowDTO,
  WebhookDTO,
  WebhookIdParam,
  WebhookRecord,
} from "../types.ts";

const webhooks = new Map<string, WebhookRecord>();

function atCapacity(): boolean {
  return config.webhooks.max > 0 && webhooks.size >= config.webhooks.max;
}

function createWebhook({
  callbackUrl,
  flowTypes,
  flowDirection,
  ackStatus,
}: CreateWebhookParams): WebhookRecord {
  const keyBuf = crypto.randomBytes(32);
  const record: WebhookRecord = {
    webhookId: crypto.randomUUID(),
    signingKey: keyBuf.toString("base64"),
    signingKeyBuf: keyBuf,
    createdAt: new Date().toISOString(),
    callbackUrl,
    flowTypes: Array.isArray(flowTypes) ? flowTypes : undefined,
    flowDirection: flowDirection || undefined,
    ackStatus: ackStatus || undefined,
  };
  webhooks.set(record.webhookId, record);
  return record;
}

function listWebhooks(): WebhookRecord[] {
  return [...webhooks.values()];
}

function deleteWebhook(webhookId: string): boolean {
  return webhooks.delete(webhookId);
}

function toIdParam(w: WebhookRecord): WebhookIdParam {
  return { webhookId: w.webhookId, signingKey: w.signingKey, createdAt: w.createdAt };
}

function toWebhook(w: WebhookRecord): WebhookDTO {
  const out: WebhookDTO = { ...toIdParam(w), callbackUrl: w.callbackUrl };
  if (w.flowTypes) {
    out.flowTypes = w.flowTypes;
  }
  if (w.flowDirection) {
    out.flowDirection = w.flowDirection;
  }
  if (w.ackStatus) {
    out.ackStatus = w.ackStatus;
  }
  return out;
}

function matches(w: WebhookRecord, flow: Flow): boolean {
  if (w.flowTypes && w.flowTypes.length && !w.flowTypes.includes(flow.flowType)) {
    return false;
  }
  if (w.flowDirection && w.flowDirection !== flow.flowDirection) {
    return false;
  }
  if (w.ackStatus && (!flow.acknowledgement || w.ackStatus !== flow.acknowledgement.status)) {
    return false;
  }
  return true;
}

const MAX_RETRY_DELAY_MS = 60_000;

type Attempt = { ok: true } | { ok: false; error: string; retry: boolean };

async function attempt(w: WebhookRecord, payload: string): Promise<Attempt> {
  const check = await checkWebhookUrl(w.callbackUrl);
  if (!check.ok) {
    // Un callbackUrl interdit le restera ; seule une panne DNS mérite un nouvel essai.
    return { ok: false, error: `émission bloquée : ${check.reason}`, retry: !!check.transient };
  }
  // Signé à chaque tentative : l'horodatage reste frais et passe la fenêtre anti-rejeu.
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signWebhook(payload, timestamp, w.signingKeyBuf);
  try {
    const res = await fetch(w.callbackUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Afnor-Signature": signature,
        "Afnor-Signature-Timestamp": String(timestamp),
      },
      body: payload,
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    await res.body?.cancel();
    return res.ok ? { ok: true } : { ok: false, error: `HTTP ${res.status}`, retry: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), retry: true };
  }
}

async function post(w: WebhookRecord, flowObj: FlowDTO): Promise<void> {
  const payload = JSON.stringify(flowObj);
  const { maxAttempts, retryBaseMs } = config.webhooks;
  for (let n = 1; n <= maxAttempts; n++) {
    const result = await attempt(w, payload);
    if (result.ok) {
      return;
    }
    console.log(`[webhook] échec ${n}/${maxAttempts} vers ${w.callbackUrl} : ${result.error}`);
    if (!result.retry || n === maxAttempts) {
      return;
    }
    // Délai croissant (base, 2×base, 4×base…) plafonné à une minute ; le timer ne retient
    // pas l'arrêt du process.
    const delay = Math.min(retryBaseMs * 2 ** (n - 1), MAX_RETRY_DELAY_MS);
    await sleep(delay, undefined, { ref: false });
    if (!webhooks.has(w.webhookId)) {
      return;
    }
  }
}

function start(): void {
  store.subscribe((flow: Flow) => {
    if (webhooks.size === 0) {
      return;
    }
    const flowObj = store.toFlow(flow);
    for (const w of webhooks.values()) {
      if (matches(w, flow)) {
        void post(w, flowObj);
      }
    }
  });
}

export { createWebhook, listWebhooks, deleteWebhook, toIdParam, toWebhook, start, atCapacity };
