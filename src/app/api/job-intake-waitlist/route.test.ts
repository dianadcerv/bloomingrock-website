import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { submitJobIntakeWaitlist } from "../../../lib/job-intake-waitlist/submit.ts";
import { resetWaitlistMemoryStore } from "../../../lib/job-intake-waitlist/store.ts";

afterEach(() => {
  resetWaitlistMemoryStore();
});

describe("job-intake-waitlist API payload", () => {
  it("accepts a valid signup with Turnstile skipped in tests", async () => {
    const result = await submitJobIntakeWaitlist(
      {
        email: "beta@fabshop.example",
        name: "Sam Rivera",
        shopName: "Rivera Machine",
        shopType: "Machine shop",
        shopSize: "Just me",
        govWork: "Would like to in the future",
        utm: { source: "linkedin", campaign: "waitlist-dec" },
        referrer: "https://www.linkedin.com/",
      },
      { skipTurnstile: true, skipSideEffects: true, ip: "127.0.0.1" },
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.signup.email, "beta@fabshop.example");
    assert.equal(result.signup.govFit, "Medium");
    assert.equal(result.signup.utm.source, "linkedin");
    assert.equal(result.signup.referrer, "https://www.linkedin.com/");
  });

  it("rejects missing shop type", async () => {
    const result = await submitJobIntakeWaitlist(
      {
        email: "bad@example.com",
        name: "",
        shopName: "",
        shopType: "",
        shopSize: "Just me",
        govWork: "No",
      },
      { skipTurnstile: true, skipSideEffects: true, ip: "127.0.0.1" },
    );
    assert.equal(result.ok, false);
  });
});