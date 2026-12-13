import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "node:events";
import { Test } from "@nestjs/testing";
import { io } from "socket.io-client";
import { CommunicationsGateway } from "../dist/modules/communications/communications.gateway.js";
import { SessionsService } from "../dist/modules/auth/sessions.service.js";
import { RedisIoAdapter } from "../dist/modules/communications/redis-io.adapter.js";

test(
  "realtime crosses API instances, isolates users and disconnects revoked sessions",
  {
    skip: !process.env.TEST_COMMUNICATIONS_REDIS_URL,
    timeout: 20000,
  },
  async (t) => {
    const active = new Set(["tenant", "owner", "outsider"]);
    const apps = [];
    const sockets = [];
    t.after(async () => {
      for (const socket of sockets) socket.disconnect();
      await Promise.all(apps.map((app) => app.close()));
    });
    for (let i = 0; i < 2; i++) {
      const module = await Test.createTestingModule({
        providers: [
          CommunicationsGateway,
          {
            provide: SessionsService,
            useValue: {
              authenticateWebSocket: async (token) => {
                if (!active.has(token)) throw new Error("Unauthorized");
                return { sessionId: token, user: { id: token } };
              },
              activeWebSocketSessions: async (principals) =>
                new Set(
                  principals
                    .filter((p) => active.has(p.sessionId))
                    .map((p) => p.sessionId),
                ),
            },
          },
        ],
      }).compile();
      const app = module.createNestApplication({
        logger: false,
        forceCloseConnections: true,
      });
      apps.push(app);
      const adapter = new RedisIoAdapter(app);
      await adapter.connect(process.env.TEST_COMMUNICATIONS_REDIS_URL);
      app.useWebSocketAdapter(adapter);
      await app.listen(0, "127.0.0.1");
    }
    for (const [index, token] of [
      [0, "tenant"],
      [1, "owner"],
      [1, "outsider"],
    ]) {
      const socket = io(`${await apps[index].getUrl()}/communications`, {
        transports: ["websocket"],
        auth: { token },
        reconnection: false,
      });
      sockets.push(socket);
      await once(socket, "communications.ready", {
        signal: AbortSignal.timeout(5000),
      });
    }
    const events = sockets.map(() => []);
    sockets.forEach((socket, i) =>
      socket.on("message.created", (payload) => events[i].push(payload)),
    );
    const received = once(sockets[1], "message.created", {
      signal: AbortSignal.timeout(5000),
    });
    await apps[0]
      .get(CommunicationsGateway)
      .emitToParticipants("tenant", "owner", "message.created", {
        id: "cross-instance",
      });
    assert.deepEqual((await received)[0], { id: "cross-instance" });
    assert.equal(events[0].length, 1);
    assert.equal(events[2].length, 0);
    active.delete("owner");
    const disconnected = once(sockets[1], "disconnect", {
      signal: AbortSignal.timeout(5000),
    });
    await apps[0]
      .get(CommunicationsGateway)
      .emitToParticipants("tenant", "owner", "message.created", {
        id: "after-revoke",
      });
    await disconnected;
    assert.equal(events[1].length, 1);
    assert.equal(events[2].length, 0);
  },
);
