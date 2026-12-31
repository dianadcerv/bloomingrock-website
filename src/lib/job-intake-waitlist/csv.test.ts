import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { waitlistSignupsToCsv } from "./csv.ts";
import type { WaitlistSignup } from "./types.ts";

const baseSignup: WaitlistSignup = {
  id: "1",
  email: "a@b.com",
  name: "Test",
  shopName: "Shop",
  shopType: "Fabrication",
  shopSize: "Just me",
  govWork: "No",
  govFit: "Low",
  govFitReason: "No",
  status: "new",
  notes: "",
  utm: {},
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("waitlistSignupsToCsv", () => {
  it("prefixes spreadsheet formula cells", () => {
    const csv = waitlistSignupsToCsv([
      { ...baseSignup, name: "=1+1", shopName: "+cmd" },
    ]);
    assert.match(csv, /'=1\+1/);
    assert.match(csv, /'\+cmd/);
  });
});