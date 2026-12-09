import assert from "node:assert/strict";
import { describe, it } from "node:test";

describe("portal flags", () => {
  it("showPortalOpenQuestions is false unless env is exactly true", async () => {
    const { showPortalOpenQuestions } = await import("./portal-flags.ts");
    assert.equal(showPortalOpenQuestions(), false);
  });
});