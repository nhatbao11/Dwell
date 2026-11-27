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

test("all residential types can be submitted with their matching title", async () => {
  const draft = await validDraft();
  for (const type of [
    "Phòng trọ",
    "Studio",
    "Căn hộ dịch vụ",
    "Villa",
    "Biệt thự",
    "Căn hộ",
  ]) {
    const input = {
      ...draft,
      type,
      bedrooms: "6",
      title: `${type} - Có sân vườn - Bến Thành`,
    };
    assert.doesNotThrow(() => validateSubmission(input));
    if (["Phòng trọ", "Studio"].includes(type)) continue;
    for (const bedrooms of [undefined, "", "0", "1.5", "101", "abc"]) {
      assert.throws(
        () => validateSubmission({ ...input, bedrooms }),
        (error) =>
          error.getStatus() === 400 &&
          JSON.stringify(error.getResponse()).includes("Số phòng ngủ"),
      );
    }
  }
  assert.throws(
    () => validateSubmission({ ...draft, type: "Unsupported" }),
    (error) =>
      JSON.stringify(error.getResponse()).includes("Loại hình không hợp lệ"),
  );
});
