# คู่มือการติดตั้ง ID4MAS

ระบบประเมินสถานประกอบการเข้าสู่อุตสาหกรรม 4.0 (Industry 4.0 Maturity Assessment System)

---

## สิ่งที่ต้องติดตั้งก่อน

| เครื่องมือ | เวอร์ชันขั้นต่ำ | ดาวน์โหลด |
|---|---|---|
| Docker Desktop | 24.0+ | https://www.docker.com/products/docker-desktop |
| Git | 2.x | https://git-scm.com |

> ตรวจสอบด้วย: `docker --version` และ `docker compose version`

---

## ขั้นตอนการติดตั้ง

### 1. Clone โปรเจค

```bash
git clone <repository-url>
cd "Project Real"
```

### 2. ตั้งค่า Environment Variables

```bash
cp .env.example .env
```

เปิดไฟล์ `.env` และแก้ไขค่าเหล่านี้:

```env
# แนะนำให้เปลี่ยน JWT_SECRET เป็น string ยาวๆ แบบสุ่ม
JWT_SECRET=your_very_long_random_secret_string_here

# รหัสผ่าน MySQL (เปลี่ยนเพื่อความปลอดภัย)
MYSQL_ROOT_PASSWORD=your_root_password
MYSQL_PASSWORD=your_db_password
DATABASE_URL=mysql://id4mas_user:your_db_password@mysql:3306/id4mas_db
```

### 3. Build และเริ่มระบบ

```bash
docker compose up --build
```

ครั้งแรกจะใช้เวลาประมาณ 3-5 นาที เพื่อ:
- Download images (MySQL, Node.js, Nginx)
- Build frontend และ backend
- รัน database migrations
- Seed ข้อมูล Master Data (5 หมวด, 18 ตัวชี้วัด, 72 ระดับ)

### 4. เข้าใช้งาน

เปิด Browser ไปที่: **http://localhost**

---

## บัญชีผู้ใช้เริ่มต้น

| บทบาท | อีเมล | รหัสผ่าน |
|---|---|---|
| Admin | `admin@id4mas.local` | `Admin@1234` |

> **สำคัญ:** เปลี่ยนรหัสผ่าน Admin หลังจาก Login ครั้งแรก

สมัครสมาชิก (สถานประกอบการ) ได้ที่หน้า `/register`

---

## การใช้งานระบบ

### ขั้นตอนสำหรับสมาชิก (ผู้ประกอบการ)

1. **สมัครสมาชิก** → กรอกชื่อ อีเมล รหัสผ่าน
2. **กรอกข้อมูลสถานประกอบการ** → เมนู "ข้อมูลสถานประกอบการ"
3. **สร้างการประเมิน** → กดปุ่ม "สร้างการประเมินใหม่" ระบุปีและวันที่
4. **กรอกแบบประเมิน** → ให้คะแนน As Is และ To Be สำหรับ 18 ตัวชี้วัด
5. **ดูผลการประเมิน** → Spider Chart และตาราง Gap
6. **จัดลำดับ OFI** → ให้คะแนน Potential/Resource คำนวณ P/R Ratio
7. **วางแผนปรับปรุง** → สร้างโครงการพัฒนาตามลำดับความสำคัญ

### สำหรับ Admin

- เข้าระบบด้วย admin@id4mas.local
- ดู Dashboard ภาพรวมสถานประกอบการทั้งหมด
- ดูสถิติรวม (จำนวน org, สมาชิก, การประเมิน)

---

## คำสั่งที่มีประโยชน์

### ดู Logs

```bash
# ดู logs ทั้งหมด
docker compose logs -f

# ดู logs เฉพาะ backend
docker compose logs -f backend

# ดู logs เฉพาะ mysql
docker compose logs -f mysql
```

### หยุดและเริ่มใหม่

```bash
# หยุดระบบ (ข้อมูลยังอยู่)
docker compose stop

# เริ่มใหม่
docker compose start

# หยุดและลบ containers (ข้อมูล DB ยังอยู่ใน Volume)
docker compose down
```

### Reset ฐานข้อมูล (ลบข้อมูลทั้งหมด)

```bash
docker compose down -v
docker compose up --build
```

### Rebuild เฉพาะ service

```bash
# Rebuild backend อย่างเดียว
docker compose up --build backend

# Rebuild frontend อย่างเดียว
docker compose up --build frontend
```

---

## โครงสร้างไฟล์

```
Project Real/
├── backend/                 # Node.js + Express API
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema (9 tables)
│   │   └── seed.js          # Master data seed
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   └── middleware/      # JWT auth
│   └── Dockerfile
├── frontend/                # React + Vite + TailwindCSS
│   ├── src/
│   │   ├── pages/           # หน้าจอทั้งหมด
│   │   ├── components/      # Shared components
│   │   └── api/             # Axios config
│   └── Dockerfile
├── nginx/
│   └── nginx.conf           # Reverse proxy config
├── docker-compose.yml
├── .env.example
└── INSTALL.md               # ไฟล์นี้
```

---

## API Endpoints

Base URL: `http://localhost/api`

| Method | Endpoint | คำอธิบาย |
|---|---|---|
| POST | `/auth/register` | สมัครสมาชิก |
| POST | `/auth/login` | เข้าสู่ระบบ |
| GET | `/organizations/me` | ข้อมูลโรงงานของฉัน |
| POST | `/organizations` | สร้างข้อมูลโรงงาน |
| PUT | `/organizations/:id` | แก้ไขข้อมูลโรงงาน |
| GET | `/assessments` | รายการประเมิน |
| POST | `/assessments` | สร้างการประเมินใหม่ |
| PUT | `/assessments/:id/scores` | บันทึกคะแนน (bulk) |
| PUT | `/assessments/:id/priority` | บันทึก OFI |
| POST | `/assessments/:id/plans` | สร้างแผนปรับปรุง |
| GET | `/master/categories` | ข้อมูล Master (หมวด/ตัวชี้วัด/ระดับ) |
| GET | `/admin/organizations` | [Admin] รายการโรงงานทั้งหมด |
| GET | `/admin/stats` | [Admin] สถิติรวม |

---

## Tech Stack

| ส่วน | เทคโนโลยี |
|---|---|
| Frontend | React 18, Vite, TailwindCSS, Recharts |
| Backend | Node.js, Express.js, Prisma ORM |
| Database | MySQL 8.0 |
| Auth | JWT, bcrypt |
| Container | Docker, Docker Compose |
| Web Server | Nginx (reverse proxy + static files) |

---

## การแก้ปัญหาเบื้องต้น

**Backend ไม่ start — รอ MySQL**
```
mysql healthcheck ยังไม่ผ่าน รอ 1-2 นาที แล้วลองดู logs อีกครั้ง
docker compose logs mysql
```

**Port 80 ถูกใช้งานอยู่**
```
แก้ไข docker-compose.yml บรรทัด ports: "80:80" เป็น "8080:80"
แล้วเข้าใช้งานที่ http://localhost:8080
```

**ต้องการดู Database โดยตรง**
```
เพิ่ม ports: "3306:3306" ใน service mysql ใน docker-compose.yml
แล้วใช้ MySQL Workbench เชื่อมต่อที่ localhost:3306
```
