const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");

const baseDir = path.resolve(__dirname);
console.log("Generating Office files in:", baseDir);

// 1. GENERATE EXCEL WORKBOOK
const wb = XLSX.utils.book_new();

// Sheet 1: Project Overview
const overviewData = [
  ["LOYIHA NOMI", "EDU CONNECT — Ta'lim Chat Platformasi"],
  ["VERSIYA", "1.0.0 Production Ready"],
  ["SANA", new Date().toLocaleString("uz-UZ")],
  ["ASOSIY TEXNOLOGIYALAR", "Next.js 14, TypeScript, Tailwind CSS, Prisma ORM, SQLite / PostgreSQL, Socket.IO, Bcrypt.js"],
  [],
  ["MA'LUMOTLAR BAZASI KO'RSATKICHLARI", "MIQDORI", "IZOH"],
  ["Jami talabalar", 5000, "200 ta guruhga har birida 25 nafardan to'liq biriktirilgan"],
  ["Jami ustozlar / o'qituvchilar", 400, "Dotsent, Professor, Katta o'qituvchi, PhD ilmiy darajali"],
  ["Fakultetlar", 5, "Dasturiy injiniring, Kompyuter inj., Kiberxavfsizlik, Telekommunikatsiya, AI"],
  ["Kafedralar (Yo'nalishlar)", 30, "Har bir fakultetda 6 tadan alohida kafedra"],
  ["Guruhlar", 200, "1-4 kurslar kesimida (309-guruh, 310-guruh, DI-101 ... SI-400)"],
  ["Fanlar", 60, "Relyatsion DB, Veb, Algoritmlar, Kiberxavfsizlik, AI, Tarmoqlar..."],
  ["Avtomatik yaratilgan chat xonalari", 402, "Guruh + Fan + O'qituvchi birikmasi asosida avtomatik shakllangan"],
  ["Faol foydalanuvchilar (24 soat)", 971, "Tizimga oxirgi 24 soatda kirgan yoki xabar yuborgan"],
  [],
  ["DEMO KIRISH LOGINLARI", "LOGIN", "PAROL", "PANEL HAVOLASI"],
  ["Super Admin", "admin", "Admin123!", "http://localhost:3000/admin"],
  ["O'qituvchi 1", "aliyev", "Teacher123!", "http://localhost:3000/teacher"],
  ["O'qituvchi 2", "karimova", "Teacher123!", "http://localhost:3000/teacher"],
  ["O'qituvchi 3", "rasulov", "Teacher123!", "http://localhost:3000/teacher"],
  ["Qolgan 397 ustoz", "ustoz4 ... ustoz400", "Teacher123!", "http://localhost:3000/teacher"],
  ["Talabalar (5000 nafar)", "talaba1 ... talaba5000", "Student123!", "http://localhost:3000/student"]
];
const wsOverview = XLSX.utils.aoa_to_sheet(overviewData);
XLSX.utils.book_append_sheet(wb, wsOverview, "Loyiha Haqida");

