"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import {
  ArrowLeft,
  Check,
  Edit3,
  Image as ImageIcon,
  Info,
  Loader2,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  Trash2,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { Avatar, Badge, Button, Input, Modal, Textarea } from "@/components/ui/Primitives";
import { cn, formatDateUz, formatTimeUz, ROLE_LABELS } from "@/lib/utils";
import type { AuthenticatedUser } from "@/lib/auth";

interface ChatRoomSummary {
  id: string;
  name: string;
  description: string | null;
  subject: { id: string; name: string; code: string | null };
  group: {
    id: string;
    name: string;
    course: {
      name: string;
      department: {
        name: string;
        faculty: {
          name: string;
          institution: { name: string };
        };
      };
    };
  };
  teacher: {
    id: string;
    userId: string;
    fullName: string;
    avatarUrl: string | null;
    title: string | null;
  } | null;
  memberCount: number;
  unreadCount: number;
  canManage: boolean;
  lastMessage: {
    id: string;
    type: string;
    content: string | null;
    senderName: string;
    createdAt: string;
  } | null;
}

interface ChatMemberItem {
  id: string;
  memberRole: string;
  canManage: boolean;
  user: {
    id: string;
    fullName: string;
    username: string;
    avatarUrl: string | null;
    role: string;
    lastActiveAt: string | null;
    student?: { id: string; studentCode: string } | null;
    teacher?: { id: string; title: string | null } | null;
  };
}

interface ChatMessageItem {
  id: string;
  chatRoomId: string;
  senderId: string;
  type: "TEXT" | "IMAGE" | "SYSTEM";
  content: string | null;
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: string;
  sender: {
    id: string;
    fullName: string;
    username: string;
    avatarUrl: string | null;
    role: string;
  };
  attachments: {
    id: string;
    fileUrl: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
  }[];
}

interface RoomDetails {
  id: string;
  name: string;
  description: string | null;
  canManage: boolean;
  canManageStudents: boolean;
  group: ChatRoomSummary["group"];
  subject: ChatRoomSummary["subject"];
  members: ChatMemberItem[];
}

