# เอกสารอธิบายระบบ ID4MAS

## Industry 4.0 Maturity Assessment System

---

## 1. ภาพรวมระบบ

**ID4MAS** (Industry 4.0 Maturity Assessment System) คือระบบเว็บแอปพลิเคชันสำหรับ **ประเมินความพร้อมของสถานประกอบการเพื่อเข้าสู่อุตสาหกรรม 4.0** พัฒนาเป็นส่วนหนึ่งของวิทยานิพนธ์

### ระบบนี้ทำอะไรได้

| ฟีเจอร์ | คำอธิบาย |
|---------|---------|
| ลงทะเบียน/เข้าสู่ระบบ | สมัครบัญชี → เข้าสู่ระบบด้วย JWT token |
| กรอกข้อมูลองค์กร | บันทึกข้อมูลสถานประกอบการ (ชื่อ, ที่อยู่, ขนาดกิจการ ฯลฯ) |
| ทำแบบประเมิน | เลือกระดับคะแนน As-Is / To-Be สำหรับ 18 ตัวชี้วัดใน 5 หมวด |
| ดูผลการประเมิน | Spider Chart + ตารางคะแนน + สรุปค่าเฉลี่ย + Gap Analysis |
| จัดลำดับ OFI | จัดลำดับ Opportunity for Improvement ด้วย P/R Ratio |
| สร้างแผนพัฒนา | สร้างโครงการปรับปรุงเชื่อมโยงกับตัวชี้วัด |
| ส่งออกรายงาน | ดาวน์โหลด Excel (.xlsx) และ PDF พร้อม chart |
| Admin Dashboard | ดูสถิติรวม + รายการองค์กรทั้งระบบ |

### ใครใช้ระบบนี้

- **ผู้ใช้ทั่วไป (member)** — ผู้ประกอบการ / เจ้าหน้าที่โรงงาน ทำแบบประเมินของตัวเอง
- **ผู้ดูแลระบบ (admin)** — ดูภาพรวมทั้งระบบ, ข้อมูลทุกองค์กร

---

## 2. Tech Stack

```
┌─────────────────────────────────────────────────────────┐
│                      FRONTEND                           │
│  React 18 + Vite + TailwindCSS + React Query            │
│  react-router-dom (routing) + react-hook-form (forms)   │
│  recharts (charts) + lucide-react (icons) + zod (valid) │
├─────────────────────────────────────────────────────────┤
│                      BACKEND                            │
│  Node.js + Express.js                                   │
│  Prisma ORM + MySQL 8.0                                 │
│  jsonwebtoken (auth) + bcryptjs (password hashing)      │
│  ExcelJS (Excel export) + PDFKit (PDF export)           │
├─────────────────────────────────────────────────────────┤
│                   INFRASTRUCTURE                        │
│  Docker Compose (MySQL + Backend + Frontend + Nginx)    │
│  Nginx (reverse proxy: /api → backend, / → frontend)   │
└─────────────────────────────────────────────────────────┘
```

### Frontend Libraries

| Library | Version | หน้าที่ |
|---------|---------|--------|
| `react` | 18.3 | UI framework |
| `vite` | 5.4 | Dev server + build tool |
| `tailwindcss` | 3.4 | CSS utility framework |
| `@tanstack/react-query` | 5.56 | Server state management (caching, refetching) |
| `react-router-dom` | 6.26 | Client-side routing |
| `react-hook-form` | 7.53 | Form state management |
| `zod` + `@hookform/resolvers` | 3.23 | Schema validation |
| `recharts` | 2.12 | Radar chart, data visualization |
| `lucide-react` | 0.441 | Icon library |
| `clsx` | 2.1 | Conditional CSS class merging |
| `axios` | 1.7 | HTTP client |

### Backend Libraries

| Library | Version | หน้าที่ |
|---------|---------|--------|
| `express` | 4.19 | Web framework |
| `@prisma/client` | 5.22 | ORM สำหรับ MySQL |
| `jsonwebtoken` | 9.0 | สร้างและตรวจสอบ JWT token |
| `bcryptjs` | 2.4 | Hash password ด้วย bcrypt (salt rounds: 12) |
| `exceljs` | 4.4 | สร้างไฟล์ Excel (.xlsx) |
| `pdfkit` | latest | สร้างไฟล์ PDF |
| `cors` | 2.8 | Cross-Origin Resource Sharing |
| `dotenv` | 16.4 | อ่าน environment variables จาก .env |

---

## 3. Architecture

### Development Mode

```
Browser (localhost:5173)
    │
    ├── /api/* ──→ Vite Proxy ──→ Backend (localhost:3000) ──→ MySQL (localhost:3306)
    │
    └── /* ──→ Vite Dev Server (React HMR)
```

- Frontend รันที่ `localhost:5173` ด้วย Vite
- Vite proxy จะส่ง request ที่ขึ้นต้นด้วย `/api` ไปยัง Backend ที่ `localhost:3000`
- Backend เชื่อมต่อ MySQL ที่ `localhost:3306`

### Production Mode (Docker Compose)

```
Browser (port 80)
    │
    └── Nginx (reverse proxy)
           │
           ├── /api/* ──→ backend:3000 ──→ mysql:3306
           │
           └── /* ──→ frontend:80 (Nginx static)

┌──────────────────────────────────────────┐
│           Docker Compose Network          │
│                                          │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  │
│  │  mysql   │  │ backend │  │frontend │  │
│  │  :3306   │  │  :3000  │  │  :80    │  │
│  └─────────┘  └─────────┘  └─────────┘  │
│                                          │
│  ┌──────────────────────────────────────┐│
│  │         nginx (port 80 exposed)      ││
│  └──────────────────────────────────────┘│
└──────────────────────────────────────────┘
```