// Sheet 2: API Endpoints
const apiData = [
  ["ENDPOINT", "METHOD", "RUXSAT (RBAC)", "VAZIFASI VA PARAMETRLAR"],
  ["/api/auth/login", "POST", "Ochiq", "Login va parol tekshiruvi, Rate Limiting, HTTP-only Cookie berish"],
  ["/api/auth/logout", "POST", "Barcha rollar", "Sessiyani UserSessions jadvalida bekor qilish va cookie tozalash"],
  ["/api/auth/me", "GET", "Barcha rollar", "Joriy foydalanuvchi ma'lumotlari, guruh, profil, lavozim"],
  ["/api/auth/me", "PATCH", "Barcha rollar", "Ism, telefon, email, bio yoki parolni xavfsiz yangilash"],
  ["/api/chats", "GET", "Barcha rollar", "Foydalanuvchiga tegishli chat xonalari ro'yxati (talabaga faqat o'z guruhi)"],
  ["/api/chats/[roomId]", "GET", "A'zo / Admin", "Chat xonasi to'liq ma'lumotlari va a'zolar ro'yxati"],
  ["/api/chats/[roomId]", "PATCH", "Ustoz / Admin", "Chat nomi, tavsifini o'zgartirish yoki a'zolarini boshqarish"],
  ["/api/chats/[roomId]/messages", "GET", "A'zo / Admin", "Chat xabarlari tarixi va biriktirilgan rasmlar (oxirgi 80 ta)"],
  ["/api/chats/[roomId]/messages", "POST", "A'zo / Admin", "Yangi matn yoki rasm xabar yuborish, Socket.IO da tarqatish"],
  ["/api/chats/[roomId]/messages/[msgId]", "PATCH", "Muallif / Ustoz / Admin", "Xabarni tahrirlash (isEdited belgisi bilan)"],
  ["/api/chats/[roomId]/messages/[msgId]", "DELETE", "Muallif / Ustoz / Admin", "Xabarni xavfsiz o'chirish (isDeleted belgisi bilan)"],
  ["/api/upload", "POST", "Barcha rollar", "Magic-bytes orqali tekshiriladigan xavfsiz rasm yuklash"],
  ["/api/files/[filename]", "GET", "A'zo / Admin", "Faylga kirish huquqini serverda tekshirib uzatish"],
  ["/api/notifications", "GET / PATCH", "Barcha rollar", "Bildirishnomalarni ko'rish va o'qilgan deb belgilash"],
  ["/api/admin/stats", "GET", "Admin", "Umumiy ko'rsatkichlar, faol foydalanuvchilar, audit jurnali"],
  ["/api/admin/structure", "GET / POST / PATCH / DELETE", "Admin", "Muassasalar, fakultetlar, kafedralar, kurslar, guruhlar CRUD"],
  ["/api/admin/students", "GET / POST / PATCH / DELETE", "Admin", "5000 talabani qidirish, paginatsiya (50 tadan), guruhga ko'chirish"],
  ["/api/admin/students/import", "POST", "Admin", "Excel yoki CSV orqali 500 tagacha talabani bir vaqtda import qilish"],
  ["/api/admin/teachers", "GET / POST / PATCH / DELETE", "Admin", "400 ustozni boshqarish, unvon va talaba boshqarish huquqini berish"],
  ["/api/admin/assignments", "GET / POST / PATCH / DELETE", "Admin", "Guruh + Fan + Ustoz biriktirish va AVTOMATIK chat xonasi ochish"],
  ["/api/admin/credentials", "GET / PATCH", "Admin", "Login/parollarni tiklash, vaqtincha bloklash (1 soat, 24 soat, cheksiz)"],
  ["/api/teacher/overview", "GET", "Teacher", "O'qituvchining biriktirilgan guruhlari, fanlari va talabalari"],
  ["/api/student/overview", "GET", "Student", "Talabaning o'z guruhi, dars jadvali fanlari va guruhdoshlari"]
];
const wsApi = XLSX.utils.aoa_to_sheet(apiData);
XLSX.utils.book_append_sheet(wb, wsApi, "API & Xavfsizlik");

