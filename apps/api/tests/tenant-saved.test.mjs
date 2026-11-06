import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { TenantSavedService } from "../dist/modules/tenant-saved/tenant-saved.service.js";

test("tenant saved service scopes every mutation and keeps saves idempotent", async () => {
  const calls = [];
  const db = {
    listing: {
      findFirst: async (input) => {
        calls.push(["visible", input]);
        return { id: "listing-1" };
      },
    },
    savedListing: {
      upsert: async (input) => {
        calls.push(["save-listing", input]);
        return {
          listingId: "listing-1",
          savedAt: new Date("2026-11-06T00:00:00Z"),
        };
      },
      deleteMany: async (input) => {
        calls.push(["delete-listing", input]);
        return { count: 1 };
      },
    },
    savedSearch: {
      upsert: async (input) => {
        calls.push(["save-search", input]);
        return { id: "search-1", ...input.create };
      },
      updateMany: async (input) => {
        calls.push(["update-search", input]);
        return { count: 1 };
      },
      deleteMany: async (input) => {
        calls.push(["delete-search", input]);
        return { count: 1 };
      },
    },
  };
  const service = new TenantSavedService(db, {});
  await service.saveListing("tenant-a", "listing-1");
  await service.removeListing("tenant-a", "listing-1");
  await service.saveSearch("tenant-a", {
    title: "Quận 1",
    searchHref: "/search?district=Qu%E1%BA%ADn+1",
    filters: ["Quận 1"],
  });
  await service.updateSearch("tenant-a", "search-1", {
    notificationsEnabled: true,
  });
  await service.removeSearch("tenant-a", "search-1");

  assert.deepEqual(calls.find(([name]) => name === "save-listing")[1].where, {
    tenantId_listingId: { tenantId: "tenant-a", listingId: "listing-1" },
  });
  assert.deepEqual(calls.find(([name]) => name === "delete-listing")[1].where, {
    tenantId: "tenant-a",
    listingId: "listing-1",
  });
  assert.deepEqual(calls.find(([name]) => name === "save-search")[1].where, {
    tenantId_searchHref: {
      tenantId: "tenant-a",
      searchHref: "/search?district=Qu%E1%BA%ADn+1",
    },
  });
  assert.deepEqual(calls.find(([name]) => name === "update-search")[1].where, {
    id: "search-1",
    tenantId: "tenant-a",
  });
  assert.deepEqual(calls.find(([name]) => name === "delete-search")[1].where, {
    id: "search-1",
    tenantId: "tenant-a",
  });
});

test("tenant cannot save an unavailable listing or update another tenant's search", async () => {
  const service = new TenantSavedService(
    {
      listing: { findFirst: async () => null },
      savedListing: { upsert: async () => assert.fail("must not save") },
      savedSearch: { updateMany: async () => ({ count: 0 }) },
    },
    {},
  );
  await assert.rejects(
    () => service.saveListing("tenant-a", "hidden-listing"),
    (error) =>
      error.status === 404 && error.response.code === "LISTING_NOT_AVAILABLE",
  );
  await assert.rejects(
    () =>
      service.updateSearch("tenant-a", "search-of-tenant-b", {
        notificationsEnabled: true,
      }),
    (error) => error.status === 404,
  );
});

test("saved listing page preserves saved-at order when summaries return a different order", async () => {
  const first = {
    listingId: "listing-a",
    savedAt: new Date("2026-11-06T02:00:00Z"),
  };
  const second = {
    listingId: "listing-b",
    savedAt: new Date("2026-11-06T01:00:00Z"),
  };
  const db = {
    savedListing: {
      findMany: async () => [first, second],
      count: async () => 2,
    },
    $transaction: async (operations) => Promise.all(operations),
  };
  const rentals = {
    summariesByIds: async (ids) => {
      assert.deepEqual(ids, ["listing-a", "listing-b"]);
      return [
        { id: "listing-b", title: "B" },
        { id: "listing-a", title: "A" },
      ];
    },
  };
  const result = await new TenantSavedService(db, rentals).listings(
    "tenant-a",
    {
      page: 1,
      limit: 20,
    },
  );
  assert.deepEqual(
    result.data.map((item) => item.id),
    ["listing-a", "listing-b"],
  );
  assert.deepEqual(result.meta, {
    page: 1,
    limit: 20,
    total: 2,
    totalPages: 1,
  });
});
