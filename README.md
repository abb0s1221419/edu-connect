# EDU CONNECT — Ta'lim Chat Platformasi

Universitet, maktab, kollej va litsey talabalari hamda o‘qituvchilari uchun zamonaviy, xavfsiz (RBAC) va real-time ta'lim muloqot platformasi.

## Keng ko‘lamli ma'lumotlar bazasi ko‘rsatkichlari (Joriy holat)

Platforma quyidagi to‘liq ma'lumotlar bazasi bilan to‘ldirilgan va serverda ishga tushirilgan:
- **Talabalar**: **5,000 nafar** (har bir guruhda 25 nafardan, jami 200 ta guruhga to‘liq biriktirilgan)
- **O‘qituvchilar (Ustozlar)**: **400 nafar** (Dotsent, Professor, Katta o‘qituvchilar, PhD)
- **Fakultetlar**: **5 ta** (Dasturiy injiniring, Kompyuter injiniringi, Kiberxavfsizlik, Telekommunikatsiya texnologiyalari, Sun'iy intellekt va raqamli iqtisodiyot)
- **Kafedralar (Yo‘nalishlar)**: **30 ta** (har bir fakultetda 6 tadan)
- **Guruhlar**: **200 ta** guruh
- **Fanlar**: **60 ta** mutaxassislik fani
- **Avtomatik yaratilgan chat xonalari**: **402 ta** (Guruh + Fan + O‘qituvchi birikmasi asosida)
- **Faol foydalanuvchilar**: **970+ nafar**

## Asosiy imkoniyatlar

- **Uchta rol va qat'iy RBAC xavfsizligi**: Super Admin, O‘qituvchi, Talaba. Barcha ruxsatlar server tomonida (API + Socket.IO) tekshiriladi.
- **5000+ ma'lumotlar uchun optimallashtirilgan paginatsiya va qidiruv**: Talabalar, o‘qituvchilar, login-parollar ro‘yxatida 50 tadan sahifalash va server tomonlama tezkor qidiruv.
- **Avtomatik chat xonalari**: Admin Guruh + Fan + O‘qituvchini biriktirganda `309-guruh | Ma'lumotlar bazasi` formatida alohida chat xonasi avtomatik yaratiladi, o‘qituvchi va guruh talabalari qo‘shiladi.
- **Dinamik sinxronizatsiya**: Talaba boshqa guruhga o‘tkazilsa eski guruh chatlaridan chiqariladi va yangi guruh chatlariga qo‘shiladi; o‘qituvchi o‘zgartirilsa chat o‘qituvchisi avtomatik yangilanadi.
- **Real-time Chat (Socket.IO)**: Matnli xabarlar, xavfsiz rasm yuklash (magic-bytes tekshiruvi + autentifikatsiyalangan fayl oqimi), xabarni tahrirlash/o‘chirish, yozmoqda indikatori, o‘qilmagan xabarlar sanagichi.
- **Excel / CSV ommaviy import**: Admin paneldan talabalarni `.xlsx`, `.xls` yoki `.csv` orqali bir vaqtda yuklash.
- **Xavfsizlik**: `bcryptjs` parol xeshlash, HTTP-only sessiya tokenlari (`UserSessions` jadvali orqali bekor qilish imkoniyati), login urinishlarini cheklash (rate limiting), foydalanuvchini vaqtincha bloklash va Audit jurnali.

## Sayt manzili va kirish

- **Sayt manzili:** [http://localhost:3000](http://localhost:3000) (avtomatik login sahifasiga yo‘naltiradi: [http://localhost:3000/login](http://localhost:3000/login))

### Demo kirish loginlari:

| Rol | Login | Parol | Panel | Izoh |
|---|---|---|---|---|
| **Super Admin** | `admin` | `Admin123!` | `/admin` | Barcha 5000 talaba, 400 ustoz, 5 fakultet, 30 kafedrani boshqarish |
| **O‘qituvchi 1** | `aliyev` | `Teacher123!` | `/teacher` | Aliyev Alisher (Ma'lumotlar bazasi) |
| **O‘qituvchi 2** | `karimova` | `Teacher123!` | `/teacher` | Karimova Dilnoza (Veb-dasturlash) |
| **O‘qituvchi 3** | `rasulov` | `Teacher123!` | `/teacher` | Rasulov Bekzod (Algoritmlar, Kiberxavfsizlik) |
| **Qolgan 397 ustoz** | `ustoz4` ... `ustoz400` | `Teacher123!` | `/teacher` | O‘zlariga biriktirilgan guruh chatlari bilan |
| **Talabalar** | `talaba1` ... `talaba5000` | `Student123!` | `/student` | O‘z guruhlarining barcha fan chatlari bilan |

## Mustaqil ishga tushirish

Loyiha papkasidagi `start-edu-connect.bat` faylini ikki marta bosib ishga tushiring yoki quyidagi buyruqni bering:
```bash
npx tsx server.ts
```
