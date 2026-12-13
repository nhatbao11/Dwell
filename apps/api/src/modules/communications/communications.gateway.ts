import type { AuthPrincipal } from "../auth/auth.interface.js";
import { SessionsService } from "../auth/sessions.service.js";
import { Logger, type OnModuleDestroy } from "@nestjs/common";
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
  private readonly logger = new Logger(CommunicationsGateway.name);

  constructor(private readonly sessions: SessionsService) {}

  onModuleDestroy(): void {
    this.server?.local?.disconnectSockets(true);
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
      client.emit("communications.ready");
    } catch {
      client.disconnect(true);
    }
  }

  async emitToParticipants(
    tenantId: string,
    landlordId: string,
    event: string,
    payload: unknown,
  ): Promise<void> {
    try {
      const sockets = await this.server
        .in([`user:${tenantId}`, `user:${landlordId}`])
        .fetchSockets();
      const principals = sockets.flatMap((socket) => {
        const principal = socket.data.principal as AuthPrincipal | undefined;
        return principal ? [principal] : [];
      });
      // One live DB check per delivery batch, including multiple tabs/devices.
      const active = await this.sessions.activeWebSocketSessions(principals);
      for (const socket of sockets) {
        const principal = socket.data.principal as AuthPrincipal | undefined;
        if (!principal || !active.has(principal.sessionId)) {
          socket.disconnect(true);
          continue;
        }
        socket.emit(event, payload);
      }
    } catch {
      // A delivery failure must not turn a committed mutation into a failed request.
      // Fail closed: never fall back to broadcasting without checking sessions.
      this.logger.warn(
        "Realtime delivery unavailable; clients can reload via REST.",
      );
    }
  }
}
