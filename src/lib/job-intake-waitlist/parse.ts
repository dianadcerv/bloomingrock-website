import { sanitizeOneLine } from "@/lib/look-security";
import {
  GOV_WORK_ANSWERS,
  SAM_ANSWERS,
  SHOP_SIZES,
  SHOP_TYPES,
  type GovWorkAnswer,
  type SamAnswer,
  type ShopSize,
  type ShopType,
  type WaitlistUtm,
} from "./types";

function pickEnum<T extends string>(
  values: readonly T[],
  raw: string,
): T | null {
  const normalized = raw.trim().toLowerCase();
  return values.find((v) => v.toLowerCase() === normalized) ?? null;
}

export function parseWaitlistBody(body: unknown):
  | {
      ok: true;
      email: string;
      name: string;
      shopName: string;
      shopType: ShopType;
      shopSize: ShopSize;
      govWork: GovWorkAnswer;
      samRegistered?: SamAnswer;
      referrer?: string;
      utm: WaitlistUtm;
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request." };
  }

  const record = body as Record<string, unknown>;
  const email = sanitizeOneLine(String(record.email ?? ""));
  const name = sanitizeOneLine(String(record.name ?? ""));
  const shopName = sanitizeOneLine(String(record.shopName ?? ""));

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Work email is required." };
  }
  if (name.length > 120) {
    return { ok: false, error: "Please shorten your name." };
  }
  if (shopName.length > 160) {
    return { ok: false, error: "Please shorten the shop name." };
  }

  const shopType = pickEnum(SHOP_TYPES, String(record.shopType ?? ""));
  if (!shopType) {
    return { ok: false, error: "Pick what kind of shop you run." };
  }

  const shopSize = pickEnum(SHOP_SIZES, String(record.shopSize ?? ""));
  if (!shopSize) {
    return { ok: false, error: "Pick about how many people work there." };
  }

  const govWork = pickEnum(GOV_WORK_ANSWERS, String(record.govWork ?? ""));
  if (!govWork) {
    return {
      ok: false,
      error: "Answer whether you take government or defense jobs.",
    };
  }

  let samRegistered: SamAnswer | undefined;
  if (govWork === "Yes") {
    const sam = pickEnum(SAM_ANSWERS, String(record.samRegistered ?? ""));
    if (!sam) {
      return {
        ok: false,
        error: "Say whether your shop is registered in SAM.gov.",
      };
    }
    samRegistered = sam;
  }

  const utm: WaitlistUtm = {};
  const utmRaw = record.utm;
  if (utmRaw && typeof utmRaw === "object") {
    const u = utmRaw as Record<string, unknown>;
    for (const key of ["source", "medium", "campaign", "term", "content"] as const) {
      const value = sanitizeOneLine(String(u[key] ?? ""));
      if (value && value.length <= 200) utm[key] = value;
    }
  }

  const referrer =
    sanitizeOneLine(String(record.referrer ?? "")).slice(0, 500) || undefined;

  return {
    ok: true,
    email: email.toLowerCase(),
    name,
    shopName,
    shopType,
    shopSize,
    govWork,
    samRegistered,
    referrer,
    utm,
  };
}