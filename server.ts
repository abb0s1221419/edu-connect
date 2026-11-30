import { createServer } from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { parse as parseCookie } from "querystring";
import {
  getSessionFromRawToken,
  SESSION_COOKIE_NAME,
  type AuthenticatedUser,
} from "./src/lib/session-core";
import { canUserAccessChat } from "./src/lib/chat-access";
import { prisma } from "./src/lib/prisma";
import { setSocketServer } from "./src/lib/realtime";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

function extractSessionToken(cookieHeader?: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";").map((c) => c.trim());
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key === SESSION_COOKIE_NAME) {
      return decodeURIComponent(val);
    }
  }
  // Fallback parse
  const parsed = parseCookie(cookieHeader, ";", "=");
  const v = parsed[SESSION_COOKIE_NAME];
  return typeof v === "string" ? v : null;
}

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    handle(req, res);
  });

  const io = new SocketIOServer(httpServer, {
    path: "/api/socket/io",
    addTrailingSlash: false,
    cors: {
      origin: process.env.APP_URL || true,
      credentials: true,
    },
  });

  setSocketServer(io);

  // Strict Socket.IO Authentication Middleware
  io.use(async (socket, nextMiddleware) => {
    try {
      const token = extractSessionToken(socket.handshake.headers.cookie);
      const user = await getSessionFromRawToken(token);
      if (!user) {
        return nextMiddleware(new Error("UNAUTHORIZED"));
      }
      socket.data.user = user;
      nextMiddleware();
    } catch {
      nextMiddleware(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", async (socket) => {
    const user = socket.data.user as AuthenticatedUser;

    // Join personal user channel for notifications
    socket.join(`user:${user.id}`);

    // Join all authorized chat rooms
    if (user.role === "ADMIN") {
      const rooms = await prisma.chatRoom.findMany({
        where: { isArchived: false },
        select: { id: true },
      });
      for (const r of rooms) socket.join(`room:${r.id}`);
    } else {
      const memberships = await prisma.chatMember.findMany({
        where: { userId: user.id, chatRoom: { isArchived: false } },
        select: { chatRoomId: true },
      });
      for (const m of memberships) {
        if (await canUserAccessChat(user, m.chatRoomId)) {
          socket.join(`room:${m.chatRoomId}`);
        }
      }
    }

    await prisma.user
      .update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
      })
      .catch(() => {});

    socket.on("room:join", async (roomId: string) => {
      if (typeof roomId !== "string") return;
      const freshUser = await getSessionFromRawToken(
        extractSessionToken(socket.handshake.headers.cookie)
      );
      if (!freshUser) {
        socket.disconnect(true);
        return;
      }
      const allowed = await canUserAccessChat(freshUser, roomId);
      if (allowed) {
        socket.join(`room:${roomId}`);
      }
    });

    socket.on("room:read", async (roomId: string) => {
      if (typeof roomId !== "string") return;
      const allowed = await canUserAccessChat(user, roomId);
      if (!allowed) return;
      await prisma.chatMember
        .updateMany({
          where: { chatRoomId: roomId, userId: user.id },
          data: { lastReadAt: new Date() },
        })
        .catch(() => {});
    });

    socket.on("typing:start", async (roomId: string) => {
      if (typeof roomId !== "string") return;
      if (!socket.rooms.has(`room:${roomId}`)) return;
      socket.to(`room:${roomId}`).emit("typing:update", {
        roomId,
        userId: user.id,
        fullName: user.fullName,
        isTyping: true,
      });
    });

    socket.on("typing:stop", async (roomId: string) => {
      if (typeof roomId !== "string") return;
      if (!socket.rooms.has(`room:${roomId}`)) return;
      socket.to(`room:${roomId}`).emit("typing:update", {
        roomId,
        userId: user.id,
        fullName: user.fullName,
        isTyping: false,
      });
    });
  });

  httpServer.listen(port, hostname, () => {
    console.log(`> EDU CONNECT server running at http://localhost:${port}`);
  });
});
