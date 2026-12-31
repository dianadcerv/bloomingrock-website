import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  getWaitlistSignupByEmail,
  resetWaitlistMemoryStore,
  upsertWaitlistSignup,
} from "./store.ts";

afterEach(() => {
  resetWaitlistMemoryStore();
});

describe("upsertWaitlistSignup dedupe", () => {
  it("updates the same email instead of creating a duplicate row", async () => {
    const first = await upsertWaitlistSignup({
      email: "Owner@Example.COM",
      name: "Alex Owner",
      shopName: "Example Fab",
      shopType: "Fabrication",
      shopSize: "2 to 5",
      govWork: "No",
    });
    assert.equal(first.duplicate, false);

    const second = await upsertWaitlistSignup({
      email: "owner@example.com",
      name: "Alex Owner",
      shopName: "Example Fabrication LLC",
      shopType: "Machine shop",
      shopSize: "6 to 15",
      govWork: "Yes",
      samRegistered: "Yes",
    });
    assert.equal(second.duplicate, true);
    assert.equal(second.signup.id, first.signup.id);
    assert.equal(second.signup.shopName, "Example Fabrication LLC");
    assert.equal(second.signup.govFit, "High");

    const loaded = await getWaitlistSignupByEmail("owner@example.com");
    assert.equal(loaded?.shopType, "Machine shop");
  });

  it("keeps prior name and shop when a repeat submit leaves them blank", async () => {
    await upsertWaitlistSignup({
      email: "repeat@example.com",
      name: "Jordan Lee",
      shopName: "Lee Fab",
      shopType: "Fabrication",
      shopSize: "2 to 5",
      govWork: "No",
    });

    const updated = await upsertWaitlistSignup({
      email: "repeat@example.com",
      name: "",
      shopName: "",
      shopType: "Machine shop",
      shopSize: "6 to 15",
      govWork: "No",
    });

    assert.equal(updated.signup.name, "Jordan Lee");
    assert.equal(updated.signup.shopName, "Lee Fab");
  });
});