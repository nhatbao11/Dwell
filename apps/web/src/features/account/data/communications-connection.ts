import { connectCommunications } from './communications.client';

type Connection = {
  leases: number;
  socket: ReturnType<typeof connectCommunications>;
};
const connections = new Map<string, Connection>();

/** Navigation and inbox consumers share one authenticated socket per session. */
export function retainCommunicationsConnection(userId: string) {
  let connection = connections.get(userId);
  if (!connection) {
    connection = { leases: 0, socket: connectCommunications() };
    connections.set(userId, connection);
  }
  const retained = connection;
  retained.leases += 1;
  let released = false;
  return {
    socket: retained.socket,
    release: () => {
      if (released) return;
      released = true;
      retained.leases -= 1;
      if (!retained.leases) {
        if (connections.get(userId) === retained) connections.delete(userId);
        void retained.socket.then((socket) => socket.disconnect()).catch(() => undefined);
      }
    },
  };
}
