import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getCustomerCountry, getCustomerRange, loadCustomerGeography } from "../customerGeography.js";

const now = new Date("2026-12-18T12:00:00Z");
const customer = (id, country, createdAt = "2026-12-18T00:00:00Z") => ({
  _id: id, createdAt, addresses: [{ country }],
});
const response = (data, pages = 1) => ({ data, pagination: { pages } });

describe("Customer geography", () => {
  it("uses UTC inclusive dates for every dashboard range", () => {
    for (const [range, days] of [["7 days", 7], ["30 days", 30], ["12 months", 365]]) {
      const { start, end } = getCustomerRange(range, now);
      assert.equal(end - start + 1, days * 86400000);
      assert.equal(end.toISOString(), "2026-12-18T23:59:59.999Z");
      assert.equal(start.getUTCHours(), 0);
    }
    assert.equal(getCustomerRange("30 days", now).start.toISOString(), "2026-11-19T00:00:00.000Z");
  });

  it("resolves current country codes, names and aliases without obsolete code collisions", () => {
    for (const [name, code] of [["France", "FR"], ["fr", "FR"], ["USA", "US"], ["United States of America", "US"], ["UK", "GB"], ["UAE", "AE"], [" Pakistan ", "PK"], ["Türkiye", "TR"]]) {
      assert.equal(getCustomerCountry(customer("1", name)), code);
    }
    for (const name of ["FX", "ZZ", "Paris", "123", ""]) {
      assert.equal(getCustomerCountry(customer("1", name)), null);
    }
  });

  it("prefers the default address then first address, falling back only when blank", () => {
    assert.equal(getCustomerCountry({ addresses: [{ country: "US" }, { country: "PK", isDefault: true }], location: "Paris, France" }), "PK");
    assert.equal(getCustomerCountry({ addresses: [{ country: "US" }], location: "Paris, France" }), "US");
    assert.equal(getCustomerCountry({ addresses: [{ country: " " }], location: "Paris, France" }), "FR");
    assert.equal(getCustomerCountry({ addresses: [{ country: "invalid" }], location: "Paris, France" }), null);
    assert.equal(getCustomerCountry({ location: "Lahore, Pakistan" }), "PK");
    assert.equal(getCustomerCountry({ location: "Lahore" }), null);
  });

  it("paginates newest-first, deduplicates IDs and includes unknowns in percentages", async () => {
    const calls = [];
    const pages = [
      response([customer("1", "US"), customer("2", "usa")], 2),
      response([customer("2", "usa"), customer("3", ""), customer("4", "PK")], 2),
    ];
    const signal = new AbortController().signal;
    const result = await loadCustomerGeography(async (params, suppliedSignal) => {
      calls.push(params);
      assert.equal(suppliedSignal, signal);
      return pages[params.page - 1];
    }, "7 days", { now, signal });
    assert.deepEqual(calls, [{ sortBy: "newest", limit: 100, page: 1 }, { sortBy: "newest", limit: 100, page: 2 }]);
    assert.equal(result.total, 4);
    assert.equal(result.unknown, 1);
    assert.deepEqual(result.countries.map(({ code, count, share }) => ({ code, count, share })), [
      { code: "US", count: 2, share: 50 }, { code: "PK", count: 1, share: 25 },
    ]);
  });

  it("includes exact boundaries and stops after a page containing older registrations", async () => {
    let calls = 0;
    const result = await loadCustomerGeography(async () => {
      calls += 1;
      return response([
        customer("future", "US", "2026-12-19T00:00:00Z"),
        customer("end", "US", "2026-12-18T23:59:59.999Z"),
        customer("start", "PK", "2026-11-19T00:00:00Z"),
        customer("old", "PK", "2026-11-18T23:59:59.999Z"),
      ], 5);
    }, "30 days", { now });
    assert.equal(calls, 1);
    assert.equal(result.total, 2);
  });

  it("returns an empty summary and ignores invalid dates or missing IDs", async () => {
    assert.deepEqual(await loadCustomerGeography(async () => response([]), "7 days", { now }), { total: 0, unknown: 0, countries: [] });
    const result = await loadCustomerGeography(async () => response([
      customer("bad", "US", "invalid"), customer("", "PK"), customer("missing", "US", null),
    ]), "7 days", { now });
    assert.equal(result.total, 0);
  });

  it("rejects a later-page failure instead of returning partial totals", async () => {
    await assert.rejects(loadCustomerGeography(async ({ page }) => {
      if (page === 2) throw new Error("Network error");
      return response([customer("1", "US")], 2);
    }, "7 days", { now }), /Network error/);
    await assert.rejects(loadCustomerGeography(async () => ({ data: [] }), "7 days", { now }), /incomplete/);
  });

  it("cancels before and after requests so obsolete ranges cannot finish", async () => {
    const before = new AbortController();
    before.abort();
    await assert.rejects(loadCustomerGeography(() => { throw new Error("Must not fetch"); }, "7 days", { now, signal: before.signal }), { name: "AbortError" });
    const during = new AbortController();
    let calls = 0;
    await assert.rejects(loadCustomerGeography(async () => {
      calls += 1;
      during.abort();
      return response([customer("1", "US")], 2);
    }, "30 days", { now, signal: during.signal }), { name: "AbortError" });
    assert.equal(calls, 1);
  });
});
