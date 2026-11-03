import assert from "node:assert/strict";
import { test } from "node:test";
import { readEnvironment } from "../dist/config/environment.js";

test("configuration defaults to a local server and explicit browser origin", () => {
  assert.deepEqual(readEnvironment({}), {
    host: "127.0.0.1",
    port: 4000,
    webOrigins: ["http://localhost:3000"],
  });
});
test("invalid ports and origins fail before the server starts", () => {
  for (const PORT of ["", "4000oops", "1.2", "0", "65536"])
    assert.throws(() => readEnvironment({ PORT }), /PORT/);
  for (const WEB_ORIGINS of ["*", "https://example.com/path", "not-an-origin"])
    assert.throws(() => readEnvironment({ WEB_ORIGINS }), /WEB_ORIGINS/);
  assert.throws(() => readEnvironment({ HOST: " " }), /HOST/);
});
test("configuration normalizes and deduplicates an origin list", () => {
  assert.deepEqual(
    readEnvironment({
      WEB_ORIGINS:
        " http://localhost:3000,https://dwell.example,http://localhost:3000 ",
    }).webOrigins,
    ["http://localhost:3000", "https://dwell.example"],
  );
});