### ไฟล์ Infrastructure

| ไฟล์ | หน้าที่ |
|------|--------|
| `docker-compose.yml` | กำหนด 4 containers: mysql, backend, frontend, nginx |
| `nginx/nginx.conf` | Reverse proxy: `/api/` → backend, `/` → frontend |
| `.env` | Environment variables (DB credentials, JWT secret, port) |
| `frontend/vite.config.js` | Dev proxy `/api` → `localhost:3000` |

---

## 4. Database Schema

### ER Diagram (ความสัมพันธ์)

```
User (1) ──── (1) Organization (1) ──── (N) Assessment
                                              │
                                    ┌─────────┼──────────┐
                                    │         │          │
                              (N) Score  (N) Priority  (N) Plan
                                    │         │          │
                                    └─────────┼──────────┘
                                              │
Category (1) ──── (N) Indicator (1) ────── referenced by Score/Priority/Plan
                         │
                    (N) Level
```

### ตาราง (Tables)

#### `users` — ผู้ใช้งาน
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `user_id` | INT (PK, auto) | รหัสผู้ใช้ |
| `first_name` | VARCHAR(100) | ชื่อ |
| `last_name` | VARCHAR(100) | นามสกุล |
| `email` | VARCHAR(255), UNIQUE | อีเมล (ใช้เป็น username) |
| `password_hash` | VARCHAR(255) | รหัสผ่านที่ hash ด้วย bcrypt |
| `role` | ENUM: `member`, `admin` | บทบาท (ค่าเริ่มต้น: member) |
| `created_at` | DATETIME | วันที่สร้าง |
| `updated_at` | DATETIME | วันที่แก้ไขล่าสุด |

#### `organizations` — สถานประกอบการ
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `org_id` | INT (PK, auto) | รหัสองค์กร |
| `user_id` | INT (FK → users, UNIQUE) | เจ้าของ (1 user = 1 org) |
| `name_th` | VARCHAR(255) | ชื่อองค์กรภาษาไทย |
| `name_en` | VARCHAR(255)? | ชื่อองค์กรภาษาอังกฤษ |
| `office_*` | VARCHAR | ที่อยู่สำนักงาน (address, subdistrict, district, province, postal, phone, fax, email, website) |
| `same_as_office` | BOOLEAN | ที่อยู่โรงงาน = สำนักงานหรือไม่ |
| `factory_*` | VARCHAR | ที่อยู่โรงงาน (ชุดเดียวกับ office) |
| `factory_reg_no` | VARCHAR(50)? | เลขทะเบียนโรงงาน |
| `license_no` | VARCHAR(100)? | เลขที่ใบอนุญาต |
| `isic_code` | VARCHAR(10)? | รหัส ISIC |
| `tsic_code` | VARCHAR(10)? | รหัส TSIC |
| `factory_type_no` | VARCHAR(20)? | ลำดับประเภทโรงงาน |
| `business_activity` | VARCHAR(500)? | ประเภทกิจกรรมทางธุรกิจ |
| `factory_class` | ENUM: `1`, `2`, `3` | จำพวกโรงงาน |
| `business_size` | ENUM: `micro`, `small`, `medium`, `large` | ขนาดกิจการ |
| `machine_power_hp` | DECIMAL(10,2)? | กำลังเครื่องจักร (แรงม้า) |
| `employee_count` | INT? | จำนวนพนักงาน |

#### `categories` — หมวดการประเมิน (Master Data)
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `category_id` | INT (PK, auto) | รหัสหมวด |
| `category_number` | INT | ลำดับหมวด (1-5) |
| `name_th` | VARCHAR(255) | ชื่อหมวดภาษาไทย |
| `name_en` | VARCHAR(255) | ชื่อหมวดภาษาอังกฤษ |
| `description` | TEXT? | คำอธิบาย |

#### `indicators` — ตัวชี้วัด (Master Data)
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `indicator_id` | INT (PK, auto) | รหัสตัวชี้วัด |
| `category_id` | INT (FK → categories) | หมวดที่สังกัด |
| `indicator_code` | VARCHAR(10), UNIQUE | รหัส เช่น "1.1", "3.4" |
| `name_th` | VARCHAR(500) | ชื่อตัวชี้วัดภาษาไทย |
| `name_en` | VARCHAR(500)? | ชื่อตัวชี้วัดภาษาอังกฤษ |
| `description` | TEXT? | คำอธิบาย |

#### `levels` — ระดับคะแนน (Master Data)
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `level_id` | INT (PK, auto) | รหัสระดับ |
| `indicator_id` | INT (FK → indicators) | ตัวชี้วัดที่สังกัด |
| `level_number` | INT | ระดับ (1-4) |
| `name_en` | VARCHAR(255) | ชื่อระดับภาษาอังกฤษ |
| `description_th` | TEXT | คำอธิบายระดับภาษาไทย |
| `evidence_example` | TEXT? | ตัวอย่างหลักฐาน |

#### `assessments` — แบบประเมิน
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `assessment_id` | INT (PK, auto) | รหัสการประเมิน |
| `org_id` | INT (FK → organizations) | องค์กรที่ประเมิน |
| `assessment_year` | INT | ปีที่ประเมิน เช่น 2567 |
| `assessment_date` | DATE | วันที่ประเมิน |
| `status` | ENUM: `draft`, `completed` | สถานะ (ค่าเริ่มต้น: draft) |

