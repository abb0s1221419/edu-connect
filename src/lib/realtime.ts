import type { Server as SocketIOServer } from "socket.io";

const globalForRealtime = globalThis as unknown as {
  eduConnectIO?: SocketIOServer;
};

export function setSocketServer(io: SocketIOServer) {
  globalForRealtime.eduConnectIO = io;
}

export function getSocketServer(): SocketIOServer | undefined {
  return globalForRealtime.eduConnectIO;
}

export function emitToRoom(roomId: string, event: string, payload: unknown) {
  const io = getSocketServer();
  if (io) {
    io.to(`room:${roomId}`).emit(event, payload);
  }
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  const io = getSocketServer();
  if (io) {
    io.to(`user:${userId}`).emit(event, payload);
  }
}

export async function syncUserSocketRooms(userId: string, roomIds: string[]) {
  const io = getSocketServer();
  if (!io) return;
  const sockets = await io.in(`user:${userId}`).fetchSockets();
  for (const sock of sockets) {
    for (const currentRoom of Array.from(sock.rooms)) {
      if (currentRoom.startsWith("room:")) {
        sock.leave(currentRoom);
      }
    }
    for (const rId of roomIds) {
      sock.join(`room:${rId}`);
    }
  }
}