export function ChatWorkspace({
  currentUser,
  initialRoomId,
  basePath,
}: {
  currentUser: AuthenticatedUser;
  initialRoomId?: string;
  basePath: string; // e.g., "/student/chats", "/teacher/chats", "/admin/chats"
}) {
  const [rooms, setRooms] = useState<ChatRoomSummary[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(initialRoomId || null);
  const [roomDetails, setRoomDetails] = useState<RoomDetails | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);

  // Composer state
  const [textInput, setTextInput] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<{
    fileUrl: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
  } | null>(null);

  // Edit message state
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  // Edit room settings modal
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editRoomName, setEditRoomName] = useState("");
  const [editRoomDesc, setEditRoomDesc] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  // Lightbox image preview
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Typing users
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});

  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedRoomIdRef = useRef<string | null>(selectedRoomId);
  selectedRoomIdRef.current = selectedRoomId;

  const scrollToBottom = (smooth = true) => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
    }, 40);
  };

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch("/api/chats", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRooms(data.rooms || []);
        if (!selectedRoomIdRef.current && !initialRoomId && data.rooms?.length > 0) {
          // On desktop, auto-select first room if none chosen
          if (typeof window !== "undefined" && window.innerWidth >= 768) {
            setSelectedRoomId(data.rooms[0].id);
          }
        }
      }
    } finally {
      setLoadingRooms(false);
    }
  }, [initialRoomId]);

  const fetchRoomData = useCallback(async (roomId: string) => {
    setLoadingMessages(true);
    setAccessError(null);
    try {
      const [metaRes, msgRes] = await Promise.all([
        fetch(`/api/chats/${roomId}`, { cache: "no-store" }),
        fetch(`/api/chats/${roomId}/messages`, { cache: "no-store" }),
      ]);

      if (!metaRes.ok || !msgRes.ok) {
        const errData = await metaRes.json().catch(() => ({}));
        setAccessError(
          errData.error || "Sizda ushbu chat xonasiga kirish ruxsati mavjud emas."
        );
        setRoomDetails(null);
        setMessages([]);
        return;
      }

      const metaData = await metaRes.json();
      const msgData = await msgRes.json();
      setRoomDetails(metaData.room);
      setMessages(msgData.messages || []);

      // Reset unread count locally for this room
      setRooms((prev) =>
        prev.map((r) => (r.id === roomId ? { ...r, unreadCount: 0 } : r))
      );

      socketRef.current?.emit("room:join", roomId);
      socketRef.current?.emit("room:read", roomId);
      scrollToBottom(false);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    if (selectedRoomId) {
      fetchRoomData(selectedRoomId);
    }
  }, [selectedRoomId, fetchRoomData]);

  // Socket.IO Real-time Connection
  useEffect(() => {
    const socket = io({
      path: "/api/socket/io",
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("message:new", (msg: ChatMessageItem) => {
      if (msg.chatRoomId === selectedRoomIdRef.current) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        socket.emit("room:read", msg.chatRoomId);
        scrollToBottom(true);
      }
      setRooms((prev) =>
        prev
          .map((r) => {
            if (r.id !== msg.chatRoomId) return r;
            const isCurrent = msg.chatRoomId === selectedRoomIdRef.current;
            return {
              ...r,
              unreadCount:
                isCurrent || msg.senderId === currentUser.id
                  ? 0
                  : r.unreadCount + 1,
              lastMessage: {
                id: msg.id,
                type: msg.type,
                content:
                  msg.type === "IMAGE" && !msg.content ? "📷 Rasm" : msg.content,
                senderName: msg.sender.fullName,
                createdAt: msg.createdAt,
              },
            };
          })
          .sort((a, b) => {
            const ta = a.lastMessage?.createdAt
              ? new Date(a.lastMessage.createdAt).getTime()
              : 0;
            const tb = b.lastMessage?.createdAt
              ? new Date(b.lastMessage.createdAt).getTime()
              : 0;
            return tb - ta;
          })
      );
    });

    socket.on("message:updated", (updated: ChatMessageItem) => {
      if (updated.chatRoomId === selectedRoomIdRef.current) {
        setMessages((prev) =>
          prev.map((m) => (m.id === updated.id ? updated : m))
        );
      }
    });

    socket.on("message:deleted", (payload: { id: string; chatRoomId: string }) => {
      if (payload.chatRoomId === selectedRoomIdRef.current) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === payload.id
              ? {
                  ...m,
                  isDeleted: true,
                  content: "Ushbu xabar o‘chirildi",
                  attachments: [],
                }
              : m
          )
        );
      }
    });

    socket.on(
      "room:updated",
      (payload: { roomId: string; name: string; description: string | null }) => {
        setRooms((prev) =>
          prev.map((r) =>
            r.id === payload.roomId
              ? { ...r, name: payload.name, description: payload.description }
              : r
          )
        );
        if (payload.roomId === selectedRoomIdRef.current) {
          setRoomDetails((prev) =>
            prev
              ? { ...prev, name: payload.name, description: payload.description }
              : prev
          );
        }
      }
    );

    socket.on(
      "typing:update",
      (payload: { roomId: string; userId: string; fullName: string; isTyping: boolean }) => {
        if (payload.roomId !== selectedRoomIdRef.current) return;
        setTypingUsers((prev) => {
          const next = { ...prev };
          if (payload.isTyping) {
            next[payload.userId] = payload.fullName;
          } else {
            delete next[payload.userId];
          }
          return next;
        });
      }
    );

    return () => {
      socket.disconnect();
    };
  }, [currentUser.id]);

  const handleSelectRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    setTypingUsers({});
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `${basePath}/${roomId}`);
    }
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Rasm yuklashda xato");
      } else {
        setPendingAttachment({
          fileUrl: data.fileUrl,
          fileName: data.originalName,
          mimeType: data.mimeType,
          fileSize: data.fileSize,
        });
      }
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedRoomId || sending) return;
    const trimmed = textInput.trim();
    if (!trimmed && !pendingAttachment) return;

    setSending(true);
    socketRef.current?.emit("typing:stop", selectedRoomId);

    try {
      const res = await fetch(`/api/chats/${selectedRoomId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: pendingAttachment ? "IMAGE" : "TEXT",
          content: trimmed || undefined,
          attachment: pendingAttachment || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Xabar yuborilmadi");
      } else {
        setTextInput("");
        setPendingAttachment(null);
        // Optimistic fallback if socket hasn't delivered yet
        setMessages((prev) =>
          prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]
        );
        scrollToBottom(true);
      }
    } finally {
      setSending(false);
    }
  };

  const handleSaveEditMessage = async (messageId: string) => {
    if (!selectedRoomId || !editingText.trim()) return;
    const res = await fetch(`/api/chats/${selectedRoomId}/messages/${messageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editingText.trim() }),
    });
    if (res.ok) {
      setEditingMessageId(null);
      setEditingText("");
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!selectedRoomId) return;
    if (!confirm("Ushbu xabarni o‘chirmoqchimisiz?")) return;
    await fetch(`/api/chats/${selectedRoomId}/messages/${messageId}`, {
      method: "DELETE",
    });
  };

  const handleSaveRoomSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoomId) return;
    setSavingSettings(true);
    try {
      const res = await fetch(`/api/chats/${selectedRoomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editRoomName,
          description: editRoomDesc,
        }),
      });
      if (res.ok) {
        setSettingsOpen(false);
        fetchRoomData(selectedRoomId);
      } else {
        const d = await res.json();
        alert(d.error || "Saqlashda xato");
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRemoveMember = async (memberUserId: string, fullName: string) => {
    if (!selectedRoomId) return;
    if (!confirm(`${fullName} ni ushbu chat xonasidan chiqarmoqchimisiz?`)) return;
    const res = await fetch(`/api/chats/${selectedRoomId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ removeMemberUserId: memberUserId }),
    });
    if (res.ok) {
      fetchRoomData(selectedRoomId);
    }
  };

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.subject.name.toLowerCase().includes(q) ||
        r.group.name.toLowerCase().includes(q) ||
        r.teacher?.fullName.toLowerCase().includes(q)
    );
  }, [rooms, searchQuery]);

  const typingText = useMemo(() => {
    const names = Object.values(typingUsers);
    if (names.length === 0) return null;
    if (names.length === 1) return `${names[0]} yozmoqda...`;
    return `${names.slice(0, 2).join(", ")} yozmoqda...`;
  }, [typingUsers]);

  return (
    <div className="flex h-full overflow-hidden bg-white dark:bg-slate-950">
      {/* Left Pane: Chat Rooms List */}
      <div
        className={cn(
          "flex w-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:w-80 lg:w-96",
          selectedRoomId ? "hidden md:flex" : "flex"
        )}
      >
        <div className="border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Chat xonalari
            </h2>
            <Badge variant="blue">{rooms.length} ta</Badge>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Guruh, fan yoki o‘qituvchi..."
              className="h-9 pl-9 text-xs bg-slate-50 dark:bg-slate-800/70"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100/80 dark:divide-slate-800/70">
          {loadingRooms ? (
            <div className="flex items-center justify-center py-12 text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <MessageSquare className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Chat xonalari topilmadi
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Sizga biriktirilgan guruh va fan chatlari shu yerda ko‘rinadi.
              </p>
            </div>
          ) : (
            filteredRooms.map((room) => {
              const active = room.id === selectedRoomId;
              return (
                <button
                  key={room.id}
                  onClick={() => handleSelectRoom(room.id)}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors",
                    active
                      ? "bg-brand-50/90 dark:bg-brand-950/40"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold",
                      active
                        ? "bg-brand-600 text-white shadow-sm"
                        : "bg-brand-100 text-brand-700 dark:bg-slate-800 dark:text-brand-300"
                    )}
                  >
                    {room.group.name.slice(0, 3)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {room.name}
                      </span>
                      {room.lastMessage && (
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatTimeUz(room.lastMessage.createdAt)}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {room.lastMessage
                          ? `${room.lastMessage.senderName}: ${room.lastMessage.content}`
                          : room.teacher
                          ? `O‘qituvchi: ${room.teacher.fullName}`
                          : "Xabarlar yo‘q"}
                      </p>
                      {room.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-bold text-white">
                          {room.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Center Pane: Active Chat Conversation */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col bg-slate-50/60 dark:bg-slate-950",
          !selectedRoomId ? "hidden md:flex" : "flex"
        )}
      >
        {!selectedRoomId ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <MessageSquare className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Suhbatni boshlash uchun chatni tanlang
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Chap tarafdagi ro‘yxatdan o‘zingizga tegishli fan chat xonasini oching.
            </p>
          </div>
        ) : accessError ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 text-rose-600 dark:bg-rose-950/50">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Kirish taqiqlangan
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {accessError}
            </p>
            <Button
              variant="outline"
              className="mt-5 md:hidden"
              onClick={() => setSelectedRoomId(null)}
            >
              Ro‘yxatga qaytish
            </Button>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={() => setSelectedRoomId(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-xs font-bold text-white">
                  {roomDetails?.group.name.slice(0, 3) || "CH"}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                    {roomDetails?.name || "Yuklanmoqda..."}
                  </h3>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {typingText ? (
                      <span className="font-medium text-brand-600 dark:text-brand-400">
                        {typingText}
                      </span>
                    ) : (
                      `${roomDetails?.members.length || 0} ta a'zo • ${
                        roomDetails?.group.course.department.faculty.institution.name || ""
                      }`
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {roomDetails?.canManage && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditRoomName(roomDetails.name);
                      setEditRoomDesc(roomDetails.description || "");
                      setSettingsOpen(true);
                    }}
                  >
                    <Settings2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Sozlamalar</span>
                  </Button>
                )}
                <Button
                  variant={showInfoDrawer ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setShowInfoDrawer((p) => !p)}
                >
                  <Info className="h-4 w-4" />
                  <span className="hidden sm:inline">A&apos;zolar</span>
                </Button>
              </div>
            </div>

            {/* Message Feed */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
              {loadingMessages ? (
                <div className="flex h-full items-center justify-center text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
                  <p className="text-sm">Hozircha xabarlar yo‘q. Birinchi xabarni yuboring!</p>
                </div>
              ) : (
                messages.map((msg, index) => {
                  const prev = index > 0 ? messages[index - 1] : null;
                  const showDateDivider =
                    !prev ||
                    new Date(prev.createdAt).toDateString() !==
                      new Date(msg.createdAt).toDateString();

                  if (msg.type === "SYSTEM") {
                    return (
                      <React.Fragment key={msg.id}>
                        {showDateDivider && (
                          <div className="my-3 flex justify-center">
                            <span className="rounded-full bg-slate-200/70 px-3 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                              {formatDateUz(msg.createdAt)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-center py-1">
                          <span className="rounded-xl bg-brand-50/90 px-3.5 py-1.5 text-center text-xs text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
                            {msg.content}
                          </span>
                        </div>
                      </React.Fragment>
                    );
                  }

                  const isMine = msg.senderId === currentUser.id;
                  const canModify =
                    !msg.isDeleted && (isMine || Boolean(roomDetails?.canManage));

                  return (
                    <React.Fragment key={msg.id}>
                      {showDateDivider && (
                        <div className="my-3 flex justify-center">
                          <span className="rounded-full bg-slate-200/70 px-3 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            {formatDateUz(msg.createdAt)}
                          </span>
                        </div>
                      )}
                      <div
                        className={cn(
                          "group flex items-end gap-2.5",
                          isMine ? "justify-end" : "justify-start"
                        )}
                      >
                        {!isMine && (
                          <Avatar
                            name={msg.sender.fullName}
                            src={msg.sender.avatarUrl}
                            size="sm"
                            className="mb-1"
                          />
                        )}

                        <div
                          className={cn(
                            "relative max-w-[80%] rounded-2xl px-3.5 py-2.5 shadow-xs sm:max-w-[68%]",
                            msg.isDeleted
                              ? "border border-slate-200 bg-slate-100 text-slate-400 italic dark:border-slate-800 dark:bg-slate-900"
                              : isMine
                              ? "rounded-br-md bg-brand-600 text-white"
                              : "rounded-bl-md border border-slate-200/80 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                          )}
                        >
                          {!isMine && !msg.isDeleted && (
                            <div className="mb-1 flex items-center gap-2">
                              <span className="text-xs font-semibold text-brand-700 dark:text-brand-400">
                                {msg.sender.fullName}
                              </span>
                              {msg.sender.role !== "STUDENT" && (
                                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                  {ROLE_LABELS[msg.sender.role]}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Attachments (Images) */}
                          {!msg.isDeleted && msg.attachments.length > 0 && (
                            <div className="mb-1.5 space-y-1.5">
                              {msg.attachments.map((att) => (
                                <button
                                  key={att.id}
                                  type="button"
                                  onClick={() => setLightboxUrl(att.fileUrl)}
                                  className="block overflow-hidden rounded-xl border border-black/10"
                                >
                                  <img
                                    src={att.fileUrl}
                                    alt={att.fileName}
                                    className="max-h-72 w-auto rounded-xl object-cover transition-transform hover:scale-[1.01]"
                                  />
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Text or Edit mode */}
                          {editingMessageId === msg.id ? (
                            <div className="space-y-2">
                              <Input
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                className="h-8 bg-white text-slate-900 text-xs"
                              />
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingMessageId(null)}
                                  className="rounded px-2 py-0.5 text-[11px] bg-black/15"
                                >
                                  Bekor
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditMessage(msg.id)}
                                  className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] bg-emerald-500 text-white"
                                >
                                  <Check className="h-3 w-3" /> Saqlash
                                </button>
                              </div>
                            </div>
                          ) : (
                            msg.content && (
                              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                                {msg.content}
                              </p>
                            )
                          )}

                          <div
                            className={cn(
                              "mt-1 flex items-center justify-end gap-1.5 text-[10px]",
                              msg.isDeleted
                                ? "text-slate-400"
                                : isMine
                                ? "text-blue-100"
                                : "text-slate-400"
                            )}
                          >
                            {msg.isEdited && !msg.isDeleted && <span>(tahrirlandi)</span>}
                            <span>{formatTimeUz(msg.createdAt)}</span>
                          </div>

                          {/* Quick edit/delete actions on hover */}
                          {canModify && editingMessageId !== msg.id && (
                            <div
                              className={cn(
                                "absolute top-1 hidden gap-1 rounded-lg border border-slate-200 bg-white p-0.5 shadow-md group-hover:flex dark:border-slate-700 dark:bg-slate-800",
                                isMine ? "-left-16" : "-right-16"
                              )}
                            >
                              {msg.type === "TEXT" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMessageId(msg.id);
                                    setEditingText(msg.content || "");
                                  }}
                                  className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-700"
                                  title="Tahrirlash"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                                title="O‘chirish"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer Bar */}
            <div className="shrink-0 border-t border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:px-5">
              {pendingAttachment && (
                <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-2 dark:border-brand-900/50 dark:bg-brand-950/40">
                  <img
                    src={pendingAttachment.fileUrl}
                    alt="Yuklangan rasm"
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                      {pendingAttachment.fileName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {(pendingAttachment.fileSize / 1024).toFixed(1)} KB • Yuborishga tayyor
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingAttachment(null)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={handleImageSelect}
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                  title="Rasm yuborish"
                >
                  {uploadingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImageIcon className="h-5 w-5" />
                  )}
                </button>

                <Input
                  value={textInput}
                  onChange={(e) => {
                    setTextInput(e.target.value);
                    if (selectedRoomId) {
                      socketRef.current?.emit(
                        e.target.value.trim() ? "typing:start" : "typing:stop",
                        selectedRoomId
                      );
                    }
                  }}
                  placeholder="Xabar yozing..."
                  className="flex-1 bg-slate-50 dark:bg-slate-800/70"
                />

                <Button
                  type="submit"
                  disabled={sending || (!textInput.trim() && !pendingAttachment)}
                  className="h-10 px-4"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span className="hidden sm:inline">Yuborish</span>
                    </>
                  )}
                </Button>
              </form>
            </div>
          </>
        )}
      </div>

      {/* Right Pane: Members & Room Info Drawer */}
      {showInfoDrawer && roomDetails && (
        <aside className="flex w-72 shrink-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4 dark:border-slate-800">
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Xona ma&apos;lumotlari
            </span>
            <button
              onClick={() => setShowInfoDrawer(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            <div className="rounded-2xl bg-brand-50/70 p-3.5 dark:bg-brand-950/30">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {roomDetails.name}
              </div>
              {roomDetails.description && (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {roomDetails.description}
                </p>
              )}
              <div className="mt-3 space-y-1 border-t border-brand-200/60 pt-2.5 text-[11px] text-slate-600 dark:border-brand-900/50 dark:text-slate-400">
                <div>Muassasa: {roomDetails.group.course.department.faculty.institution.name}</div>
                <div>Fakultet: {roomDetails.group.course.department.faculty.name}</div>
                <div>Yo‘nalish: {roomDetails.group.course.department.name}</div>
                <div>Kurs: {roomDetails.group.course.name}</div>
                <div>Guruh: {roomDetails.group.name}</div>
                <div>Fan: {roomDetails.subject.name}</div>
              </div>
            </div>

            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Users className="h-3.5 w-3.5" /> A&apos;zolar ({roomDetails.members.length})
                </span>
              </div>
              <div className="space-y-2">
                {roomDetails.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={m.user.fullName} src={m.user.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {m.user.fullName}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <span>{ROLE_LABELS[m.user.role]}</span>
                          {m.user.student?.studentCode && (
                            <span>• {m.user.student.studentCode}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {roomDetails.canManageStudents &&
                      m.memberRole === "STUDENT" &&
                      m.user.id !== currentUser.id && (
                        <button
                          onClick={() => handleRemoveMember(m.user.id, m.user.fullName)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Chatdan chiqarish"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </button>
                      )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Room Settings Modal (Teacher & Admin only) */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Chat xonasi sozlamalari"
        subtitle="Chat nomi va tavsifini yangilang"
      >
        <form onSubmit={handleSaveRoomSettings} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Chat nomi</label>
            <Input
              value={editRoomName}
              onChange={(e) => setEditRoomName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Tavsif</label>
            <Textarea
              rows={3}
              value={editRoomDesc}
              onChange={(e) => setEditRoomDesc(e.target.value)}
              placeholder="Fan va guruh chat xonasi haqida qisqacha..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSettingsOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={savingSettings}>
              {savingSettings ? "Saqlanmoqda..." : "Saqlash"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Image Lightbox Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Kattalashtirilgan rasm"
            className="max-h-[90vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