#### `assessment_scores` — คะแนนรายตัวชี้วัด
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `score_id` | INT (PK, auto) | รหัส |
| `assessment_id` | INT (FK → assessments) | การประเมินที่สังกัด |
| `indicator_id` | INT (FK → indicators) | ตัวชี้วัด |
| `as_is_score` | INT? | คะแนนสถานะปัจจุบัน (1-4) |
| `to_be_score` | INT? | คะแนนเป้าหมาย (1-4) |
| `evidence_note` | TEXT? | หลักฐาน / บันทึก |
| | UNIQUE | (assessment_id + indicator_id) |

#### `priority_ofi` — ลำดับความสำคัญ OFI
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `priority_id` | INT (PK, auto) | รหัส |
| `assessment_id` | INT (FK → assessments) | การประเมินที่สังกัด |
| `indicator_id` | INT (FK → indicators) | ตัวชี้วัด |
| `potential` | INT? | คะแนน Potential (ศักยภาพ) |
| `resource` | INT? | คะแนน Resource (ทรัพยากร) |
| `pr_ratio` | DECIMAL(5,2)? | อัตราส่วน P/R (Potential ÷ Resource) |
| `priority_rank` | INT? | ลำดับความสำคัญ (จาก P/R ratio สูง → ต่ำ) |

#### `improvement_plans` — แผนพัฒนา
| Column | Type | คำอธิบาย |
|--------|------|---------|
| `plan_id` | INT (PK, auto) | รหัสแผน |
| `assessment_id` | INT (FK → assessments) | การประเมินที่สังกัด |
| `indicator_id` | INT (FK → indicators) | ตัวชี้วัดที่เกี่ยวข้อง |
| `project_name` | VARCHAR(500) | ชื่อโครงการ |
| `project_code` | VARCHAR(100)? | รหัสโครงการ |
| `objective` | TEXT? | วัตถุประสงค์ |
| `expected_outcome` | TEXT? | ผลลัพธ์ที่คาดหวัง |
| `method` | TEXT? | วิธีดำเนินการ |
| `start_date` | DATE? | วันเริ่มต้น |
| `end_date` | DATE? | วันสิ้นสุด |
| `improve_productivity` | BOOLEAN | ด้าน Productivity |
| `improve_efficiency` | BOOLEAN | ด้าน Efficiency |
| `improve_safety` | BOOLEAN | ด้าน Safety |
| `other_type` | BOOLEAN | ด้านอื่นๆ |
| `need_funding` | BOOLEAN | ต้องการเงินทุน |
| `need_consultant` | BOOLEAN | ต้องการที่ปรึกษา |
| `need_rd` | BOOLEAN | ต้องการ R&D |
| `need_other` | BOOLEAN | ต้องการความช่วยเหลืออื่นๆ |

---

## 5. ระบบ Authentication

### Flow การยืนยันตัวตน

```
[Register]                              [Login]
    │                                       │
    ▼                                       ▼
POST /api/auth/register              POST /api/auth/login
  ├── ตรวจ email ซ้ำ                    ├── หา user จาก email
  ├── bcrypt.hash(password, 12)         ├── bcrypt.compare(password, hash)
  ├── สร้าง user ใน DB                  │
  ├── สร้าง JWT token                   ├── สร้าง JWT token
  └── ส่งกลับ { token, user }           └── ส่งกลับ { token, user }
          │                                       │
          ▼                                       ▼
   Frontend เก็บลง localStorage:
   - localStorage.setItem('token', token)
   - localStorage.setItem('user', JSON.stringify(user))
   - AuthContext.login(token, user) → setUser(user)
          │
          ▼
   ทุก API request ถัดไป:
   axios interceptor เพิ่ม Header:
   Authorization: Bearer <token>
          │
          ▼
   Backend middleware (verifyToken):
   - อ่าน token จาก Authorization header
   - jwt.verify(token, JWT_SECRET)
   - แนบ payload (user_id, email, role) ไปที่ req.user
   - ถ้า token ไม่ถูกต้อง → 401 Unauthorized
          │
          ▼
   ถ้า frontend ได้ 401 → axios interceptor:
   - ลบ token + user จาก localStorage
   - redirect ไป /login
```

### JWT Token Payload

```json
{
  "user_id": 1,
  "email": "user@example.com",
  "role": "member",
  "iat": 1712534400,
  "exp": 1713139200
}
```

- Expiry: 7 วัน (ตั้งค่าใน `.env` → `JWT_EXPIRES_IN=7d`)
- Secret: `.env` → `JWT_SECRET`

### Route Guards (Frontend)

| Guard | ไฟล์ | เงื่อนไข | Redirect |
|-------|------|---------|----------|
| `PrivateRoute` | `App.jsx` | ต้อง login → มี user ใน context | `/login` |
| `AdminRoute` | `App.jsx` | ต้อง login + role = admin | `/login` หรือ `/` |
| `PublicRoute` | `App.jsx` | ต้องยังไม่ login | `/` (home) |

### Middleware (Backend)

| Middleware | ไฟล์ | หน้าที่ |
|-----------|------|--------|
| `verifyToken` | `middleware/auth.js` | ตรวจสอบ JWT token ทุก protected route |
| `requireAdmin` | `middleware/auth.js` | ตรวจว่า role = admin (ใช้ต่อจาก verifyToken) |

---

## 6. หน้าจอและ Flow การใช้งาน

### User Flow หลัก

