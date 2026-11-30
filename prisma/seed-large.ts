import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

function cuid() {
  return "c" + crypto.randomBytes(11).toString("hex");
}

const FIRST_NAMES_MALE = [
  "Azizbek", "Sardorbek", "Jasur", "Dostonbek", "Boburjon", "Oybek", "Islombek",
  "Temurmalik", "Javohir", "Shahzod", "Ulug‘bek", "Farruh", "Alisher", "Bekzod",
  "Dilshod", "Sherzod", "Nodirbek", "Rustam", "Kamron", "Akmal", "Otabek", "Sanjar",
  "Muhammad", "Abdulloh", "Umidjon", "Zafar", "Ravshan", "Firdavs", "Ibrohim", "Suhrob",
];

const FIRST_NAMES_FEMALE = [
  "Madina", "Zarina", "Nilufar", "Shahnoza", "Kamola", "Sevinch", "Gulnoza",
  "Dilnoza", "Mohira", "Malika", "Nigora", "Feruza", "Dildora", "Laylo",
  "Ruxshona", "Ziyoda", "Munisa", "Shahlo", "Umida", "Shirin", "Asal", "Charos",
  "Guzal", "Sabina", "Nargiza", "Zuhra", "Omina", "Farangiz", "Rayhona", "Marjona",
];

const LAST_NAMES_BASE = [
  "Toshmatov", "Xasanov", "Qodirov", "Umarov", "Rahimov", "Abdullayev", "Normatov",
  "Mirzayev", "Ismoilov", "Rustamov", "Yuldashev", "Karimov", "Nematov", "Saidov",
  "Alimov", "Rasulov", "Sultonov", "Tursunov", "Mahmudov", "Soliyev", "Ergashev",
  "Xolmatov", "Yo‘ldoshev", "Baxtiyorov", "Jumaniyozov", "Kamilov", "Fayzullayev",
  "Sattorov", "To‘xtayev", "Ortiqov", "Mamatqulov", "Zokirov", "G‘aniyev", "Qurbonov",
  "Nosirov", "Sobirov", "Muxtorov", "Sharipov", "Bozorov", "Halimov",
];

function makeUzName(index: number): string {
  const isFemale = index % 2 === 1;
  const first = isFemale
    ? FIRST_NAMES_FEMALE[index % FIRST_NAMES_FEMALE.length]
    : FIRST_NAMES_MALE[index % FIRST_NAMES_MALE.length];
  const lastBase = LAST_NAMES_BASE[(Math.floor(index / 7) + index) % LAST_NAMES_BASE.length];
  const last = isFemale ? `${lastBase}a` : lastBase;
  return `${first} ${last}`;
}

const FACULTIES_DATA = [
  {
    name: "Dasturiy injiniring fakulteti",
    code: "DI",
    departments: [
      { name: "Dasturiy injiniring", code: "DI-01" },
      { name: "Veb va mobil tizimlar", code: "DI-02" },
      { name: "Ma'lumotlar bazasi texnologiyalari", code: "DI-03" },
      { name: "Algoritmik dasturlash", code: "DI-04" },
      { name: "O‘yinlar va kompyuter grafikasi", code: "DI-05" },
      { name: "DevOps va bulutli tizimlar", code: "DI-06" },
    ],
  },
  {
    name: "Kompyuter injiniringi fakulteti",
    code: "KI",
    departments: [
      { name: "Kompyuter tizimlari va tarmoqlari", code: "KI-01" },
      { name: "Mikroprotsessorlar va IoT", code: "KI-02" },
      { name: "Operatsion tizimlar arxitekturasi", code: "KI-03" },
      { name: "O‘rnatilgan tizimlar (Embedded)", code: "KI-04" },
      { name: "Robototexnika va mexatronika", code: "KI-05" },
      { name: "Apparat ta'minoti muhandisligi", code: "KI-06" },
    ],
  },
  {
    name: "Kiberxavfsizlik fakulteti",
    code: "KX",
    departments: [
      { name: "Axborot xavfsizligi", code: "KX-01" },
      { name: "Kriptografiya va kriptotahlil", code: "KX-02" },
      { name: "Tarmoq va bulut xavfsizligi", code: "KX-03" },
      { name: "Kiberjinoyatchilikka qarshi kurash", code: "KX-04" },
      { name: "Axborot tizimlari auditi", code: "KX-05" },
      { name: "Raqamli kriminalistika", code: "KX-06" },
    ],
  },
  {
    name: "Telekommunikatsiya texnologiyalari fakulteti",
    code: "TT",
    departments: [
      { name: "Mobil aloqa tizimlari", code: "TT-01" },
      { name: "Optik tolali aloqa tarmoqlari", code: "TT-02" },
      { name: "Radioaloqa va televideniye", code: "TT-03" },
      { name: "Sun'iy yo‘ldosh aloqa tizimlari", code: "TT-04" },
      { name: "5G va keyingi avlod tarmoqlari", code: "TT-05" },
      { name: "Signallarni raqamli qayta ishlash", code: "TT-06" },
    ],
  },
  {
    name: "Sun'iy intellekt va raqamli iqtisodiyot fakulteti",
    code: "SI",
    departments: [
      { name: "Sun'iy intellekt tizimlari", code: "SI-01" },
      { name: "Mashinaviy o‘qitish (ML)", code: "SI-02" },
      { name: "Katta ma'lumotlar tahlili (Big Data)", code: "SI-03" },
      { name: "Kompyuter ko‘rishi va NLP", code: "SI-04" },
      { name: "Raqamli iqtisodiyot", code: "SI-05" },
      { name: "Biznes tahlil va FinTech", code: "SI-06" },
    ],
  },
];

