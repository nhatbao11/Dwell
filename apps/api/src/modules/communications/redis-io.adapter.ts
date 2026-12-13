import { IoAdapter } from "@nestjs/platform-socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { Redis } from "ioredis";
import type { Server, ServerOptions } from "socket.io";

/** Share rooms and socket management between independently scaled API instances. */
export class RedisIoAdapter extends IoAdapter {
  private publisher?: Redis;
  private subscriber?: Redis;

  async connect(url: string): Promise<void> {
    const options = {
      lazyConnect: true,
      connectTimeout: 5000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    };
    this.publisher = new Redis(url, options);
    this.subscriber = this.publisher.duplicate(options);
    for (const client of [this.publisher, this.subscriber])
      client.on("error", () => this.logger.warn("Realtime Redis unavailable."));
    try {
      await Promise.all([this.publisher.connect(), this.subscriber.connect()]);
    } catch {
      await this.dispose();
      throw new Error("Cannot connect realtime Redis.");
    }
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server;
    if (this.publisher && this.subscriber)
      server.adapter(
        createAdapter(this.publisher, this.subscriber, {
          key: "dwell:communications",
          publishOnSpecificResponseChannel: true,
        }),
      );
    return server;
  }

  override async dispose(): Promise<void> {
    this.publisher?.disconnect();
    this.subscriber?.disconnect();
    await super.dispose();
  }
}
