/**
 * Minimal offline queue for Communion recording - server-authoritative design.
 *
 * Offline, the device NEVER decides eligibility. It only queues a scan attempt
 * (the signed credential + event + idempotency key). On reconnect the SAME
 * request is replayed with the SAME idempotency key; the server revalidates
 * everything (credential, event OPEN, congregation scope, eligibility,
 * duplicate) and its unique active-slot constraint is the final duplicate
 * authority. A replay can therefore never create a second record.
 *
 * Storage: AES-GCM encrypted JSON in localStorage (key generated per device and
 * kept beside it - at-rest obfuscation consistent with the app's existing token
 * storage model; NOT protection against a compromised device. Lost-device
 * mitigation: 24h retention, 200-item cap, operator account revocation, and
 * server-side idempotency). Design rationale: docs/COMMUNION_OFFLINE_DESIGN.md.
 */
import { newIdempotencyKey } from "@/lib/communion";

export interface QueuedCommunionRecord {
  operationId: string;
  eventId: string;
  identityToken: string;
  method: string;
  idempotencyKey: string;
  deviceId: string;
  note: string;
  /** Parsed from MC1.<memberId>… - LOCAL duplicate guard only, never trusted. */
  memberIdHint: string;
  /** Best-effort display label ("Offline scan" when the member could not be resolved). */
  memberLabel: string;
  queuedAt: string;
  attempts: number;
  lastError?: string;
}

const QUEUE_KEY = "communion.offline.queue.v1";
const KEY_STORE = "communion.offline.key.v1";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_ITEMS = 200;

export function offlineQueueAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof localStorage !== "undefined" &&
    typeof crypto !== "undefined" &&
    !!crypto.subtle
  );
}

async function getKey(): Promise<CryptoKey> {
  let rawB64 = localStorage.getItem(KEY_STORE);
  if (!rawB64) {
    const raw = crypto.getRandomValues(new Uint8Array(32));
    let bin = "";
    for (const b of raw) bin += String.fromCharCode(b);
    rawB64 = btoa(bin);
    localStorage.setItem(KEY_STORE, rawB64);
  }
  const raw = Uint8Array.from(atob(rawB64), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function encryptJson(value: unknown): Promise<string> {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(value));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data));
  const all = new Uint8Array(iv.length + cipher.length);
  all.set(iv, 0);
  all.set(cipher, iv.length);
  let bin = "";
  for (const b of all) bin += String.fromCharCode(b);
  return btoa(bin);
}

async function decryptJson<T>(payload: string): Promise<T> {
  const key = await getKey();
  const all = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
  const iv = all.slice(0, 12);
  const cipher = all.slice(12);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

async function readQueue(): Promise<QueuedCommunionRecord[]> {
  try {
    const payload = localStorage.getItem(QUEUE_KEY);
    if (!payload) return [];
    const list = await decryptJson<QueuedCommunionRecord[]>(payload);
    const cutoff = Date.now() - MAX_AGE_MS;
    return list.filter((r) => Date.parse(r.queuedAt) > cutoff).slice(-MAX_ITEMS);
  } catch {
    // Corrupt/tampered queue: start clean. The server remains the duplicate
    // authority, so dropping an unreadable local queue cannot create a double record.
    return [];
  }
}

async function writeQueue(list: QueuedCommunionRecord[]): Promise<void> {
  localStorage.setItem(QUEUE_KEY, await encryptJson(list));
}

/** Parses the member-id segment from MC1.<memberId>.<issuedAt>.<hmac> (local hint only). */
export function memberIdHintFromCredential(credential: string): string {
  const parts = credential.trim().split(".");
  return parts.length >= 2 && parts[0] === "MC1" ? parts[1] : "";
}

export async function queuedRecords(): Promise<QueuedCommunionRecord[]> {
  return offlineQueueAvailable() ? readQueue() : [];
}

export async function queuedCount(): Promise<number> {
  return (await queuedRecords()).length;
}

/**
 * Queues one scan attempt. Returns null when the same member is already queued
 * for the same event (local guard) or storage is unavailable.
 */
export async function enqueueOfflineRecord(
  input: Omit<QueuedCommunionRecord, "operationId" | "queuedAt" | "attempts">
): Promise<QueuedCommunionRecord | null> {
  if (!offlineQueueAvailable()) return null;
  const queue = await readQueue();
  const duplicate = queue.some(
    (r) =>
      r.eventId === input.eventId &&
      ((input.memberIdHint && r.memberIdHint === input.memberIdHint) ||
        r.identityToken === input.identityToken)
  );
  if (duplicate) return null;
  const record: QueuedCommunionRecord = {
    ...input,
    operationId: newIdempotencyKey(),
    queuedAt: new Date().toISOString(),
    attempts: 0,
  };
  queue.push(record);
  await writeQueue(queue);
  return record;
}

export interface OfflineSyncResult {
  synced: number;
  rejected: number;
  remaining: number;
  errors: string[];
}

/**
 * Replays every queued operation through `sender` with its ORIGINAL idempotency
 * key. Network failures keep the item queued (sync stops); definitive 4xx
 * rejections are dropped with the server's reason preserved.
 */
export async function syncQueuedRecords(
  sender: (record: QueuedCommunionRecord) => Promise<unknown>
): Promise<OfflineSyncResult> {
  const result: OfflineSyncResult = { synced: 0, rejected: 0, remaining: 0, errors: [] };
  const queue = await readQueue();
  const keep: QueuedCommunionRecord[] = [];
  for (const record of queue) {
    try {
      await sender(record);
      result.synced++;
    } catch (error) {
      const response = (
        error as { response?: { status?: number; data?: { message?: string } } } | null | undefined
      )?.response;
      if (response?.status && response.status >= 400 && response.status < 500) {
        result.rejected++;
        result.errors.push(response.data?.message ?? "Rejected on sync");
      } else {
        keep.push({ ...record, attempts: record.attempts + 1, lastError: "network" });
        result.errors.push("Still offline - queued records kept");
        break; // stop at the first network failure; stay quiet until reconnected
      }
    }
  }
  await writeQueue(keep);
  result.remaining = keep.length;
  return result;
}