```
                    ┌─────────┐
                    │  Login  │ ← เข้าสู่ระบบ
                    └────┬────┘
                         │ (ถ้ายังไม่มีบัญชี)
                    ┌────▼────┐
                    │Register │ ← สมัครสมาชิก
                    └────┬────┘
                         │
                    ┌────▼────────────┐
                    │ Assessment List │ ← หน้าหลัก (รายการแบบประเมิน)
                    └────┬────────────┘
                         │
              ┌──────────┼──────────────┐
              ▼          ▼              ▼
     ┌────────────┐ ┌──────────┐ ┌───────────────┐
     │ Org Profile│ │ New/Edit │ │ Assessment    │
     │ (กรอกข้อมูล│ │Assessment│ │ Result        │
     │  องค์กร)   │ │ Form     │ │ (ดูผล+chart) │
     └────────────┘ └──────────┘ └───────┬───────┘
                                         │
                                    ┌────▼────────┐
                                    │ Priority OFI│ ← จัดลำดับ
                                    └────┬────────┘
                                         │
                                    ┌────▼──────────────┐
                                    │ Improvement Plans │ ← สร้างแผนพัฒนา
                                    └───────────────────┘
```

### รายละเอียดแต่ละหน้า

---

#### 1. Login (`/login`) → `pages/Login.jsx`

**หน้าที่:** เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน

**การทำงาน:**
1. ผู้ใช้กรอก email + password
2. กดปุ่ม "เข้าสู่ระบบ" → เรียก `POST /api/auth/login`
3. ถ้าสำเร็จ → เก็บ token + user ลง localStorage → redirect ไป `/` (Assessment List)
4. ถ้าผิดพลาด → แสดง error message สีแดง

**API:** `POST /api/auth/login` → `{ email, password }` → `{ token, user }`

---

#### 2. Register (`/register`) → `pages/Register.jsx`

**หน้าที่:** สมัครบัญชีผู้ใช้ใหม่

**การทำงาน:**
1. กรอก ชื่อ, นามสกุล, email, password
2. กดปุ่ม "สมัครสมาชิก" → เรียก `POST /api/auth/register`
3. ถ้าสำเร็จ → login อัตโนมัติ → redirect ไป `/`
4. ถ้า email ซ้ำ → แสดง error 409

**API:** `POST /api/auth/register` → `{ first_name, last_name, email, password }` → `{ token, user }`

---

#### 3. Assessment List (`/`) → `pages/AssessmentList.jsx`

**หน้าที่:** หน้าหลัก — แสดงรายการแบบประเมินทั้งหมดของผู้ใช้

**การทำงาน:**
1. โหลดรายการ assessment ของ user → `GET /api/assessments`
2. แสดงเป็น cards พร้อมสถานะ (draft = เหลือง, completed = เขียว)
3. ปุ่ม "สร้างแบบประเมินใหม่" → กรอกปีประเมิน + วันที่ → `POST /api/assessments`
4. แต่ละ card มีปุ่ม:
   - **"ทำแบบประเมิน"** → ไป `/assessments/:id/scores` (AssessmentForm)
   - **"ดูผล"** → ไป `/assessments/:id/result` (AssessmentResult)
   - **"จัดลำดับ OFI"** → ไป `/assessments/:id/priority` (PriorityOFI)
   - **"แผนพัฒนา"** → ไป `/assessments/:id/plans` (ImprovementPlan)

**API:**
- `GET /api/assessments` → รายการ assessment ของ user
- `POST /api/assessments` → สร้างใหม่ `{ assessment_year, assessment_date }`

---

#### 4. Organization Profile (`/organization`) → `pages/OrgProfile.jsx`

**หน้าที่:** กรอกข้อมูลสถานประกอบการ

**การทำงาน:**
1. โหลดข้อมูลองค์กรปัจจุบัน → `GET /api/organizations/me`
2. ถ้ายังไม่มี → แสดง form เปล่า
3. แบ่ง 4 sections: ชื่อองค์กร, ที่อยู่สำนักงาน, ที่อยู่โรงงาน, ข้อมูลกิจการ
4. Toggle "ที่อยู่โรงงานเหมือนสำนักงาน" → ซ่อน/แสดงช่องที่อยู่โรงงาน
5. กดบันทึก → `POST /api/organizations` (สร้างใหม่) หรือ `PUT /api/organizations/:id` (แก้ไข)

**API:**
- `GET /api/organizations/me` → ข้อมูลองค์กรของ user
- `POST /api/organizations` → สร้างใหม่
- `PUT /api/organizations/:id` → แก้ไข

**ข้อจำกัด:** 1 user ผูกได้ 1 organization เท่านั้น (`user_id` เป็น UNIQUE)

---

#### 5. Assessment Form (`/assessments/:id/scores`) → `pages/AssessmentForm.jsx`

**หน้าที่:** ทำแบบประเมิน — ให้คะแนน As-Is / To-Be ทุกตัวชี้วัด

**การทำงาน:**
1. โหลด master data (หมวด + ตัวชี้วัด + ระดับ) → `GET /api/master/categories`
2. โหลดคะแนนที่กรอกไว้แล้ว → `GET /api/assessments/:id/scores`
3. แสดงเป็น **tabs** (5 หมวด) — แต่ละ tab มีรายการตัวชี้วัด
4. แต่ละตัวชี้วัดมี:
   - Dropdown เลือกระดับ **As-Is** (สถานะปัจจุบัน: 1-4)
   - Dropdown เลือกระดับ **To-Be** (เป้าหมาย: 1-4)
   - ตาราง reference แสดงคำอธิบายทุกระดับ
   - ช่องกรอก evidence note (หลักฐาน)
5. **Progress bar** ด้านบน — แสดงจำนวนตัวชี้วัดที่กรอกแล้ว / ทั้งหมด
6. กดบันทึก → `PUT /api/assessments/:id/scores` (bulk upsert ทุกตัวชี้วัด)