const SUBJECT_NAMES = [
  "Ma'lumotlar bazasi",
  "Veb-dasturlash",
  "Algoritmlar va ma'lumotlar tuzilmalari",
  "Kiberxavfsizlik asoslari",
  "Obyektga yo‘naltirilgan dasturlash",
  "Operatsion tizimlar",
  "Kompyuter tarmoqlari",
  "Sun'iy intellekt asoslari",
  "Mashinaviy o‘qitish",
  "Dasturiy ta'minot arxitekturasi",
  "Mobil ilovalar ishlab chiqish",
  "Bulutli hisoblash texnologiyalari",
  "Kriptografiya",
  "Linux tizim administratsiyasi",
  "DevOps va CI/CD amaliyoti",
  "Diskret matematika",
  "Chiziqli algebra",
  "Ehtimollar nazariyasi va statistika",
  "Python dasturlash tili",
  "Java Enterprise dasturlash",
  "TypeScript va React asoslari",
  "Ma'lumotlar tahlili (Data Science)",
  "Raqamli mantiq va mikrosxemalar",
  "IoT va aqlli tizimlar",
  "Tarmoq xavfsizligi protokollari",
  "Axborot tizimlari auditi",
  "Optik aloqa tizimlari",
  "5G mobil tarmoqlari",
  "Signallarni qayta ishlash",
  "Raqamli iqtisodiyot asoslari",
  "UI/UX dizayn tamoyillari",
  "Testing va sifat nazorati (QA)",
  "Mikroservislar arxitekturasi",
  "Distributed Systems",
  "SQL va NoSQL tizimlari",
  "Katta ma'lumotlar (Big Data)",
  "Kompyuter grafikasi",
  "Robototexnika asoslari",
  "O‘rnatilgan tizimlar dasturlash",
  "Axborot nazariyasi",
  "Parallel hisoblashlar",
  "Kompilyatorlar nazariyasi",
  "Tizimli tahlil",
  "IT loyihalarni boshqarish",
  "Elektron tijorat tizimlari",
  "Blokcheyn texnologiyalari",
  "Ethical Hacking va Pentest",
  "Raqamli kriminalistika",
  "Simsiz sensor tarmoqlar",
  "Telekommunikatsiya tizimlari",
  "Matematik modellashtirish",
  "Neyron tarmoqlar",
  "Tabiiy tilni qayta ishlash (NLP)",
  "Kompyuter ko‘rishi (Computer Vision)",
  "FinTech tizimlari",
  "Biznes intellekt (BI)",
  "Kiberhuquq va etika",
  "Axborotni himoyalashning dasturiy vositalari",
  "Server texnologiyalari",
  "Real-time tizimlar",
];

async function insertInChunks<T>(
  items: T[],
  chunkSize: number,
  fn: (chunk: T[]) => Promise<unknown>
) {
  for (let i = 0; i < items.length; i += chunkSize) {
    await fn(items.slice(i, i + chunkSize));
  }
}

