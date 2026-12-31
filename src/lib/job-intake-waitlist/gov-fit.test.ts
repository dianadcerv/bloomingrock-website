import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scoreGovernmentFit } from "./gov-fit.ts";

describe("scoreGovernmentFit", () => {
  it("marks No as Low", () => {
    const result = scoreGovernmentFit("No");
    assert.equal(result.level, "Low");
  });

  it("marks Yes + SAM Yes as High", () => {
    const result = scoreGovernmentFit("Yes", "Yes");
    assert.equal(result.level, "High");
  });

  it("marks Yes + SAM No as Medium", () => {
    const result = scoreGovernmentFit("Yes", "No");
    assert.equal(result.level, "Medium");
  });

  it("marks Yes + SAM Not sure as Medium", () => {
    const result = scoreGovernmentFit("Yes", "Not sure");
    assert.equal(result.level, "Medium");
  });

  it("marks Not sure as Medium", () => {
    const result = scoreGovernmentFit("Not sure");
    assert.equal(result.level, "Medium");
  });

  it("marks Would like to in the future as Medium", () => {
    const result = scoreGovernmentFit("Would like to in the future");
    assert.equal(result.level, "Medium");
  });
});