**API:**
- `GET /api/master/categories` → master data ทั้งหมด (public, ไม่ต้อง login)
- `GET /api/assessments/:id/scores` → คะแนนที่กรอกไว้
- `PUT /api/assessments/:id/scores` → บันทึกคะแนน (array of scores)

**ข้อมูลที่ส่ง (PUT):**
```json
[
  { "indicator_id": 1, "as_is_score": 2, "to_be_score": 3, "evidence_note": "มี KPI บางส่วน" },
  { "indicator_id": 2, "as_is_score": 1, "to_be_score": 3, "evidence_note": "" },
  ...
]
```

---

#### 6. Assessment Result (`/assessments/:id/result`) → `pages/AssessmentResult.jsx`

**หน้าที่:** แสดงผลการประเมิน พร้อม chart และตาราง

**การทำงาน:**
1. โหลดข้อมูล assessment + scores
2. คำนวณ:
   - **ค่าเฉลี่ย As-Is** (ทุกตัวชี้วัดที่กรอก)
   - **ค่าเฉลี่ย To-Be**
   - **Gap เฉลี่ย** (To-Be − As-Is)
3. แสดง **Stat Cards** 3 ใบ (As-Is, To-Be, Gap)
4. แสดง **Spider Chart (Radar Chart)** — คะแนนเฉลี่ยรายหมวด (5 แกน)
   - สีน้ำเงิน = As-Is, สีเขียว = To-Be
5. แสดง **ตารางคะแนน** รายตัวชี้วัด (รหัส, ชื่อ, As-Is, To-Be, Gap, หลักฐาน)
6. ปุ่ม "ยืนยันการประเมิน" → เปลี่ยนสถานะเป็น `completed` → `PATCH /api/assessments/:id/complete`
7. ปุ่ม "PDF Report" → ดาวน์โหลด PDF → `GET /api/assessments/:id/export-pdf`
8. ปุ่ม "Excel" → ดาวน์โหลด Excel → `GET /api/assessments/:id/export`
9. ปุ่ม "จัดลำดับ OFI →" → ไปหน้า Priority OFI

**API:**
- `GET /api/assessments/:id` → ข้อมูล assessment
- `GET /api/assessments/:id/scores` → คะแนนทั้งหมด
- `PATCH /api/assessments/:id/complete` → ยืนยัน (เปลี่ยน status → completed)
- `GET /api/assessments/:id/export` → ดาวน์โหลด Excel
- `GET /api/assessments/:id/export-pdf` → ดาวน์โหลด PDF

---

#### 7. Priority OFI (`/assessments/:id/priority`) → `pages/PriorityOFI.jsx`

**หน้าที่:** จัดลำดับ Opportunity for Improvement

**การทำงาน:**
1. โหลดคะแนนที่มี Gap (To-Be > As-Is) → แสดงเป็นตัวชี้วัดที่ต้องปรับปรุง
2. แต่ละตัวชี้วัด ให้กรอก:
   - **Potential** (1-5) — ศักยภาพในการปรับปรุง
   - **Resource** (1-5) — ทรัพยากรที่ต้องใช้
3. ระบบคำนวณ **P/R Ratio** = Potential ÷ Resource
4. จัดลำดับอัตโนมัติ (P/R สูงสุด = ลำดับ 1)
5. แสดง **Top 3** พร้อม medal icon (ทอง, เงิน, ทองแดง)
6. กดบันทึก → `PUT /api/assessments/:id/priority` (bulk upsert)

**API:**
- `GET /api/assessments/:id/priority` → ข้อมูล priority ที่บันทึกไว้
- `PUT /api/assessments/:id/priority` → บันทึก (คำนวณ P/R ratio + rank ฝั่ง backend)

**ข้อมูลที่ส่ง (PUT):**
```json
[
  { "indicator_id": 5, "potential": 4, "resource": 2 },
  { "indicator_id": 8, "potential": 3, "resource": 3 },
  ...
]
```

---

#### 8. Improvement Plan (`/assessments/:id/plans`) → `pages/ImprovementPlan.jsx`

**หน้าที่:** สร้างแผนพัฒนาโครงการ

**การทำงาน:**
1. โหลดรายการแผนที่มีอยู่ → `GET /api/assessments/:id/plans`
2. แสดงเป็น cards พร้อม:
   - ชื่อโครงการ, ตัวชี้วัด, วัตถุประสงค์
   - ปุ่มแก้ไข / ลบ
3. กดสร้างใหม่ → เปิด form:
   - เลือกตัวชี้วัดที่เกี่ยวข้อง
   - กรอก: ชื่อโครงการ, รหัส, วัตถุประสงค์, ผลลัพธ์ที่คาดหวัง, วิธีดำเนินการ, วันเริ่ม/สิ้นสุด
   - เลือกลักษณะโครงการ: Productivity / Efficiency / Safety / อื่นๆ
   - เลือกความช่วยเหลือที่ต้องการ: เงินทุน / ที่ปรึกษา / R&D / อื่นๆ
4. กดบันทึก → `POST /api/assessments/:id/plans` (สร้าง) หรือ `PUT /api/assessments/:id/plans/:planId` (แก้ไข)
5. กดลบ → Modal ยืนยัน → `DELETE /api/assessments/:id/plans/:planId`

**API:**
- `GET /api/assessments/:id/plans` → รายการแผน
- `POST /api/assessments/:id/plans` → สร้างใหม่
- `PUT /api/assessments/:id/plans/:planId` → แก้ไข
- `DELETE /api/assessments/:id/plans/:planId` → ลบ

---