async function main() {
  const start = Date.now();
  console.log("Keng ko‘lamli ma'lumotlar bazasi yaratilmoqda...");
  console.log("Maqsad: 1 universitet, 5 fakultet, 30 kafedra, 400 ustoz, 5000 talaba.");

  // Clear old data safely in dependency order
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.messageAttachment.deleteMany();
  await prisma.message.deleteMany();
  await prisma.chatMember.deleteMany();
  await prisma.chatRoom.deleteMany();
  await prisma.teacherAssignment.deleteMany();
  await prisma.studentGroupAssignment.deleteMany();
  await prisma.userSession.deleteMany();
  await prisma.loginAttempt.deleteMany();
  await prisma.student.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.group.deleteMany();
  await prisma.course.deleteMany();
  await prisma.department.deleteMany();
  await prisma.faculty.deleteMany();
  await prisma.institution.deleteMany();
  await prisma.user.deleteMany();

  // Precompute bcrypt cost-12 hashes once for instant bulk seeding
  const [adminHash, teacherHash, studentHash] = await Promise.all([
    bcrypt.hash("Admin123!", 12),
    bcrypt.hash("Teacher123!", 12),
    bcrypt.hash("Student123!", 12),
  ]);

  // 1. Super Admin
  const adminUserId = cuid();
  await prisma.user.create({
    data: {
      id: adminUserId,
      username: "admin",
      email: "admin@educonnect.uz",
      passwordHash: adminHash,
      fullName: "Super Administrator",
      phone: "+998 90 100 00 01",
      role: "ADMIN",
      lastActiveAt: new Date(),
    },
  });

  // 2. Institution
  const instId = cuid();
  await prisma.institution.create({
    data: {
      id: instId,
      name: "Toshkent Axborot Texnologiyalari Universiteti",
      shortName: "TATU",
      type: "UNIVERSITY",
      address: "Toshkent sh., Amir Temur shoh ko‘chasi, 108-uy",
      description: "5 ta fakultet, 30 ta kafedra va 5000+ talabaga ega yetakchi universitet",
    },
  });

  // 3. 5 Faculties, 30 Departments (Kafedra), 120 Courses, 200 Groups
  const facultyRows: { id: string; name: string; code: string; institutionId: string }[] = [];
  const deptRows: { id: string; name: string; code: string; facultyId: string }[] = [];
  const courseRows: { id: string; name: string; level: number; departmentId: string }[] = [];
  const groupRows: { id: string; name: string; academicYear: string; courseId: string }[] = [];

  for (const f of FACULTIES_DATA) {
    const fId = cuid();
    facultyRows.push({ id: fId, name: f.name, code: f.code, institutionId: instId });
    for (const d of f.departments) {
      const dId = cuid();
      deptRows.push({ id: dId, name: d.name, code: d.code, facultyId: fId });
      for (let lvl = 1; lvl <= 4; lvl++) {
        courseRows.push({
          id: cuid(),
          name: `${lvl}-kurs`,
          level: lvl,
          departmentId: dId,
        });
      }
    }
  }

  // Create 200 groups distributed evenly across the 120 courses
  // Keep 309-guruh and 310-guruh as first two groups on 1st department's 2-kurs
  const firstDept2Kurs = courseRows[1];
  groupRows.push({
    id: cuid(),
    name: "309-guruh",
    academicYear: "2026-2027",
    courseId: firstDept2Kurs.id,
  });
  groupRows.push({
    id: cuid(),
    name: "310-guruh",
    academicYear: "2026-2027",
    courseId: firstDept2Kurs.id,
  });

  for (let gIdx = 2; gIdx < 200; gIdx++) {
    const course = courseRows[gIdx % courseRows.length];
    const deptCode = deptRows.find((d) => d.id === course.departmentId)?.code || "GR";
    const groupNumber = 100 * course.level + (gIdx + 1);
    groupRows.push({
      id: cuid(),
      name: `${deptCode}-${groupNumber}`,
      academicYear: "2026-2027",
      courseId: course.id,
    });
  }

  await prisma.faculty.createMany({ data: facultyRows });
  await prisma.department.createMany({ data: deptRows });
  await prisma.course.createMany({ data: courseRows });
  await prisma.group.createMany({ data: groupRows });

  // 4. 60 Subjects
  const subjectRows = SUBJECT_NAMES.map((name, idx) => ({
    id: cuid(),
    name,
    code: `FAN-${(idx + 101).toString()}`,
    description: `${name} fani bo‘yicha o‘quv kursi`,
    institutionId: instId,
  }));
  await prisma.subject.createMany({ data: subjectRows });

  // 5. 400 Teachers
  const teacherUserRows: any[] = [];
  const teacherRows: {
    id: string;
    userId: string;
    employeeCode: string;
    title: string;
    specialization: string;
    canManageStudents: boolean;
  }[] = [];

  const demoTeachers = [
    {
      username: "aliyev",
      fullName: "Aliyev Alisher",
      title: "Dotsent",
      spec: "Ma'lumotlar bazasi va Bulutli tizimlar",
      canManage: true,
    },
    {
      username: "karimova",
      fullName: "Karimova Dilnoza",
      title: "Katta o‘qituvchi",
      spec: "Veb-dasturlash va UI/UX muhandisligi",
      canManage: false,
    },
    {
      username: "rasulov",
      fullName: "Rasulov Bekzod",
      title: "PhD, Katta o‘qituvchi",
      spec: "Algoritmlar va Kiberxavfsizlik",
      canManage: true,
    },
  ];

  const titles = ["O‘qituvchi", "Katta o‘qituvchi", "Dotsent", "Professor", "PhD, Dotsent"];

  for (let i = 0; i < 400; i++) {
    const uid = cuid();
    const tid = cuid();
    const demo = i < 3 ? demoTeachers[i] : null;
    const username = demo ? demo.username : `ustoz${i + 1}`;
    const fullName = demo ? demo.fullName : makeUzName(i + 100);
    const dept = deptRows[i % deptRows.length];

    teacherUserRows.push({
      id: uid,
      username,
      email: `${username}@educonnect.uz`,
      passwordHash: teacherHash,
      fullName,
      phone: `+998 90 ${(200 + (i % 700)).toString()} ${(10 + (i % 89)).toString()} ${(10 + ((i * 3) % 89)).toString()}`,
      role: "TEACHER",
      lastActiveAt: i < 120 ? new Date() : null,
    });

    teacherRows.push({
      id: tid,
      userId: uid,
      employeeCode: `TCH-${(i + 1001).toString()}`,
      title: demo ? demo.title : titles[i % titles.length],
      specialization: demo ? demo.spec : `${dept.name} mutaxassisi`,
      canManageStudents: demo ? demo.canManage : i % 3 === 0,
    });
  }

  await insertInChunks(teacherUserRows, 250, (chunk) => prisma.user.createMany({ data: chunk }));
  await insertInChunks(teacherRows, 250, (chunk) => prisma.teacher.createMany({ data: chunk }));

  // 6. 5,000 Students (25 students per group across 200 groups)
  const studentUserRows: any[] = [];
  const studentRows: { id: string; userId: string; studentCode: string; enrollmentYear: number }[] = [];
  const studentGroupRows: { id: string; studentId: string; groupId: string; isActive: boolean }[] = [];

  for (let i = 0; i < 5000; i++) {
    const idx = i + 1;
    const uid = cuid();
    const sid = cuid();
    const username = `talaba${idx}`;
    const group = groupRows[Math.floor(i / 25)]; // 25 students per group -> exact 200 groups!

    studentUserRows.push({
      id: uid,
      username,
      email: `${username}@educonnect.uz`,
      passwordHash: studentHash,
      fullName: makeUzName(i),
      phone: `+998 93 ${(100 + (i % 899)).toString()} ${(10 + (i % 89)).toString()} ${(10 + ((i * 7) % 89)).toString()}`,
      role: "STUDENT",
      lastActiveAt: i < 850 ? new Date() : null,
    });

    studentRows.push({
      id: sid,
      userId: uid,
      studentCode: `STU-2026-${idx.toString().padStart(4, "0")}`,
      enrollmentYear: 2023 + (i % 4),
    });

    studentGroupRows.push({
      id: cuid(),
      studentId: sid,
      groupId: group.id,
      isActive: true,
    });
  }

  await insertInChunks(studentUserRows, 500, (chunk) => prisma.user.createMany({ data: chunk }));
  await insertInChunks(studentRows, 500, (chunk) => prisma.student.createMany({ data: chunk }));
  await insertInChunks(studentGroupRows, 500, (chunk) =>
    prisma.studentGroupAssignment.createMany({ data: chunk })
  );

  // 7. TeacherAssignments + Auto ChatRooms + ChatMembers
  // Group 0 (309-guruh) gets 4 subjects; Groups 1..199 get 2 subjects each = 402 assignments & chat rooms
  const assignmentRows: {
    id: string;
    teacherId: string;
    groupId: string;
    subjectId: string;
  }[] = [];
  const chatRoomRows: {
    id: string;
    name: string;
    description: string;
    groupId: string;
    subjectId: string;
    teacherId: string;
    teacherAssignmentId: string;
    lastMessageAt: Date;
  }[] = [];
  const chatMemberRows: {
    id: string;
    chatRoomId: string;
    userId: string;
    memberRole: string;
    canManage: boolean;
  }[] = [];

  // Map groupId -> student userIds for O(1) lookup
  const groupStudentUserIds = new Map<string, string[]>();
  for (let i = 0; i < 5000; i++) {
    const gId = studentGroupRows[i].groupId;
    const arr = groupStudentUserIds.get(gId) || [];
    arr.push(studentUserRows[i].id);
    groupStudentUserIds.set(gId, arr);
  }

  let teacherCursor = 0;
  let firstRoomId = "";

  for (let gIdx = 0; gIdx < groupRows.length; gIdx++) {
    const grp = groupRows[gIdx];
    const subjectCount = gIdx === 0 ? 4 : 2;
    const stuUserIds = groupStudentUserIds.get(grp.id) || [];

    for (let sOffset = 0; sOffset < subjectCount; sOffset++) {
      const subj =
        gIdx === 0
          ? subjectRows[sOffset]
          : subjectRows[(gIdx * 2 + sOffset) % subjectRows.length];

      // Ensure aliyev, karimova, rasulov are assigned to 309-guruh just like demo
      const tIndex =
        gIdx === 0
          ? sOffset === 0
            ? 0
            : sOffset === 1
            ? 1
            : 2
          : teacherCursor % teacherRows.length;
      if (gIdx > 0) teacherCursor++;

      const teacher = teacherRows[tIndex];
      const teacherUser = teacherUserRows[tIndex];
      const taId = cuid();
      const roomId = cuid();
      if (!firstRoomId) firstRoomId = roomId;

      assignmentRows.push({
        id: taId,
        teacherId: teacher.id,
        groupId: grp.id,
        subjectId: subj.id,
      });

      chatRoomRows.push({
        id: roomId,
        name: `${grp.name} | ${subj.name}`,
        description: `TATU • ${grp.name} • Fan: ${subj.name} • O‘qituvchi: ${teacherUser.fullName}`,
        groupId: grp.id,
        subjectId: subj.id,
        teacherId: teacher.id,
        teacherAssignmentId: taId,
        lastMessageAt: new Date(),
      });

      chatMemberRows.push({
        id: cuid(),
        chatRoomId: roomId,
        userId: teacher.userId,
        memberRole: "TEACHER",
        canManage: true,
      });

      for (const suId of stuUserIds) {
        chatMemberRows.push({
          id: cuid(),
          chatRoomId: roomId,
          userId: suId,
          memberRole: "STUDENT",
          canManage: false,
        });
      }
    }
  }

  await insertInChunks(assignmentRows, 400, (chunk) =>
    prisma.teacherAssignment.createMany({ data: chunk })
  );
  await insertInChunks(chatRoomRows, 400, (chunk) =>
    prisma.chatRoom.createMany({ data: chunk })
  );
  await insertInChunks(chatMemberRows, 500, (chunk) =>
    prisma.chatMember.createMany({ data: chunk })
  );

  // 8. Sample messages in first room ("309-guruh | Ma'lumotlar bazasi")
  if (firstRoomId) {
    await prisma.message.createMany({
      data: [
        {
          chatRoomId: firstRoomId,
          senderId: teacherUserRows[0].id,
          type: "TEXT",
          content:
            "Assalomu alaykum, 309-guruh talabalari! Ma'lumotlar bazasi fani chatiga xush kelibsiz.",
        },
        {
          chatRoomId: firstRoomId,
          senderId: studentUserRows[0].id,
          type: "TEXT",
          content:
            "Va alaykum assalom, ustoz! Bugungi laboratoriya topshirig‘i bo‘yicha savolim bor edi.",
        },
        {
          chatRoomId: firstRoomId,
          senderId: studentUserRows[1].id,
          type: "TEXT",
          content:
            "ER-diagrammani chizishda bog‘lanish turlarini qaysi standartda topshiramiz?",
        },
        {
          chatRoomId: firstRoomId,
          senderId: teacherUserRows[0].id,
          type: "TEXT",
          content:
            "Crow's Foot notatsiyasida tayyorlab, rasm shaklida shu yerga yuborishingiz mumkin.",
        },
      ],
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: adminUserId,
      action: "LARGE_DATASET_SEEDED",
      entityType: "SYSTEM",
      details:
        "5 ta fakultet, 30 ta kafedra, 200 ta guruh, 400 ta ustoz, 5000 ta talaba va 402 ta chat xonasi yaratildi",
    },
  });

  const elapsed = ((Date.now() - start) / 1000).toFixed(2);
  console.log(`Muvaffaqiyatli yakunlandi (${elapsed}s)!`);
}

main()
  .catch((e) => {
    console.error("Seed xatosi:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
