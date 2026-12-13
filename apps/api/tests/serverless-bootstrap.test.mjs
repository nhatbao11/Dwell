import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

for (const redisUrl of ["", "redis://127.0.0.1:1/0"]) {
  test(`serverless import exports upgrades ${redisUrl ? "during a Redis outage" : "without Redis"} before the listen callback`, () => {
    const entry = new URL("../dist/main.js", import.meta.url).href;
    const result = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
    import http from 'node:http';
    import assert from 'node:assert/strict';
    const original = http.Server.prototype.listen;
    let captured;
    http.Server.prototype.listen = function () {
      captured = this;
      http.Server.prototype.listen = original;
      return this;
    };
    const {default: server} = await import(${JSON.stringify(entry)});
    assert.equal(server, captured);
    assert.ok(server.listenerCount('upgrade') > 0);
    await new Promise(resolve => original.call(server, 0, '127.0.0.1', resolve));
    const health = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/health');
    assert.equal(health.status, 200);
    assert.equal((await health.json()).success, true);
    const ws = new WebSocket('ws://127.0.0.1:' + server.address().port + '/socket.io/?EIO=4&transport=websocket');
    await new Promise((resolve, reject) => {
      ws.onmessage = event => {
        try { assert.equal(event.data[0], '0'); resolve(); } catch (error) { reject(error); }
      };
      ws.onerror = reject;
    });
    ws.close();
    server.close();
    process.exit(0);
  `,
      ],
      {
        timeout: 10000,
        encoding: "utf8",
        env: {
          ...process.env,
          VERCEL: "1",
          DATABASE_URL: "postgresql://unused:unused@127.0.0.1:1/unused",
          DATABASE_CA_CERT: "",
          JWT_ACCESS_SECRET:
            "bootstrap-test-access-123456789012345678901234567890",
          JWT_REFRESH_SECRET:
            "bootstrap-test-refresh-123456789012345678901234567890",
          REDIS_URL: redisUrl,
          MAIL_ENABLED: "false",
          MEDIA_ENABLED: "false",
        },
      },
    );
    assert.equal(
      result.status,
      0,
      result.error?.message || result.stderr || result.stdout,
    );
  });
}
