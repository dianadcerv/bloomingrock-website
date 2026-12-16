import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { jobsForSession } from "./access.ts";
import type { PortalSession } from "./session.ts";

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
});