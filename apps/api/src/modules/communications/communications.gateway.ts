import type { AuthPrincipal } from "../auth/auth.interface.js";
import { SessionsService } from "../auth/sessions.service.js";
import type { OnModuleDestroy } from "@nestjs/common";
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import type { Namespace, Server, Socket } from "socket.io";

type AuthenticatedSocket = Socket & { data: { principal?: AuthPrincipal } };

@WebSocketGateway({
  namespace: "/communications",
  cors: {
    origin: (process.env.WEB_ORIGINS ?? "http://localhost:3000")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    credentials: false,
  },
  transports: ["websocket"],
})
export class CommunicationsGateway
  implements OnGatewayConnection, OnModuleDestroy
{
  @WebSocketServer()
  private server!: Server | Namespace;

  constructor(private readonly sessions: SessionsService) {}

  onModuleDestroy(): void {
    this.server?.disconnectSockets?.(true);
  }

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const authToken = client.handshake.auth?.token;
    const bearer = client.handshake.headers.authorization;
    const token =
      typeof authToken === "string"
        ? authToken
        : typeof bearer === "string"
          ? /^Bearer ([^\s]+)$/i.exec(bearer)?.[1]
          : undefined;
    if (!token) {
      client.disconnect(true);
      return;
    }
    try {
      const principal = await this.sessions.authenticateWebSocket(token);
      client.data.principal = principal;
      await client.join(`user:${principal.user.id}`);
    } catch {
      client.disconnect(true);
    }
  }

  emitToParticipants(
    tenantId: string,
    landlordId: string,
    event: string,
    payload: unknown,
  ): void {
    this.server
      .to(`user:${tenantId}`)
      .to(`user:${landlordId}`)
      .emit(event, payload);
  }
}
