import assert from "node:assert/strict";
import { test } from "node:test";
import { validateSubmission } from "../dist/modules/listings/listing-validation.js";
import { validDraft } from "./listing-fixture.mjs";

test("the REST submission enforces title structure and property type for all clients", async () => {
  const draft = await validDraft();
  assert.doesNotThrow(() => validateSubmission(draft));
  for (const title of [
    "Phòng trọ thoáng sáng gần trường",
    "Studio - Thoáng sáng - Bến Thành",
    "Phòng trọ -  - Bến Thành",
    "Phòng trọ - Thoáng sáng - ",
  ]) {
    assert.throws(
      () => validateSubmission({ ...draft, title }),
      (error) =>
        error.getStatus() === 400 &&
        JSON.stringify(error.getResponse()).includes("cấu trúc"),
    );
  }
});
