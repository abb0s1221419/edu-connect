import { prisma } from "@/lib/prisma";
import { emitToRoom, emitToUser, syncUserSocketRooms } from "@/lib/realtime";
export { canUserAccessChat, canUserManageChat } from "@/lib/chat-access";

/**
 * Avtomatik chat xonasi yaratish va sinxronizatsiya qilish.
 * Guruh + Fan birikmasi uchun alohida chat xonasi yaratadi yoki yangilaydi,
 * biriktirilgan o'qituvchi hamda shu guruhning barcha faol talabalarini a'zo qiladi.
 */
export async function syncChatRoomForAssignment(assignmentId: string) {
  const assignment = await prisma.teacherAssignment.findUnique({
    where: { id: assignmentId },
    include: {
      teacher: { include: { user: true } },
      subject: true,
      group: {
        include: {
          course: {
            include: {
              department: {
                include: {
                  faculty: {
                    include: { institution: true },
                  },
                },
              },
            },
          },
          studentAssignments: {
            where: { isActive: true },
            include: {
              student: { include: { user: true } },
            },
          },
        },
      },
    },
  });

  if (!assignment) return null;

  const defaultName = `${assignment.group.name} | ${assignment.subject.name}`;
  const defaultDesc = `${assignment.group.course.department.faculty.institution.name} • ${assignment.group.course.department.faculty.name} • ${assignment.group.course.department.name} • ${assignment.group.course.name} • O‘qituvchi: ${assignment.teacher.user.fullName}`;

  let chatRoom = await prisma.chatRoom.findUnique({
    where: {
      groupId_subjectId: {
        groupId: assignment.groupId,
        subjectId: assignment.subjectId,
      },
    },
  });

  const previousTeacherId = chatRoom?.teacherId;

  if (!chatRoom) {
    chatRoom = await prisma.chatRoom.create({
      data: {
        name: defaultName,
        description: defaultDesc,
        groupId: assignment.groupId,
        subjectId: assignment.subjectId,
        teacherId: assignment.teacherId,
        teacherAssignmentId: assignment.id,
        lastMessageAt: new Date(),
      },
    });
  } else {
    chatRoom = await prisma.chatRoom.update({
      where: { id: chatRoom.id },
      data: {
        name: chatRoom.isCustomTitle ? chatRoom.name : defaultName,
        description: defaultDesc,
        teacherId: assignment.teacherId,
        teacherAssignmentId: assignment.id,
        isArchived: false,
      },
    });
  }

  // Remove previous teacher membership if teacher changed
  if (previousTeacherId && previousTeacherId !== assignment.teacherId) {
    const oldTeacher = await prisma.teacher.findUnique({
      where: { id: previousTeacherId },
      select: { userId: true },
    });
    if (oldTeacher) {
      await prisma.chatMember.deleteMany({
        where: {
          chatRoomId: chatRoom.id,
          userId: oldTeacher.userId,
          memberRole: "TEACHER",
        },
      });
      await refreshUserSockets(oldTeacher.userId);
    }
  }

  // Upsert new teacher member
  await prisma.chatMember.upsert({
    where: {
      chatRoomId_userId: {
        chatRoomId: chatRoom.id,
        userId: assignment.teacher.userId,
      },
    },
    create: {
      chatRoomId: chatRoom.id,
      userId: assignment.teacher.userId,
      memberRole: "TEACHER",
      canManage: true,
    },
    update: {
      memberRole: "TEACHER",
      canManage: true,
    },
  });

  // Ensure all active students in the group are members
  const activeStudentUserIds = assignment.group.studentAssignments.map((sa) => sa.student.userId);
  for (const userId of activeStudentUserIds) {
    await prisma.chatMember.upsert({
      where: {
        chatRoomId_userId: {
          chatRoomId: chatRoom.id,
          userId,
        },
      },
      create: {
        chatRoomId: chatRoom.id,
        userId,
        memberRole: "STUDENT",
        canManage: false,
      },
      update: {
        memberRole: "STUDENT",
        canManage: false,
      },
    });
  }

  // Remove any stale student members no longer in the group
  await prisma.chatMember.deleteMany({
    where: {
      chatRoomId: chatRoom.id,
      memberRole: "STUDENT",
      userId: { notIn: activeStudentUserIds },
    },
  });

  // Create welcome or teacher-updated system message if empty or teacher changed
  const messageCount = await prisma.message.count({ where: { chatRoomId: chatRoom.id } });
  if (messageCount === 0) {
    await prisma.message.create({
      data: {
        chatRoomId: chatRoom.id,
        senderId: assignment.teacher.userId,
        type: "SYSTEM",
        content: `«${chatRoom.name}» chat xonasi avtomatik yaratildi. O‘qituvchi: ${assignment.teacher.user.fullName}.`,
      },
    });
  } else if (previousTeacherId && previousTeacherId !== assignment.teacherId) {
    const sysMsg = await prisma.message.create({
      data: {
        chatRoomId: chatRoom.id,
        senderId: assignment.teacher.userId,
        type: "SYSTEM",
        content: `Fan o‘qituvchisi yangilandi: ${assignment.teacher.user.fullName}.`,
      },
      include: {
        sender: { select: { id: true, fullName: true, avatarUrl: true, role: true } },
        attachments: true,
      },
    });
    emitToRoom(chatRoom.id, "message:new", sysMsg);
  }

  // Refresh sockets & notify
  await refreshUserSockets(assignment.teacher.userId);
  for (const uid of activeStudentUserIds) {
    await refreshUserSockets(uid);
  }

  return chatRoom;
}

