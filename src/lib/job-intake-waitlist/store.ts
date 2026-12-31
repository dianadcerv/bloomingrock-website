import { randomUUID } from "node:crypto";
import {
  blobReadWriteToken,
  readJsonBlob,
  writeJsonBlob,
} from "./blob-json";
import type {
  WaitlistSignup,
  WaitlistSignupInput,
  WaitlistStatus,
} from "./types";
import { scoreGovernmentFit } from "./gov-fit";

const SIGNUPS_INDEX_PATH = "job-intake-waitlist/signups.json";

const memorySignups = new Map<string, WaitlistSignup>();

export function normalizeWaitlistEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function resetWaitlistMemoryStore(): void {
  memorySignups.clear();
}

function sortByUpdated(signups: WaitlistSignup[]): WaitlistSignup[] {
  return [...signups].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

async function readSignupsIndex(token: string): Promise<WaitlistSignup[]> {
  const raw = await readJsonBlob<WaitlistSignup[]>(SIGNUPS_INDEX_PATH, token);
  if (!raw) return [];
  if (!Array.isArray(raw)) {
    throw new Error("Invalid waitlist signups index");
  }
  return raw.filter((row) => row?.email);
}

async function writeSignupsIndex(
  token: string,
  signups: WaitlistSignup[],
): Promise<void> {
  await writeJsonBlob(SIGNUPS_INDEX_PATH, signups, token);
}

function findSignupIndex(signups: WaitlistSignup[], email: string): number {
  const normalized = normalizeWaitlistEmail(email);
  return signups.findIndex(
    (row) => normalizeWaitlistEmail(row.email) === normalized,
  );
}

export async function getWaitlistSignupByEmail(
  email: string,
): Promise<WaitlistSignup | null> {
  const normalized = normalizeWaitlistEmail(email);
  const token = blobReadWriteToken();

  if (!token) {
    return memorySignups.get(normalized) ?? null;
  }

  const signups = await readSignupsIndex(token);
  const idx = findSignupIndex(signups, normalized);
  return idx >= 0 ? signups[idx] : null;
}

export async function listWaitlistSignups(): Promise<WaitlistSignup[]> {
  const token = blobReadWriteToken();

  if (!token) {
    return sortByUpdated([...memorySignups.values()]);
  }

  return sortByUpdated(await readSignupsIndex(token));
}

function buildSignup(
  input: WaitlistSignupInput,
  existing: WaitlistSignup | null,
): WaitlistSignup {
  const email = normalizeWaitlistEmail(input.email);
  const now = new Date().toISOString();
  const { level, reason } = scoreGovernmentFit(
    input.govWork,
    input.samRegistered,
  );

  return {
    id: existing?.id ?? randomUUID(),
    email,
    name: input.name.trim() || existing?.name || "",
    shopName: input.shopName.trim() || existing?.shopName || "",
    shopType: input.shopType,
    shopSize: input.shopSize,
    govWork: input.govWork,
    samRegistered: input.samRegistered,
    govFit: level,
    govFitReason: reason,
    status: existing?.status ?? "new",
    notes: existing?.notes ?? "",
    invitedAt: existing?.invitedAt,
    referrer: input.referrer ?? existing?.referrer,
    utm: { ...existing?.utm, ...input.utm },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export async function upsertWaitlistSignup(
  input: WaitlistSignupInput,
): Promise<{ signup: WaitlistSignup; duplicate: boolean }> {
  const email = normalizeWaitlistEmail(input.email);
  const token = blobReadWriteToken();

  if (!token) {
    const existing = memorySignups.get(email) ?? null;
    const signup = buildSignup(input, existing);
    memorySignups.set(email, signup);
    return { signup, duplicate: Boolean(existing) };
  }

  const signups = await readSignupsIndex(token);
  const idx = findSignupIndex(signups, email);
  const existing = idx >= 0 ? signups[idx] : null;
  const signup = buildSignup(input, existing);
  if (idx >= 0) signups[idx] = signup;
  else signups.push(signup);
  await writeSignupsIndex(token, signups);
  return { signup, duplicate: Boolean(existing) };
}

export async function updateWaitlistSignupAdmin(
  email: string,
  patch: {
    status?: WaitlistStatus;
    notes?: string;
    invitedAt?: string | null;
  },
): Promise<WaitlistSignup | null> {
  const normalized = normalizeWaitlistEmail(email);
  const token = blobReadWriteToken();

  if (!token) {
    const existing = memorySignups.get(normalized);
    if (!existing) return null;
    const signup = applyAdminPatch(existing, patch);
    memorySignups.set(normalized, signup);
    return signup;
  }

  const signups = await readSignupsIndex(token);
  const idx = findSignupIndex(signups, normalized);
  if (idx < 0) return null;

  const signup = applyAdminPatch(signups[idx], patch);
  signups[idx] = signup;
  await writeSignupsIndex(token, signups);
  return signup;
}

function applyAdminPatch(
  existing: WaitlistSignup,
  patch: {
    status?: WaitlistStatus;
    notes?: string;
    invitedAt?: string | null;
  },
): WaitlistSignup {
  const signup: WaitlistSignup = {
    ...existing,
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
    invitedAt:
      patch.invitedAt === null
        ? undefined
        : patch.invitedAt ?? existing.invitedAt,
    updatedAt: new Date().toISOString(),
  };

  if (patch.status === "invited" && !signup.invitedAt) {
    signup.invitedAt = new Date().toISOString();
  }

  return signup;
}