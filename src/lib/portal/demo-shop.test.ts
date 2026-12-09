import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getDemoShopBranding, getDemoShopBrandingById } from "./demo-shop.ts";
import { HEATER_DEMO_SHOP_DISPLAY_NAME } from "./demo-shop-constants.ts";
import { jobShopId } from "./demo-data.ts";
import { getJob } from "./demo-data.ts";

describe("demo shop branding", () => {
  it("maps heater jobs to heater display name", () => {
    const job = getJob("lakeshore-cartridge-heaters");
    assert.ok(job);
    assert.equal(getDemoShopBrandingById(jobShopId(job)).name, HEATER_DEMO_SHOP_DISPLAY_NAME);
  });

  it("uses session org for shop staff branding", () => {
    const branding = getDemoShopBranding({
      email: "alex@heaterco.demo",
      name: "Alex Kim",
      org: HEATER_DEMO_SHOP_DISPLAY_NAME,
      role: "shop",
      title: "Applications engineer",
      exp: 0,
    });
    assert.equal(branding.name, HEATER_DEMO_SHOP_DISPLAY_NAME);
  });
});