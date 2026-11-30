import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { syncChatRoomForAssignment, syncStudentGroupMembership } from "../src/lib/chat-sync";

const prisma = new PrismaClient();

async function main() {
  console.log("EDU CONNECT demo ma'lumotlari yuklanmoqda...");

  const existingAdmin = await prisma.user.findUnique({ where: { username: "admin" } });
  if (existingAdmin) {
    console.log("Demo ma'lumotlar allaqachon mavjud. Seed o‘tkazib yuborildi.");
    return;
  }

  const adminPass = await bcrypt.hash("Admin123!", 12);
  const teacherPass = await bcrypt.hash("Teacher123!", 12);
  const studentPass = await bcrypt.hash("Student123!", 12);

  // 1. Super Admin
  const admin = await prisma.user.create({
    data: {
      username: "admin",
      email: "admin@educonnect.uz",
      passwordHash: adminPass,
      fullName: "Super Administrator",
      phone: "+998 90 100 00 01",
      role: "ADMIN",
      lastActiveAt: new Date(),
    },
  });

  // 2. Hierarchy: Institution -> Faculty -> Department -> Course -> 2 Groups
  const institution = await prisma.institution.create({
    data: {
      name: "Toshkent Axborot Texnologiyalari Universiteti",
      shortName: "TATU",
      type: "UNIVERSITY",
      address: "Toshkent sh., Amir Temur shoh ko‘chasi, 108-uy",
      description: "Axborot-kommunikatsiya texnologiyalari bo‘yicha yetakchi oliy ta'lim muassasasi",
    },
  });

  const faculty = await prisma.faculty.create({
    data: {
      name: "Dasturiy injiniring fakulteti",
      code: "DI",
      institutionId: institution.id,
      description: "Zamonaviy dasturiy ta'minot va axborot tizimlari fakulteti",
    },
  });

  const department = await prisma.department.create({
    data: {
      name: "Dasturiy injiniring",
      code: "60610600",
      facultyId: faculty.id,
      description: "Full-stack, ma'lumotlar bazasi va tizim arxitekturasi yo‘nalishi",
    },
  });

  const course2 = await prisma.course.create({
    data: {
      name: "2-kurs",
      level: 2,
      departmentId: department.id,
    },
  });

  const group309 = await prisma.group.create({
    data: {
      name: "309-guruh",
      academicYear: "2026-2027",
      courseId: course2.id,
    },
  });

  const group310 = await prisma.group.create({
    data: {
      name: "310-guruh",
      academicYear: "2026-2027",
      courseId: course2.id,
    },
  });

  // 3. 4 ta Fan
  const subjectsData = [
    { name: "Ma'lumotlar bazasi", code: "DB-201", description: "Relyatsion va NoSQL ma'lumotlar bazalari" },
    { name: "Veb-dasturlash", code: "WEB-202", description: "Zamonaviy frontend va backend texnologiyalari" },
    { name: "Algoritmlar va ma'lumotlar tuzilmalari", code: "ALG-203", description: "Samarali algoritmlar tahlili" },
    { name: "Kiberxavfsizlik asoslari", code: "SEC-204", description: "Axborot xavfsizligi va kriptografiya" },
  ];

  const subjects = [];
  for (const s of subjectsData) {
    subjects.push(
      await prisma.subject.create({
        data: { ...s, institutionId: institution.id },
      })
    );
  }

  // 4. 3 ta O'qituvchi
  const teachersInput = [
    {
      username: "aliyev",
      fullName: "Aliyev Alisher",
      email: "aliyev@educonnect.uz",
      employeeCode: "TCH-101",
      title: "Dotsent",
      specialization: "Ma'lumotlar bazasi va Bulutli tizimlar",
      canManageStudents: true,
    },
    {
      username: "karimova",
      fullName: "Karimova Dilnoza",
      email: "karimova@educonnect.uz",
      employeeCode: "TCH-102",
      title: "Katta o‘qituvchi",
      specialization: "Veb-dasturlash va UI/UX muhandisligi",
      canManageStudents: false,
    },
    {
      username: "rasulov",
      fullName: "Rasulov Bekzod",
      email: "rasulov@educonnect.uz",
      employeeCode: "TCH-103",
      title: "PhD, Katta o‘qituvchi",
      specialization: "Algoritmlar va Kiberxavfsizlik",
      canManageStudents: true,
    },
  ];

  const teachers = [];
  for (let idx = 0; idx < teachersInput.length; idx++) {
    const t = teachersInput[idx];
    const u = await prisma.user.create({
      data: {
        username: t.username,
        email: t.email,
        passwordHash: teacherPass,
        fullName: t.fullName,
        phone: `+998 90 200 00 0${idx + 1}`,
        role: "TEACHER",
        lastActiveAt: new Date(),
        teacher: {
          create: {
            employeeCode: t.employeeCode,
            title: t.title,
            specialization: t.specialization,
            canManageStudents: t.canManageStudents,
          },
        },
      },
      include: { teacher: true },
    });
    teachers.push(u);
  }

  // 5. 15 ta Talaba (8 ta 309-guruhga, 7 ta 310-guruhga)
  const studentNames = [
    "Azizbek Toshmatov",
    "Madina Xasanova",
    "Sardorbek Qodirov",
    "Zarina Umarova",
    "Jasur Rahimov",
    "Nilufar Abdullayeva",
    "Dostonbek Normatov",
    "Shahnoza Mirzayeva",
    "Boburjon Ismoilov",
    "Kamola Rustamova",
    "Oybek Yuldashev",
    "Sevinch Karimova",
    "Islombek Nematov",
    "Gulnoza Saidova",
    "Temurmalik Alimov",
  ];

  const createdStudents = [];
  for (let i = 0; i < studentNames.length; i++) {
    const idx = i + 1;
    const username = `talaba${idx}`;
    const targetGroup = i < 8 ? group309 : group310;

    const u = await prisma.user.create({
      data: {
        username,
        email: `${username}@educonnect.uz`,
        passwordHash: studentPass,
        fullName: studentNames[i],
        phone: `+998 93 300 00 ${idx.toString().padStart(2, "0")}`,
        role: "STUDENT",
        lastActiveAt: i < 6 ? new Date() : null,
        student: {
          create: {
            studentCode: `STU-2026-${idx.toString().padStart(3, "0")}`,
            enrollmentYear: 2025,
          },
        },
      },
      include: { student: true },
    });

    if (u.student) {
      await syncStudentGroupMembership(u.student.id, targetGroup.id);
      createdStudents.push({ user: u, group: targetGroup });
    }
  }

  // 6. Teacher Assignments -> Automatic Chat Rooms Creation!
  // 309-guruh gets all 4 subjects, 310-guruh gets 2 subjects (6 auto chat rooms total!)
  const assignmentPairs = [
    { group: group309, subject: subjects[0], teacher: teachers[0].teacher! },
    { group: group309, subject: subjects[1], teacher: teachers[1].teacher! },
    { group: group309, subject: subjects[2], teacher: teachers[2].teacher! },
    { group: group309, subject: subjects[3], teacher: teachers[2].teacher! },
    { group: group310, subject: subjects[0], teacher: teachers[0].teacher! },
    { group: group310, subject: subjects[1], teacher: teachers[1].teacher! },
  ];

  const chatRooms = [];
  for (const pair of assignmentPairs) {
    const assignment = await prisma.teacherAssignment.create({
      data: {
        groupId: pair.group.id,
        subjectId: pair.subject.id,
        teacherId: pair.teacher.id,
      },
    });
    const room = await syncChatRoomForAssignment(assignment.id);
    if (room) chatRooms.push(room);
  }

  // 7. Sample realistic messages in the first chat room ("309-guruh | Ma'lumotlar bazasi")
  if (chatRooms[0]) {
    const room = chatRooms[0];
    const sampleMsgs = [
      {
        senderId: teachers[0].id,
        content: "Assalomu alaykum, 309-guruh talabalari! Ma'lumotlar bazasi fani chatiga xush kelibsiz.",
      },
      {
        senderId: createdStudents[0].user.id,
        content: "Va alaykum assalom, ustoz! Bugungi laboratoriya topshirig‘i bo‘yicha savolim bor edi.",
      },
      {
        senderId: createdStudents[1].user.id,
        content: "ER-diagrammani chizishda bog‘lanish turlarini qaysi standartda topshiramiz?",
      },
      {
        senderId: teachers[0].id,
        content: "Crow's Foot (qarg‘a panjasi) notatsiyasida tayyorlab, rasm shaklida shu yerga yuborishingiz mumkin.",
      },
    ];

    for (const m of sampleMsgs) {
      await prisma.message.create({
        data: {
          chatRoomId: room.id,
          senderId: m.senderId,
          type: "TEXT",
          content: m.content,
        },
      });
    }
    await prisma.chatRoom.update({
      where: { id: room.id },
      data: { lastMessageAt: new Date() },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "SYSTEM_SEEDED",
      entityType: "SYSTEM",
      details: "Demo ma'lumotlar muvaffaqiyatli yaratildi (1 admin, 3 o‘qituvchi, 15 talaba, 2 guruh, 4 fan)",
    },
  });

  console.log("Seed muvaffaqiyatli yakunlandi!");
}

main()
  .catch((e) => {
    console.error("Seed xatosi:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
