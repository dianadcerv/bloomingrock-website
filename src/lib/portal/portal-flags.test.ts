import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

const ENV_KEY = "NEXT_PUBLIC_PORTAL_SHOW_OPEN_QUESTIONS";
const ORIGINAL = process.env[ENV_KEY];

afterEach(() => {
  if (ORIGINAL === undefined) {
    delete process.env[ENV_KEY];
  } else {
    process.env[ENV_KEY] = ORIGINAL;
  }
});

describe("portal flags", () => {
  it("showPortalOpenQuestions is false unless env is exactly true", async () => {
    const { showPortalOpenQuestions } = await import("./portal-flags.ts");

    delete process.env[ENV_KEY];
    assert.equal(showPortalOpenQuestions(), false);

    process.env[ENV_KEY] = "false";
    assert.equal(showPortalOpenQuestions(), false);

    process.env[ENV_KEY] = "true";
    assert.equal(showPortalOpenQuestions(), true);
  });
});