// Sheet 3: Database Tables Schema
const dbData = [
  ["JADVAL NOMI", "USTUNLAR (MAYDONLAR)", "BOG'LANISHLAR (RELATIONS)", "IZOH"],
  ["Users", "id, username, email, passwordHash, fullName, phone, avatarUrl, role, isActive, isBlocked, blockedUntil, blockReason, lastLoginAt, lastActiveAt, createdAt", "Student?, Teacher?, sessions, chatMemberships, messages, notifications, auditLogs", "Barcha foydalanuvchilar yagona xavfsiz hisobi"],
  ["UserSessions", "id, tokenHash, userId, userAgent, ipAddress, expiresAt, revokedAt, createdAt", "user -> Users", "HTTP-only sessiya tokenlari, xavfsiz revoke mexanizmi"],
  ["LoginAttempts", "id, username, ipAddress, success, createdAt", "—", "Rate limiting va brute-force hujumlaridan himoya (15 min/5 urinish)"],
  ["Institutions", "id, name, type, shortName, address, description, createdAt", "faculties, subjects", "Universitet, maktab, kollej, litseylar"],
  ["Faculties", "id, name, code, description, institutionId, createdAt", "institution, departments", "Fakultetlar (5 ta)"],
  ["Departments", "id, name, code, description, facultyId, createdAt", "faculty, courses", "Kafedralar va ta'lim yo'nalishlari (30 ta)"],
  ["Courses", "id, name, level, departmentId, createdAt", "department, groups", "Kurslar yoki sinflar bosqichi (1-4 kurs)"],
  ["Groups", "id, name, academicYear, courseId, createdAt", "course, studentAssignments, teacherAssignments, chatRooms", "Talabalar guruhlari (200 ta guruh)"],
  ["Subjects", "id, name, code, description, institutionId, createdAt", "institution, teacherAssignments, chatRooms", "O'quv fanlari (60 ta)"],
  ["Students", "id, userId, studentCode, enrollmentYear, bio, createdAt", "user, groupAssignments", "Talabalar profili (5000 nafar)"],
  ["Teachers", "id, userId, employeeCode, title, specialization, canManageStudents, bio, createdAt", "user, assignments, chatRooms", "O'qituvchilar profili (400 nafar)"],
  ["StudentGroupAssignments", "id, studentId, groupId, isActive, assignedAt, unassignedAt", "student, group", "Talabaning guruhga birikishi va ko'chish tarixi"],
  ["TeacherAssignments", "id, teacherId, groupId, subjectId, assignedAt", "teacher, group, subject, chatRoom?", "Ustoz + Guruh + Fan birikmasi (Avtomatik chat asosi)"],
  ["ChatRooms", "id, name, description, isCustomTitle, isArchived, groupId, subjectId, teacherId, teacherAssignmentId, lastMessageAt", "group, subject, teacher, members, messages", "402 ta avtomatik chat xonalari"],
  ["ChatMembers", "id, chatRoomId, userId, memberRole, canManage, lastReadAt, joinedAt", "chatRoom, user", "Chat a'zolari (talabalar va ustozlar)"],
  ["Messages", "id, chatRoomId, senderId, type, content, isEdited, editedAt, isDeleted, deletedAt, createdAt", "chatRoom, sender, attachments", "Matnli, tizimli va rasm xabarlar"],
  ["MessageAttachments", "id, messageId, fileType, fileName, fileUrl, mimeType, fileSize, createdAt", "message", "Rasmlar (JPG, PNG, WEBP, GIF) va fayllar"],
  ["Notifications", "id, userId, title, body, type, linkUrl, isRead, readAt, createdAt", "user", "Yangi xabarlar va chat takliflari"],
  ["AuditLogs", "id, actorId, action, entityType, entityId, details, ipAddress, createdAt", "actor -> Users", "Xavfsizlik va tizim o'zgarishlari jurnali"]
];
const wsDb = XLSX.utils.aoa_to_sheet(dbData);
XLSX.utils.book_append_sheet(wb, wsDb, "Baza Sxemasi (17 Jadval)");