#### 9. Admin Dashboard (`/admin`) → `pages/AdminDashboard.jsx`

**หน้าที่:** หน้าสำหรับผู้ดูแลระบบ — ดูภาพรวมทั้งระบบ

**การทำงาน:**
1. โหลดสถิติ → `GET /api/admin/stats`
2. โหลดรายการองค์กร → `GET /api/admin/organizations`
3. แสดง **Stat Cards** 4 ใบ: จำนวนองค์กร, การประเมินทั้งหมด, ประเมินเสร็จ, จำนวน users
4. แสดง **ตารางองค์กร** พร้อม: ชื่อ, เจ้าของ, ขนาด, จังหวัด, พนักงาน, สถานะ assessment ล่าสุด

**API:**
- `GET /api/admin/stats` → `{ totalOrgs, totalAssessments, completedAssessments, totalUsers }`
- `GET /api/admin/organizations` → รายการองค์กรพร้อมข้อมูล user + assessment ล่าสุด

**การป้องกัน:** ใช้ `verifyToken` + `requireAdmin` middleware — ถ้าไม่ใช่ admin จะได้ 403

---

#### 10. Compare Year-over-Year (`/compare`) → `pages/CompareYoY.jsx`

**หน้าที่:** เปรียบเทียบผลการประเมินข้ามปี — แสดงพัฒนาการด้วย chart ซ้อนกันหลายปี

**การทำงาน:**
1. โหลดรายการ assessment ทั้งหมด → `GET /api/assessments` → กรองเฉพาะ `completed`
2. แสดง Year Selector — toggle chip buttons เลือกปีที่ต้องการเปรียบเทียบ (default: 2 ปีล่าสุด)
3. เรียก compare API → `GET /api/assessments/compare?ids=X,Y` → ได้ scores ทุกปีในครั้งเดียว
4. แสดง **Stat Cards** 3 ใบ: คะแนนเฉลี่ยล่าสุด, เปลี่ยนแปลง ↑/↓, หมวดที่ดีขึ้น/แย่ลง
5. แสดง **Radar Chart ซ้อนกัน** — แต่ละปีเป็น polygon สีต่างกัน (toggle As-Is / To-Be)
6. แสดง **Bar Chart** — กลุ่มแท่งเทียบรายหมวด
7. แสดง **Comparison Table** — ตารางรายตัวชี้วัด + delta (ลูกศร ↑ เขียว / ↓ แดง)
8. ถ้า completed < 2 → แสดง EmptyState

**API:**
- `GET /api/assessments` → รายการ assessment
- `GET /api/assessments/compare?ids=X,Y` → scores ทุก assessment ที่ระบุ

---

## 7. API Endpoints — สรุปทั้งหมด

### Auth (`/api/auth`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| POST | `/api/auth/register` | - | สมัครสมาชิก |
| POST | `/api/auth/login` | - | เข้าสู่ระบบ |

### Organizations (`/api/organizations`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/organizations/me` | JWT | ดึงข้อมูลองค์กรของตัวเอง |
| POST | `/api/organizations` | JWT | สร้างองค์กรใหม่ |
| PUT | `/api/organizations/:id` | JWT (owner) | แก้ไขข้อมูลองค์กร |

### Assessments (`/api/assessments`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/assessments` | JWT | รายการ assessment ของ user |
| GET | `/api/assessments/:id` | JWT (owner/admin) | ดูข้อมูล assessment |
| POST | `/api/assessments` | JWT | สร้าง assessment ใหม่ |
| PATCH | `/api/assessments/:id/complete` | JWT (owner) | ยืนยัน → status=completed |

### Scores (`/api/assessments`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/assessments/:id/scores` | JWT | ดึงคะแนนทั้งหมด |
| PUT | `/api/assessments/:id/scores` | JWT (owner) | บันทึกคะแนน (bulk upsert) |

### Priority (`/api/assessments`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/assessments/:id/priority` | JWT | ดึง priority OFI |
| PUT | `/api/assessments/:id/priority` | JWT (owner) | บันทึก priority (bulk upsert + คำนวณ rank) |

### Plans (`/api/assessments`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/assessments/:id/plans` | JWT | รายการแผนพัฒนา |
| POST | `/api/assessments/:id/plans` | JWT (owner) | สร้างแผนใหม่ |
| PUT | `/api/assessments/:id/plans/:planId` | JWT (owner) | แก้ไขแผน |
| DELETE | `/api/assessments/:id/plans/:planId` | JWT (owner) | ลบแผน |

### Master Data (`/api/master`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/master/categories` | - | ดึง master data (หมวด + ตัวชี้วัด + ระดับ) |

### Admin (`/api/admin`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/admin/stats` | JWT + admin | สถิติรวมทั้งระบบ |
| GET | `/api/admin/organizations` | JWT + admin | รายการองค์กรทั้งหมด |

### Compare (`/api/assessments`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/assessments/compare?ids=1,2,3` | JWT (owner/admin) | ดึง scores หลาย assessment เปรียบเทียบ |