/**
 * Talabani boshqa guruhga o'tkazganda yoki guruhga biriktirganda
 * eski guruh chatlaridan chiqarish va yangi guruh chatlariga qo'shish.
 */
export async function syncStudentGroupMembership(studentId: string, newGroupId: string | null) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { user: true },
  });
  if (!student) return;

  // Deactivate previous active assignments other than newGroupId
  await prisma.studentGroupAssignment.updateMany({
    where: {
      studentId,
      isActive: true,
      ...(newGroupId ? { groupId: { not: newGroupId } } : {}),
    },
    data: {
      isActive: false,
      unassignedAt: new Date(),
    },
  });

  if (newGroupId) {
    await prisma.studentGroupAssignment.upsert({
      where: {
        studentId_groupId: {
          studentId,
          groupId: newGroupId,
        },
      },
      create: {
        studentId,
        groupId: newGroupId,
        isActive: true,
      },
      update: {
        isActive: true,
        unassignedAt: null,
      },
    });
  }

  // Remove student from all chat rooms NOT belonging to newGroupId
  await prisma.chatMember.deleteMany({
    where: {
      userId: student.userId,
      memberRole: "STUDENT",
      ...(newGroupId ? { chatRoom: { groupId: { not: newGroupId } } } : {}),
    },
  });

  if (newGroupId) {
    const groupRooms = await prisma.chatRoom.findMany({
      where: { groupId: newGroupId, isArchived: false },
      select: { id: true, name: true },
    });

    for (const room of groupRooms) {
      await prisma.chatMember.upsert({
        where: {
          chatRoomId_userId: {
            chatRoomId: room.id,
            userId: student.userId,
          },
        },
        create: {
          chatRoomId: room.id,
          userId: student.userId,
          memberRole: "STUDENT",
          canManage: false,
        },
        update: {
          memberRole: "STUDENT",
          canManage: false,
        },
      });
    }

    if (groupRooms.length > 0) {
      await prisma.notification.create({
        data: {
          userId: student.userId,
          title: "Yangi guruh chatlariga qo‘shildingiz",
          body: `Siz ${groupRooms.length} ta fan chat xonasiga biriktirildingiz.`,
          type: "CHAT_ADDED",
          linkUrl: `/student/chats`,
        },
      });
      emitToUser(student.userId, "notification:new", {
        title: "Yangi guruh chatlariga qo‘shildingiz",
      });
    }
  }

  await refreshUserSockets(student.userId);
}

export async function refreshUserSockets(userId: string) {
  const memberships = await prisma.chatMember.findMany({
    where: { userId, chatRoom: { isArchived: false } },
    select: { chatRoomId: true },
  });
  await syncUserSocketRooms(
    userId,
    memberships.map((m) => m.chatRoomId)
  );
}