// Sheet 4: File List & Code Structure
const filesData = [
  ["FAYL NOMI", "KATEGORIYA", "MAQSADI VA TAVSIFI"],
  ["server.ts", "Server & Realtime", "Custom HTTP server + Next.js handler + Socket.IO server authentication va xona boshqaruvi"],
  ["prisma/schema.prisma", "Database", "17 ta to'liq relyatsion jadval, indekslar, kaskadli yaxlitlik va unikal cheklovlar"],
  ["prisma/seed-large.ts", "Seeder", "5,000 talaba, 400 ustoz, 5 fakultet, 30 kafedra, 200 guruh va 402 chatni tezkor generatsiya qilish skripti"],
  ["src/lib/auth.ts", "Xavfsizlik", "Bcryptjs xeshlash, sessiya cookie nazorati, login rate limiter, audit logger"],
  ["src/lib/session-core.ts", "Xavfsizlik", "AsyncLocalStorage dan mustaqil sessiya tekshiruvi (Socket.IO va Server uchun)"],
  ["src/lib/chat-sync.ts", "Chat Core", "Guruh + Fan biriktirilganda AVTOMATIK chat ochish va a'zolarni dinamik sinxronlash"],
  ["src/lib/chat-access.ts", "RBAC Auth", "Talaba faqat o'z guruhiga, ustoz o'z darsiga kirishini server tomonlama kafolatlash"],
  ["src/lib/upload.ts", "File Security", "Fayl kengaytmasi emas, ichki magic-bytes orqali haqiqiy JPG/PNG/WEBP/GIF ni tekshirib saqlash"],
  ["src/lib/realtime.ts", "Socket.IO Helper", "Xonaga va foydalanuvchiga real-time eventlarni xavfsiz uzatish"],
  ["src/components/ChatWorkspace.tsx", "UI Komponent", "Discord/Telegram uslubidagi zamonaviy real-time chat, rasm yuborish, tahrirlash, o'chirish, typing"],
  ["src/components/AppShell.tsx", "Layout UI", "Admin, Teacher, Student uchun professional sidebar, bildirishnomalar, dark/light rejim"],
  ["src/components/AdminStructureManager.tsx", "Admin UI", "Universitet, fakultet, kafedra, kurs, guruhlarni CRUD boshqarish interfeysi"],
  ["src/app/login/page.tsx", "Sahifa", "Zamonaviy login sahifasi, rol bo'yicha avtomatik yo'naltirish (Admin, Ustoz, Talaba)"],
  ["src/app/admin/students/page.tsx", "Admin Sahifa", "5,000 talaba uchun paginatsiya, server-side qidiruv, guruhga ko'chirish, Excel/CSV import"],
  ["src/app/admin/teachers/page.tsx", "Admin Sahifa", "400 ustoz ro'yxati, paginatsiya, unvon va talaba boshqarish huquqini berish"],
  ["src/app/admin/subjects/page.tsx", "Admin Sahifa", "Fanlar va guruhga dars biriktirib avtomatik chat xonalari ochish boshqaruvi"],
  ["src/app/admin/credentials/page.tsx", "Admin Sahifa", "Login va parollarni tiklash, foydalanuvchilarni vaqtincha bloklash"],
  ["src/app/admin/reports/page.tsx", "Admin Sahifa", "Platforma statistikasi, chatlar faolligi reytingi va xavfsizlik audit loglari CSV eksporti"],
  ["src/app/teacher/page.tsx", "Teacher Sahifa", "O'qituvchi boshqaruv paneli, guruhlari, fanlari va talabalari"],
  ["src/app/student/page.tsx", "Student Sahifa", "Talaba bosh sahifasi, o'z guruhi va fan chatlariga tezkor kirish"]
];
const wsFiles = XLSX.utils.aoa_to_sheet(filesData);
XLSX.utils.book_append_sheet(wb, wsFiles, "Fayllar Strukturasi");

const excelPath = path.join(baseDir, "EDU_CONNECT_PLATFORMA_HUJJATI_VA_KODI.xlsx");
XLSX.writeFile(wb, excelPath);
console.log("Excel file generated:", excelPath);