### Export (`/api/assessments`)

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/assessments/:id/export` | JWT (owner/admin) | ดาวน์โหลด Excel |
| GET | `/api/assessments/:id/export-pdf` | JWT (owner/admin) | ดาวน์โหลด PDF |

### Health Check

| Method | Path | Auth | คำอธิบาย |
|--------|------|------|---------|
| GET | `/api/health` | - | เช็คว่า server ทำงานอยู่ |

---

## 8. Master Data — เกณฑ์การประเมิน

ระบบประเมินความพร้อมใน **5 หมวด** (Categories) รวม **18 ตัวชี้วัด** (Indicators) แต่ละตัวชี้วัดมี **4 ระดับ** (Levels)

### ระดับคะแนน (ทุกตัวชี้วัด)

| Level | ความหมาย |
|-------|---------|
| 1 | ยังไม่มี / ไม่ได้เริ่ม |
| 2 | เริ่มต้น / กำหนดไว้แล้วแต่ยังไม่ปฏิบัติจริง |
| 3 | ปฏิบัติจริง / มีการวัดผล |
| 4 | ปรับปรุงต่อเนื่อง / ระดับสากล |

### หมวดและตัวชี้วัด

#### หมวด 1: กลยุทธ์องค์กรดิจิทัล (Digital Strategy)

| รหัส | ตัวชี้วัด (ไทย) | ตัวชี้วัด (อังกฤษ) |
|------|-----------------|-------------------|
| 1.1 | ระดับของกลยุทธ์การดำเนินงานดิจิทัล | Level of Digital Operational Strategy |
| 1.2 | การกำหนดเป้าหมายและตัวชี้วัดด้านดิจิทัล | Digital Goal & KPI Setting |
| 1.3 | การลงทุนและงบประมาณด้านเทคโนโลยีดิจิทัล | Digital Technology Investment & Budget |

#### หมวด 2: บุคลากรองค์กรดิจิทัล (Digital Workforce)

| รหัส | ตัวชี้วัด (ไทย) | ตัวชี้วัด (อังกฤษ) |
|------|-----------------|-------------------|
| 2.1 | ทักษะและความสามารถดิจิทัลของบุคลากร | Digital Skills & Competency |
| 2.2 | การพัฒนาและฝึกอบรมด้านดิจิทัล | Digital Training & Development |
| 2.3 | วัฒนธรรมและภาวะผู้นำด้านดิจิทัล | Digital Culture & Leadership |

#### หมวด 3: เทคโนโลยีดิจิทัล (Digital Technology)

| รหัส | ตัวชี้วัด (ไทย) | ตัวชี้วัด (อังกฤษ) |
|------|-----------------|-------------------|
| 3.1 | โครงสร้างพื้นฐานเครือข่ายและการเชื่อมต่อ | Network Infrastructure & Connectivity |
| 3.2 | ระบบอัตโนมัติและหุ่นยนต์ | Automation & Robotics |
| 3.3 | IoT และเซ็นเซอร์อัจฉริยะ | IoT & Smart Sensors |
| 3.4 | ระบบซอฟต์แวร์การผลิต (ERP/MES/SCADA) | ERP/MES/SCADA Systems |
| 3.5 | ความมั่นคงปลอดภัยทางไซเบอร์ | Cybersecurity |
| 3.6 | การวิเคราะห์ข้อมูลและปัญญาประดิษฐ์ | Data Analytics & AI |

#### หมวด 4: การผลิตและการทำงานแบบดิจิทัล (Digital Manufacturing & Operations)

| รหัส | ตัวชี้วัด (ไทย) | ตัวชี้วัด (อังกฤษ) |
|------|-----------------|-------------------|
| 4.1 | กระบวนการผลิตแบบดิจิทัล | Digital Manufacturing Process |
| 4.2 | การจัดการคุณภาพแบบดิจิทัล | Digital Quality Management |
| 4.3 | การบำรุงรักษาเชิงพยากรณ์ | Predictive Maintenance |
| 4.4 | การจัดการห่วงโซ่อุปทานดิจิทัล | Digital Supply Chain Management |

#### หมวด 5: เครือข่ายการผลิตและการทำงานแบบดิจิทัล (Digital Manufacturing Network)

| รหัส | ตัวชี้วัด (ไทย) | ตัวชี้วัด (อังกฤษ) |
|------|-----------------|-------------------|
| 5.1 | การเชื่อมต่อและแบ่งปันข้อมูลกับคู่ค้าทางดิจิทัล | Digital Partner Connectivity |
| 5.2 | แพลตฟอร์มและระบบนิเวศดิจิทัล | Digital Platform & Ecosystem |

---

## 9. ฟีเจอร์ส่งออกรายงาน (Export)

### Excel Export

**Endpoint:** `GET /api/assessments/:id/export`
**Library:** ExcelJS
**ไฟล์:** `backend/src/routes/export.js`

สร้างไฟล์ `.xlsx` ที่มี 3 sheets:
1. **สรุปการประเมิน** — ข้อมูลองค์กร + สรุปคะแนน
2. **คะแนนรายตัวชี้วัด** — ตารางคะแนนทุกตัว จัดกลุ่มตามหมวด
3. **แผนพัฒนา** — รายการโครงการพัฒนาทั้งหมด

### PDF Export

**Endpoint:** `GET /api/assessments/:id/export-pdf`
**Library:** PDFKit
**ไฟล์:** `backend/src/routes/exportPdf.js`

สร้างไฟล์ `.pdf` ที่มี 4+ หน้า:
1. **Cover + Summary** — ข้อมูลองค์กร, Stat Cards 3 ใบ, Radar Chart (vector)
2. **คะแนนรายตัวชี้วัด** — ตาราง score จัดกลุ่มตามหมวด + auto page break
3. **Priority OFI** — ตาราง ranking (ถ้ามีข้อมูล)
4. **แผนพัฒนา** — Plan cards (ถ้ามีข้อมูล)

**Features:**
- ฟอนต์ Tahoma รองรับภาษาไทย
- Radar Chart วาดด้วย vector graphics (ไม่ใช่ภาพ)
- Footer ทุกหน้า (ชื่อระบบ + เลขหน้า)
- Color-coded: As-Is สีน้ำเงิน, To-Be สีเขียว, Gap สีส้ม

---

## 10. โครงสร้างไฟล์โปรเจกต์

```
Project Real/
├── .env                          # Environment variables
├── docker-compose.yml            # Docker containers configuration
├── nginx/
│   └── nginx.conf                # Nginx reverse proxy config
│
├── backend/
│   ├── package.json
│   ├── Dockerfile
│   ├── prisma/
│   │   ├── schema.prisma         # Database schema (Prisma ORM)
│   │   └── seed.js               # Master data seeder (5 categories, 18 indicators)
│   └── src/
│       ├── app.js                # Express app entry point + route registration
│       ├── middleware/
│       │   └── auth.js           # JWT verifyToken + requireAdmin middleware
│       └── routes/
│           ├── auth.js           # POST /register, /login
│           ├── organizations.js  # GET /me, POST /, PUT /:id
│           ├── assessments.js    # GET /, GET /:id, POST /, PATCH /:id/complete
│           ├── scores.js         # GET /:id/scores, PUT /:id/scores
│           ├── priority.js       # GET /:id/priority, PUT /:id/priority
│           ├── plans.js          # GET/POST/PUT/DELETE /:id/plans
│           ├── master.js         # GET /categories (public)
│           ├── admin.js          # GET /stats, GET /organizations (admin only)
│           ├── export.js         # GET /:id/export (Excel)
│           ├── exportPdf.js      # GET /:id/export-pdf (PDF)
│           └── compare.js        # GET /compare?ids= (เปรียบเทียบรายปี)
│
└── frontend/
    ├── package.json
    ├── Dockerfile
    ├── vite.config.js            # Dev server + proxy config
    ├── tailwind.config.js        # Tailwind: animations, colors, fonts
    ├── index.html
    └── src/
        ├── main.jsx              # App entry: ToastProvider → App
        ├── index.css             # Tailwind + custom component classes
        ├── api/
        │   └── axios.js          # Axios instance + JWT interceptor
        ├── contexts/
        │   └── AuthContext.jsx   # Auth state: user, login(), logout()
        ├── components/
        │   ├── Layout.jsx        # Responsive sidebar + mobile menu
        │   └── ui/
        │       ├── Skeleton.jsx  # Loading placeholders (Card/Table/Stat)
        │       ├── Toast.jsx     # Toast notification system
        │       ├── PageHeader.jsx# Reusable page header
        │       ├── StatCard.jsx  # Stat card with icon
        │       ├── Badge.jsx     # Status badge (7 variants)
        │       ├── Modal.jsx     # Confirmation dialog
        │       └── EmptyState.jsx# Empty state placeholder
        └── pages/
            ├── Login.jsx         # หน้าเข้าสู่ระบบ
            ├── Register.jsx      # หน้าสมัครสมาชิก
            ├── AssessmentList.jsx# หน้าหลัก: รายการแบบประเมิน
            ├── OrgProfile.jsx    # กรอกข้อมูลองค์กร
            ├── AssessmentForm.jsx# ทำแบบประเมิน (5 tabs, 18 indicators)
            ├── AssessmentResult.jsx# ผลการประเมิน + chart + export
            ├── PriorityOFI.jsx   # จัดลำดับ OFI
            ├── ImprovementPlan.jsx# แผนพัฒนา
            ├── CompareYoY.jsx    # เปรียบเทียบผลประเมินรายปี
            └── AdminDashboard.jsx# Admin: สถิติ + รายการองค์กร
