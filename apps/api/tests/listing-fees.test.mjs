import assert from "node:assert/strict";
import { test } from "node:test";
import { validateSubmission } from "../dist/modules/listings/listing-validation.js";
import {
  readDraft,
  storedDraft,
} from "../dist/modules/listings/listing-draft.js";
import { PublicListingsService } from "../dist/modules/listings/public-listings.service.js";
import { validDraft } from "./listing-fixture.mjs";

const fee = (patch = {}) => ({
  id: "electricity",
  name: "Điện",
  amount: "",
  unit: "đ/kWh",
  mode: "USAGE",
  ...patch,
});

test("REST accepts missing optional fee amounts, persists unknown values and never publishes them as free", async () => {
  const draft = {
    ...(await validDraft()),
    fees: [
      fee(),
      fee({ id: "water", name: "Nước", mode: "FIXED", amount: "  " }),
      fee({ id: "extra", name: "", mode: "FIXED" }),
      fee({
        id: "internet",
        name: "Internet",
        mode: "FIXED",
        amount: "0",
        unit: "đ/tháng",
      }),
    ],
  };
  assert.doesNotThrow(() => validateSubmission(draft));
  const stored = storedDraft(draft);
  assert.deepEqual(
    stored.fees.map((f) => [f.name, f.mode, f.amount]),
    [
      ["Điện", "UNKNOWN", ""],
      ["Nước", "UNKNOWN", ""],
      ["Internet", "FIXED", "0"],
    ],
  );
  assert.doesNotThrow(() => validateSubmission(readDraft(stored)));
  const service = new PublicListingsService(
    {},
    { publicUrl: (key) => `https://media.example.test/${key}` },
  );
  for (const value of [draft, stored]) {
    const summary = service.record(
      {
        id: "listing",
        revision: 1,
        draft: value,
        media: [{ assetId: "photo", slot: "photo-0" }],
        cover: 0,
        submittedAt: new Date(),
      },
      false,
    );
    assert.deepEqual(
      summary.fees.map((f) => [f.name, f.kind, f.amount]),
      [
        ["Điện", "UNKNOWN", null],
        ["Nước", "UNKNOWN", null],
        ["Internet", "FIXED", 0],
      ],
    );
  }
});

test("REST still rejects an entered invalid fee or amount without a name", async () => {
  const draft = await validDraft();
  for (const entry of [
    fee({ amount: "-1" }),
    fee({ amount: "abc" }),
    fee({ amount: "1000", name: "" }),
  ]) {
    assert.throws(
      () => validateSubmission({ ...draft, fees: [entry] }),
      (error) =>
        error.getStatus() === 400 &&
        JSON.stringify(error.getResponse()).includes("Khoản phí không hợp lệ"),
    );
  }
  assert.doesNotThrow(() => validateSubmission({ ...draft, fees: [] }));
});
