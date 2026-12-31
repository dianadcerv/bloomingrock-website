export const SHOP_TYPES = [
  "Fabrication",
  "Machine shop",
  "Maker or job shop",
  "Other",
] as const;

export type ShopType = (typeof SHOP_TYPES)[number];

export const SHOP_SIZES = [
  "Just me",
  "2 to 5",
  "6 to 15",
  "16 to 40",
  "41 or more",
] as const;

export type ShopSize = (typeof SHOP_SIZES)[number];

export const GOV_WORK_ANSWERS = [
  "Yes",
  "No",
  "Not sure",
  "Would like to in the future",
] as const;

export type GovWorkAnswer = (typeof GOV_WORK_ANSWERS)[number];

export const SAM_ANSWERS = ["Yes", "No", "Not sure"] as const;

export type SamAnswer = (typeof SAM_ANSWERS)[number];

export const WAITLIST_STATUSES = [
  "new",
  "confirmed",
  "invited",
  "active",
  "declined",
] as const;

export type WaitlistStatus = (typeof WAITLIST_STATUSES)[number];

export const GOV_FIT_LEVELS = ["High", "Medium", "Low"] as const;

export type GovFitLevel = (typeof GOV_FIT_LEVELS)[number];

export type WaitlistUtm = {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
};

export type WaitlistSignup = {
  id: string;
  email: string;
  name: string;
  shopName: string;
  shopType: ShopType;
  shopSize: ShopSize;
  govWork: GovWorkAnswer;
  samRegistered?: SamAnswer;
  govFit: GovFitLevel;
  govFitReason: string;
  status: WaitlistStatus;
  notes: string;
  invitedAt?: string;
  referrer?: string;
  utm: WaitlistUtm;
  createdAt: string;
  updatedAt: string;
};

export type WaitlistSignupInput = {
  email: string;
  name: string;
  shopName: string;
  shopType: ShopType;
  shopSize: ShopSize;
  govWork: GovWorkAnswer;
  samRegistered?: SamAnswer;
  referrer?: string;
  utm?: WaitlistUtm;
};

export type WaitlistSubmitResult =
  | { ok: true; signup: WaitlistSignup; duplicate: boolean }
  | { ok: false; error: string };