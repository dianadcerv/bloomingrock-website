import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CONTACT_EMAIL } from "../contact.ts";
import {
  WAITLIST_CONFIRMATION_SUBJECT,
  buildWaitlistConfirmationEmail,
  waitlistConfirmationReplyToAddress,
} from "./email.ts";
import type { WaitlistSignup } from "./types.ts";

const sampleSignup: WaitlistSignup = {
  id: "test-id",
  email: "owner@example.com",
  name: "Alex Owner",
  shopName: "Example Fab",
  shopType: "Fabrication",
  shopSize: "2 to 5",
  govWork: "No",
  govFit: "Low",
  govFitReason: "Not pursuing government work.",
  status: "new",
  notes: "",
  utm: {},
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("waitlist confirmation email", () => {
  it("uses Diana inbox for replies", () => {
    assert.equal(waitlistConfirmationReplyToAddress(), CONTACT_EMAIL);
    assert.equal(CONTACT_EMAIL, "diana@bloomingrocksolutions.com");
  });

  it("asks signups to reply now with inbox example", () => {
    const { html, text } = buildWaitlistConfirmationEmail(sampleSignup);
    assert.match(html, /Reply to this email now with one example/);
    assert.doesNotMatch(html, /When you hear from BloomingRock/i);
    assert.match(text, /Reply to this email now with one example/);
    assert.doesNotMatch(text, /When you hear from BloomingRock/i);
  });

  it("includes Diana signature and website in HTML and plain text", () => {
    const { html, text } = buildWaitlistConfirmationEmail(sampleSignup);
    assert.match(html, /Diana Diaco Cervantes, Founder/);
    assert.match(html, /BloomingRock Solutions LLC/);
    assert.match(html, /bloomingrocksolutions\.com/);
    assert.match(text, /Diana Diaco Cervantes, Founder/);
    assert.match(text, /BloomingRock Solutions LLC/);
    const signatureTail = text.split("BloomingRock Solutions LLC\n")[1]?.trim();
    assert.equal(signatureTail, "https://bloomingrocksolutions.com");
  });

  it("uses the waitlist subject line", () => {
    const { subject } = buildWaitlistConfirmationEmail(sampleSignup);
    assert.equal(subject, WAITLIST_CONFIRMATION_SUBJECT);
  });
});