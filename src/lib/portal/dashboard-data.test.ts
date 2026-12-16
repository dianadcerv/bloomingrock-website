import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { jobsForSession } from "./access.ts";
import {
  getCustomerWaitingItems,
  getShopAttentionItems,
} from "./dashboard-data.ts";
import type { PortalSession } from "./session.ts";
import { findDemoUser } from "./session.ts";

/** Mirrors getCustomerWaitingItems question filtering for buyer isolation. */
function customerQuestionWaitingIds(session: PortalSession) {
  const rows: string[] = [];
  for (const job of jobsForSession(session)) {
    for (const q of job.questions) {
      if (q.askedOf === "customer" && q.sent) {
        rows.push(`req-${q.id}`);
      }
    }
  }
  return rows;
}

function shopSession(email: string): PortalSession {
  const user = findDemoUser(email);
  assert.ok(user, `demo user ${email}`);
  return { ...user, exp: Date.now() + 60_000 };
}

function serializeAttention(rows: ReturnType<typeof getShopAttentionItems>) {
  return rows.map((r) => `${r.title}|${r.detail}|${r.href}`).join("\n");
}

const NORTHRIDGE_MARKERS = [
  "Northridge",
  "access-platform",
  "machine-guard",
  "warehouse-b-stair",
  "itar-mezz-guard",
  "/inbox/in-",
] as const;

const HEATER_MARKERS = [
  "lakeshore-cartridge-heaters",
  "hc-in",
  "Lakeshore",
] as const;

describe("shop attention items", () => {
  it("builds northridge rows from shop data without heater job links", () => {
    const session = shopSession("maya@northridge.demo");
    const rows = getShopAttentionItems(session);
    assert.ok(rows.length >= 5, "northridge demo still has a rich attention list");
    const blob = serializeAttention(rows);
    for (const marker of HEATER_MARKERS) {
      assert.equal(blob.includes(marker), false, `northridge attention should not mention ${marker}`);
    }
    assert.ok(rows.some((r) => r.href.includes("access-platform") || r.href.includes("itar-mezz-guard")));
    assert.ok(rows.some((r) => r.title.includes("workflow") || r.href.includes("/workflow")));
  });

  it("builds heater rows from shop data without northridge strings", () => {
    const session = shopSession("alex@heaterco.demo");
    const rows = getShopAttentionItems(session);
    assert.ok(rows.length >= 4, "heater demo still has a rich attention list");
    const blob = serializeAttention(rows);
    for (const marker of NORTHRIDGE_MARKERS) {
      assert.equal(blob.includes(marker), false, `heater attention should not mention ${marker}`);
    }
    assert.ok(rows.every((r) => r.href.includes("lakeshore-cartridge-heaters") || r.href.includes("hc-in")));
    assert.ok(rows.some((r) => r.title.toLowerCase().includes("rfq") || r.title.toLowerCase().includes("conflict")));
  });

  it("keeps dual-match inbox in northridge home 7-row slice after single-match", () => {
    const session = shopSession("maya@northridge.demo");
    const homeRows = getShopAttentionItems(session, 7);
    const singleIdx = homeRows.findIndex((r) => r.href === "/inbox/in-1");
    const dualIdx = homeRows.findIndex((r) => r.href === "/inbox/in-2");
    assert.ok(singleIdx >= 0, "single-match inbox row is on shop home");
    assert.ok(dualIdx >= 0, "dual-match inbox row is within the 7-row shop home slice");
    assert.ok(singleIdx < dualIdx, "single-match inbox stays ahead of dual-match");
  });

  it("builds attention rows for superadmin sessions and returns empty for buyers", () => {
    const superadmin = shopSession("diana@bloomingrock.demo");
    const rows = getShopAttentionItems(superadmin);
    assert.ok(rows.length >= 5, "superadmin sees attention items instead of an empty list");
    assert.ok(rows.some((r) => r.href.includes("access-platform")));
    assert.ok(rows.some((r) => r.href.includes("lakeshore-cartridge-heaters")));

    const buyer = shopSession("jordan@meridian.demo");
    assert.deepEqual(getShopAttentionItems(buyer), []);
  });
});

describe("buyer waiting items — question drafts", () => {
  it("does not surface unsent shop question drafts", () => {
    const session: PortalSession = {
      email: "jordan@meridian.demo",
      role: "buyer",
      name: "Jordan Hale",
      org: "Meridian",
      title: "Plant engineer",
      exp: 0,
    };
    assert.deepEqual(customerQuestionWaitingIds(session), []);
    assert.ok(
      jobsForSession(session).some((j) =>
        j.questions.some((q) => q.askedOf === "customer" && !q.sent),
      ),
      "demo still has unsent drafts for shop-only visibility",
    );
  });

  it("does not leak Northridge copy to Lakeshore buyer waiting items", () => {
    const session = shopSession("priya@lakeshore.demo");
    const rows = getCustomerWaitingItems(session);
    const blob = rows.map((r) => `${r.title}|${r.detail}`).join("\n");
    assert.equal(blob.includes("Northridge"), false);
    assert.equal(blob.includes("access platform"), false);
    if (rows.length > 0) {
      assert.ok(blob.includes("Heater") || blob.includes("CPQ") || blob.includes("cartridge"));
    }
  });
});