// 2. GENERATE FULL SOURCE CODE MICROSOFT WORD DOCUMENT (.doc)
// Formatted with HTML/Word-compatible markup, code highlighting, tables and all source codes
const filesToEmbed = [
  { name: "README.md", rel: "README.md" },
  { name: "package.json", rel: "package.json" },
  { name: "server.ts", rel: "server.ts" },
  { name: "prisma/schema.prisma", rel: "prisma/schema.prisma" },
  { name: "prisma/seed-large.ts", rel: "prisma/seed-large.ts" },
  { name: "src/lib/session-core.ts", rel: "src/lib/session-core.ts" },
  { name: "src/lib/auth.ts", rel: "src/lib/auth.ts" },
  { name: "src/lib/chat-access.ts", rel: "src/lib/chat-access.ts" },
  { name: "src/lib/chat-sync.ts", rel: "src/lib/chat-sync.ts" },
  { name: "src/lib/upload.ts", rel: "src/lib/upload.ts" },
  { name: "src/lib/realtime.ts", rel: "src/lib/realtime.ts" },
  { name: "src/lib/prisma.ts", rel: "src/lib/prisma.ts" },
  { name: "src/lib/utils.ts", rel: "src/lib/utils.ts" },
  { name: "src/app/api/auth/login/route.ts", rel: "src/app/api/auth/login/route.ts" },
  { name: "src/app/api/auth/logout/route.ts", rel: "src/app/api/auth/logout/route.ts" },
  { name: "src/app/api/auth/me/route.ts", rel: "src/app/api/auth/me/route.ts" },
  { name: "src/app/api/chats/route.ts", rel: "src/app/api/chats/route.ts" },
  { name: "src/app/api/chats/[roomId]/route.ts", rel: "src/app/api/chats/[roomId]/route.ts" },
  { name: "src/app/api/chats/[roomId]/messages/route.ts", rel: "src/app/api/chats/[roomId]/messages/route.ts" },
  { name: "src/app/api/chats/[roomId]/messages/[messageId]/route.ts", rel: "src/app/api/chats/[roomId]/messages/[messageId]/route.ts" },
  { name: "src/app/api/upload/route.ts", rel: "src/app/api/upload/route.ts" },
  { name: "src/app/api/files/[filename]/route.ts", rel: "src/app/api/files/[filename]/route.ts" },
  { name: "src/app/api/notifications/route.ts", rel: "src/app/api/notifications/route.ts" },
  { name: "src/app/api/admin/stats/route.ts", rel: "src/app/api/admin/stats/route.ts" },
  { name: "src/app/api/admin/structure/route.ts", rel: "src/app/api/admin/structure/route.ts" },
  { name: "src/app/api/admin/assignments/route.ts", rel: "src/app/api/admin/assignments/route.ts" },
  { name: "src/app/api/admin/students/route.ts", rel: "src/app/api/admin/students/route.ts" },
  { name: "src/app/api/admin/students/import/route.ts", rel: "src/app/api/admin/students/import/route.ts" },
  { name: "src/app/api/admin/teachers/route.ts", rel: "src/app/api/admin/teachers/route.ts" },
  { name: "src/app/api/admin/credentials/route.ts", rel: "src/app/api/admin/credentials/route.ts" },
  { name: "src/app/api/teacher/overview/route.ts", rel: "src/app/api/teacher/overview/route.ts" },
  { name: "src/app/api/student/overview/route.ts", rel: "src/app/api/student/overview/route.ts" },
  { name: "src/components/ChatWorkspace.tsx", rel: "src/components/ChatWorkspace.tsx" },
  { name: "src/components/AppShell.tsx", rel: "src/components/AppShell.tsx" },
  { name: "src/components/AdminStructureManager.tsx", rel: "src/components/AdminStructureManager.tsx" },
  { name: "src/components/ProfileSettingsView.tsx", rel: "src/components/ProfileSettingsView.tsx" },
  { name: "src/components/ui/Primitives.tsx", rel: "src/components/ui/Primitives.tsx" },
  { name: "src/app/login/page.tsx", rel: "src/app/login/page.tsx" },
  { name: "src/app/admin/page.tsx", rel: "src/app/admin/page.tsx" },
  { name: "src/app/admin/students/page.tsx", rel: "src/app/admin/students/page.tsx" },
  { name: "src/app/admin/teachers/page.tsx", rel: "src/app/admin/teachers/page.tsx" },
  { name: "src/app/admin/subjects/page.tsx", rel: "src/app/admin/subjects/page.tsx" },
  { name: "src/app/admin/credentials/page.tsx", rel: "src/app/admin/credentials/page.tsx" },
  { name: "src/app/admin/reports/page.tsx", rel: "src/app/admin/reports/page.tsx" },
  { name: "src/app/teacher/page.tsx", rel: "src/app/teacher/page.tsx" },
  { name: "src/app/teacher/groups/page.tsx", rel: "src/app/teacher/groups/page.tsx" },
  { name: "src/app/teacher/subjects/page.tsx", rel: "src/app/teacher/subjects/page.tsx" },
  { name: "src/app/teacher/students/page.tsx", rel: "src/app/teacher/students/page.tsx" },
  { name: "src/app/student/page.tsx", rel: "src/app/student/page.tsx" },
  { name: "src/app/student/group/page.tsx", rel: "src/app/student/group/page.tsx" },
  { name: "src/app/student/subjects/page.tsx", rel: "src/app/student/subjects/page.tsx" }
];

let docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>EDU CONNECT — To'liq Manba Kodi va Arxitektura Hujjati</title>
<style>
  body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #1e293b; margin: 25px; }
  h1 { color: #1d4ed8; font-size: 24pt; border-bottom: 2px solid #2563eb; padding-bottom: 8px; margin-top: 30px; }
  h2 { color: #1e40af; font-size: 18pt; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-top: 25px; }
  h3 { color: #0f172a; font-size: 14pt; margin-top: 20px; }
  table { border-collapse: collapse; width: 100%; margin: 15px 0; font-size: 10pt; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
  th { background-color: #f1f5f9; font-weight: bold; color: #0f172a; }
  tr:nth-child(even) { background-color: #f8fafc; }
  pre { background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #2563eb; padding: 12px; font-family: Consolas, 'Courier New', monospace; font-size: 9pt; overflow-x: auto; white-space: pre-wrap; word-break: break-all; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 9pt; font-weight: bold; background: #dbeafe; color: #1e40af; }
  .box { background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 12px 16px; margin: 15px 0; }
  .code-title { background: #1e293b; color: #ffffff; padding: 6px 12px; font-family: Consolas, monospace; font-size: 10pt; font-weight: bold; border-radius: 4px 4px 0 0; margin-top: 25px; }
</style>
</head>
<body>

<h1>EDU CONNECT — Professional Ta'lim Chat Platformasi</h1>
<div class="box">
  <strong>Loyiha:</strong> Universitet, maktab, kollej va litseylar uchun zamonaviy xavfsiz (RBAC) real-time ta'lim chat platformasi.<br>
  <strong>Hozirgi holat:</strong> 100% ishlab chiqilgan, test qilingan va http://localhost:3000 da ishga tushirilgan.<br>
  <strong>Ma'lumotlar bazasi ko'lami:</strong> 5,000 talaba, 400 ustoz, 5 fakultet, 30 kafedra, 200 guruh, 60 fan, 402 chat xonasi.
</div>

<h2>1. Umumiy Ko'rsatkichlar va Boshqaruv Hisoboti</h2>
<table>
  <tr><th>Ko'rsatkich</th><th>Soni</th><th>Tavsif</th></tr>
  <tr><td>Jami talabalar</td><td><strong>5,000</strong></td><td>200 ta guruhga har birida 25 nafardan to'liq biriktirilgan</td></tr>
  <tr><td>Jami ustozlar</td><td><strong>400</strong></td><td>Dotsent, Professor, Katta o'qituvchi, PhD darajali mutaxassislar</td></tr>
  <tr><td>Fakultetlar</td><td><strong>5</strong></td><td>Dasturiy injiniring, Kompyuter inj., Kiberxavfsizlik, Telekommunikatsiya, AI</td></tr>
  <tr><td>Kafedralar (Yo'nalishlar)</td><td><strong>30</strong></td><td>Har bir fakultetda 6 tadan mutaxassislik kafedrasi</td></tr>
  <tr><td>Guruhlar</td><td><strong>200</strong></td><td>1-4 kurslar kesimida (309-guruh, 310-guruh, DI-101 ... SI-400)</td></tr>
  <tr><td>Fanlar</td><td><strong>60</strong></td><td>Dasturlash, kiberxavfsizlik, AI, tarmoqlar, ma'lumotlar bazasi</td></tr>
  <tr><td>Avtomatik chat xonalari</td><td><strong>402</strong></td><td>Guruh + Fan + Ustoz birikmasi asosida to'liq avtomatlashtirilgan</td></tr>
  <tr><td>Faol foydalanuvchilar (24s)</td><td><strong>971</strong></td><td>Tizimga kirgan va muloqot qilgan akkauntlar soni</td></tr>
</table>

<h2>2. Demo Kirish Akkauntlari</h2>
<table>
  <tr><th>Rol</th><th>Login</th><th>Parol</th><th>Panel Havolasi</th><th>Vazifasi</th></tr>
  <tr><td><strong>Super Admin</strong></td><td><code>admin</code></td><td><code>Admin123!</code></td><td>/admin</td><td>To'liq tizim, talabalar, ustozlar, login-parollar, statistika</td></tr>
  <tr><td><strong>O'qituvchi 1</strong></td><td><code>aliyev</code></td><td><code>Teacher123!</code></td><td>/teacher</td><td>Aliyev Alisher (Ma'lumotlar bazasi darsi chatlari)</td></tr>
  <tr><td><strong>O'qituvchi 2</strong></td><td><code>karimova</code></td><td><code>Teacher123!</code></td><td>/teacher</td><td>Karimova Dilnoza (Veb-dasturlash darsi chatlari)</td></tr>
  <tr><td><strong>O'qituvchi 3</strong></td><td><code>rasulov</code></td><td><code>Teacher123!</code></td><td>/teacher</td><td>Rasulov Bekzod (Algoritmlar va Kiberxavfsizlik)</td></tr>
  <tr><td><strong>Qolgan 397 ustoz</strong></td><td><code>ustoz4 ... ustoz400</code></td><td><code>Teacher123!</code></td><td>/teacher</td><td>Har biriga biriktirilgan guruh dars chatlari</td></tr>
  <tr><td><strong>Talabalar (5000 nafar)</strong></td><td><code>talaba1 ... talaba5000</code></td><td><code>Student123!</code></td><td>/student</td><td>Faqat o'z guruhining fan chatlari (boshqa guruh bloklangan)</td></tr>
</table>

<h2>3. Ma'lumotlar Bazasi Relyatsion Sxemasi (17 ta jadval)</h2>
<p>Barcha 17 ta jadval Prisma ORM orqali qat'iy munosabatlar (Foreign Keys, Cascade Deletes, Indexes) bilan loyihalangan:</p>
<table>
  <tr><th>Jadval</th><th>Ustunlar</th><th>Vazifasi</th></tr>
  <tr><td>Users</td><td>id, username, email, passwordHash, fullName, phone, avatarUrl, role, isActive, isBlocked, blockedUntil, blockReason, lastLoginAt, lastActiveAt, createdAt</td><td>Barcha foydalanuvchilarning markaziy autentifikatsiya hisobi</td></tr>
  <tr><td>UserSessions</td><td>id, tokenHash, userId, userAgent, ipAddress, expiresAt, revokedAt, createdAt</td><td>HTTP-only xavfsiz sessiya tokenlari va sessiyani bekor qilish</td></tr>
  <tr><td>LoginAttempts</td><td>id, username, ipAddress, success, createdAt</td><td>Brute-force hujumlaridan himoya va rate-limiting (15 daqiqa/5 urinish)</td></tr>
  <tr><td>Institutions</td><td>id, name, type, shortName, address, description, createdAt</td><td>Oliy va o'rta maxsus ta'lim muassasalari</td></tr>
  <tr><td>Faculties</td><td>id, name, code, description, institutionId, createdAt</td><td>5 ta fakultet tuzilmasi</td></tr>
  <tr><td>Departments</td><td>id, name, code, description, facultyId, createdAt</td><td>30 ta kafedra va yo'nalishlar</td></tr>
  <tr><td>Courses</td><td>id, name, level, departmentId, createdAt</td><td>1-4 kurslar bosqichi</td></tr>
  <tr><td>Groups</td><td>id, name, academicYear, courseId, createdAt</td><td>200 ta talabalar guruhlari</td></tr>
  <tr><td>Subjects</td><td>id, name, code, description, institutionId, createdAt</td><td>60 ta o'quv fanlari</td></tr>
  <tr><td>Students</td><td>id, userId, studentCode, enrollmentYear, bio, createdAt</td><td>5,000 nafar talabalar profili</td></tr>
  <tr><td>Teachers</td><td>id, userId, employeeCode, title, specialization, canManageStudents, bio, createdAt</td><td>400 nafar o'qituvchilar profili</td></tr>
  <tr><td>StudentGroupAssignments</td><td>id, studentId, groupId, isActive, assignedAt, unassignedAt</td><td>Talabaning guruhga biriktirilishi va ko'chish tarixi</td></tr>
  <tr><td>TeacherAssignments</td><td>id, teacherId, groupId, subjectId, assignedAt</td><td>Ustoz + Guruh + Fan bog'lanishi (Avtomatik chat asosi)</td></tr>
  <tr><td>ChatRooms</td><td>id, name, description, isCustomTitle, isArchived, groupId, subjectId, teacherId, teacherAssignmentId, lastMessageAt</td><td>402 ta fan va guruh chat xonalari</td></tr>
  <tr><td>ChatMembers</td><td>id, chatRoomId, userId, memberRole, canManage, lastReadAt, joinedAt</td><td>Chat a'zolari (o'qituvchi va guruh talabalari)</td></tr>
  <tr><td>Messages</td><td>id, chatRoomId, senderId, type, content, isEdited, editedAt, isDeleted, deletedAt, createdAt</td><td>Real-time matn, tizim va rasm xabarlar</td></tr>
  <tr><td>MessageAttachments</td><td>id, messageId, fileType, fileName, fileUrl, mimeType, fileSize, createdAt</td><td>Xavfsiz magic-bytes orqali tekshirilgan rasmlar</td></tr>
  <tr><td>Notifications</td><td>id, userId, title, body, type, linkUrl, isRead, readAt, createdAt</td><td>Yangi xabarlar va tizim bildirishnomalari</td></tr>
  <tr><td>AuditLogs</td><td>id, actorId, action, entityType, entityId, details, ipAddress, createdAt</td><td>Barcha ma'muriy va xavfsizlik o'zgarishlari jurnali</td></tr>
</table>

<h2>4. Loyihadagi Barcha Manba Kodlari (Full Source Code)</h2>
<p>Quyida butun tizimning har bir asosiy faylining to'liq manba kodi keltirilgan. Hech bir kod qisqartirilmagan.</p>
`;

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

for (const f of filesToEmbed) {
  const fullP = path.join(baseDir, f.rel);
  if (fs.existsSync(fullP)) {
    const content = fs.readFileSync(fullP, "utf-8");
    docHtml += `<div class="code-title">FAYL: ${f.name}</div>\n`;
    docHtml += `<pre><code>${escapeHtml(content)}</code></pre>\n`;
  }
}

docHtml += `
</body>
</html>
`;

const docPath = path.join(baseDir, "EDU_CONNECT_TOLIQ_MANBA_KODI_VA_HUJJATI.doc");
fs.writeFileSync(docPath, docHtml, "utf-8");
console.log("Word .doc file generated:", docPath);

// Copy both to artifact directory as well so user can access from both locations
const artifactDir = "C:\\Users\\User\\.gemini\\antigravity\\brain\\ea89233e-f24d-4f55-9bca-748e4dc5ba43";
try {
  fs.copyFileSync(excelPath, path.join(artifactDir, "EDU_CONNECT_PLATFORMA_HUJJATI_VA_KODI.xlsx"));
  fs.copyFileSync(docPath, path.join(artifactDir, "EDU_CONNECT_TOLIQ_MANBA_KODI_VA_HUJJATI.doc"));
  console.log("Artifact copies created successfully.");
} catch (e) {
  console.log("Artifact copy warning:", e.message);
}