```

---

## 11. วิธี Run โปรเจกต์

### วิธีที่ 1: Development Mode (แนะนำ)

**ต้องการ:** Node.js 18+, MySQL 8.0 (หรือ Docker สำหรับ MySQL)

```bash
# 1. เริ่ม MySQL (ใช้ Docker)
docker compose up mysql -d

# 2. ติดตั้ง dependencies
cd backend && npm install
cd ../frontend && npm install

# 3. Setup database
cd ../backend
npx prisma db push        # สร้างตาราง
npm run seed               # เพิ่ม master data + admin account

# 4. รัน backend + frontend (เปิด 2 terminal)
# Terminal 1:
cd backend && npm run dev   # → localhost:3000

# Terminal 2:
cd frontend && npm run dev  # → localhost:5173
```

เปิด Browser ที่ `http://localhost:5173`

### วิธีที่ 2: Docker Compose (ทั้งระบบ)

```bash
docker compose up --build -d
```

เปิด Browser ที่ `http://localhost` (port 80)

**หมายเหตุ:** ต้องแก้ `DATABASE_URL` ใน docker-compose.yml ให้ใช้ `mysql:3306` แทน `localhost:3306` สำหรับ backend container

### Test Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@id4mas.local` | `Admin@1234` |

ผู้ใช้ทั่วไปสามารถสมัครเองผ่านหน้า Register

### Environment Variables (.env)

| Variable | คำอธิบาย | ตัวอย่าง |
|----------|---------|---------|
| `DATABASE_URL` | MySQL connection string | `mysql://user:pass@localhost:3306/id4mas_db` |
| `JWT_SECRET` | Secret key สำหรับ sign JWT | `change_this_to_a_very_long_random_secret` |
| `JWT_EXPIRES_IN` | อายุ token | `7d` |
| `PORT` | Backend port | `3000` |
| `MYSQL_DATABASE` | ชื่อ database | `id4mas_db` |
| `MYSQL_USER` | MySQL username | `id4mas_user` |
| `MYSQL_PASSWORD` | MySQL password | `id4mas_pass` |
| `MYSQL_ROOT_PASSWORD` | MySQL root password | `rootpassword123` |
