# สรุปการ Redesign Frontend — ID4MAS Modern UI

## ภาพรวม

ปรับปรุง UI ของระบบ ID4MAS ให้ทันสมัยขึ้น โดยคง **TailwindCSS** เป็น framework หลัก  
ไม่เพิ่ม library ใหม่ — ใช้เครื่องมือที่มีอยู่: TailwindCSS, clsx, Lucide React icons

> **ดูเอกสารอธิบายการทำงานทั้งระบบ:** [`SYSTEM_DOCS.md`](../SYSTEM_DOCS.md) (architecture, database, API, flow การใช้งาน, วิธี run)

---

## สิ่งที่เป���ี่ยนแปลง

### 1. Tailwind Config + CSS พื้นฐาน

| ไฟล์ | รายละเอียด |
|------|-----------|
| `tailwind.config.js` | เพิ่ม animation keyframes 5 แบบ (`fadeIn`, `slideInLeft`, `slideUp`, `slideDown`, `shimmer`), ขยาย primary color ครบ 50-900, เพิ่ม fontFamily สำหรับ Sarabun |
| `src/index.css` | อัปเดต `.btn-primary` เป็น gradient + shadow + active scale, เพิ่ม `.card-hover` (hover lift effect), `.btn-ghost` (icon button), `.skeleton` (loading shimmer) |

### 2. Reusable UI Components ใหม่ 7 ไฟล์

สร้างไว้ใน `src/components/ui/`

| Component | ไฟล์ | คำอธิบาย |
|-----------|------|---------|
| **Skeleton** | `ui/Skeleton.jsx` | Loading placeholder 3 แบบ: `CardSkeleton`, `TableSkeleton`, `StatSkeleton` — ใช้ shimmer animation แทนข้อความ "กำลังโหลด..." |
| **Toast** | `ui/Toast.jsx` | ระบบ Toast notification ที่มุมขวาล่าง — รองรับ 3 variants: success (เขียว), error (แดง), info (น้ำเงิน) — auto-dismiss 3 วินาที — ใช้ Context + `useToast()` hook |
| **PageHeader** | `ui/PageHeader.jsx` | Header มาตรฐานที่ใช้ซ้ำทุกหน้า — รับ `title`, `subtitle`, `children` (action buttons) |
| **StatCard** | `ui/StatCard.jsx` | การ์ดสถิติพร้อม icon, ตัวเลข, label — มี hover lift effect — ใช้ใน AssessmentResult (3 ใบ) และ AdminDashboard (4 ใบ) |
| **Badge** | `ui/Badge.jsx` | Badge 7 variants: `draft`, `completed`, `info`, `warning`, `error`, `purple`, `gray` — แทนที่ inline badge ทุกที่ |
| **Modal** | `ui/Modal.jsx` | Confirmation dialog — backdrop blur + centered card + slide-up animation — แทนที่ `window.confirm()` |
| **EmptyState** | `ui/EmptyState.jsx` | Empty state พร้อม icon, title, description, action button — ใช้ซ้ำใน AssessmentList, ImprovementPlan |

### 3. Layout — Responsive Sidebar + Mobile Menu

| ไฟล์ | `src/components/Layout.jsx` |
|------|----------------------------|

**ก่อน:** Sidebar ขาว `w-60` ตายตัว ไม่มี mobile menu

**หลัง:**
- Sidebar gradient สีน้ำเงิน-indigo (`from-blue-700 via-blue-800 to-indigo-900`)
- User avatar วงกลมพร้อมชื่อ + อีเมล
- Nav items มี chevron + transition hover
- **Desktop (lg+):** Sidebar `w-64` แสดงตลอดเป็น fixed position
- **Mobile (<lg):** ซ่อน sidebar, แสดง hamburger ที่ sticky top bar
  - กด hamburger → sidebar slide-in จากซ้าย + backdrop overlay มืด
  - กด backdrop หรือเปลี่ยนหน้า → ปิด sidebar อัตโนมัติ
- Top bar บน mobile: glassmorphism (`bg-white/80 backdrop-blur-md`)

### 4. หน้า Login + Register

| ไฟล์ | `src/pages/Login.jsx`, `src/pages/Register.jsx` |
|------|------------------------------------------------|

**ก่อน:** พื้นหลัง gradient อ่อน, card ขาวธรรมดา

**หลัง:**
- พื้นหลัง gradient เข้ม (`from-blue-600 via-blue-700 to-indigo-900`)
- ลูกบอล decorative เบลอเป็น background
- Logo area: icon Factory ใน glassmorphism box
- Card: `bg-white/95 backdrop-blur-sm shadow-2xl`
- ปุ่ม submit: แสดง loading spinner (`Loader2` หมุน) แทนข้อความ
- Error message: กล่องแดงพร้อม icon `AlertCircle`
- ทั้งหน้ามี `animate-fade-in`

### 5. หน้า Dashboard (AssessmentList)

| ไฟล์ | `src/pages/AssessmentList.jsx` |
|------|-------------------------------|

- ใช้ `PageHeader`, `EmptyState`, `Badge`, `CardSkeleton`
- Assessment cards มี colored left border (`border-l-4`)
  - Draft → `border-l-yellow-400`
  - Completed → `border-l-green-400`
- ปุ่ม action มี icon (FileText, BarChart3, Target, Wrench)
- Responsive: ซ่อนข้อความปุ่มบน mobile แสดงแค่ icon
- Form สร้างใหม่: gradient background `from-blue-50 to-indigo-50` + slide-down animation

### 6. หน้าผลการประเมิน (AssessmentResult)

| ไฟล์ | `src/pages/AssessmentResult.jsx` |
|------|--------------------------------|

- Summary cards ใช้ `StatCard` component พร้อม icon (BarChart3, TrendingUp, TrendingDown)
- Radar chart: เพิ่ม strokeDasharray, strokeWidth
- Score table: zebra striping (`bg-gray-50/50`), hover สีฟ้าอ่อน, rounded header
- Loading ใช้ `CardSkeleton`

### 7. หน้า Admin Dashboard

| ไฟล์ | `src/pages/AdminDashboard.jsx` |
|------|-------------------------------|

- Stat cards ใช้ `StatCard` component
- Loading ใช้ `StatSkeleton` + `TableSkeleton`
- Table responsive: ซ่อนบาง column ตาม breakpoint
  - `hidden md:table-cell` สำหรับเจ้าของ
  - `hidden lg:table-cell` สำหรับจังหวัด, พนักงาน
  - `hidden sm:table-cell` สำหรับขนาด
- ใช้ `Badge` component แทน inline styling

### 8. หน้าแผนปรับปรุง (ImprovementPlan)

| ไฟล์ | `src/pages/ImprovementPlan.jsx` |
|------|-------------------------------|

- ใช้ `Modal` component ยืนยันการลบ แทน `window.confirm()`
- ใช้ `Toast` แจ้งผลบันทึก/ลบ/แก้ไข
- ใช้ `EmptyState` เมื่อยังไม่มีแผน
- Plan cards มี `border-l-4 border-l-blue-400`
- ปุ่ม action ใช้ `.btn-ghost`
- Tags ใช้ `Badge` component
- Form: gradient background + slide-down animation
- Expand/collapse มี `animate-fade-in`

### 9. หน้าข้อมูลสถานประกอบการ (OrgProfile)

| ไฟล์ | `src/pages/OrgProfile.jsx` |
|------|---------------------------|

- ใช้ `Toast` แทน inline success/error message
- ใช้ `PageHeader`, `CardSkeleton`
- แต่ละ section card มี colored top border
  - ชื่อ → `border-t-blue-500`
  - สำนักงาน → `border-t-indigo-500`
  - โรงงาน → `border-t-purple-500`
  - กิจการ → `border-t-green-500`
- ช่องที่อยู่โรงงาน: `animate-fade-in` เมื่อเปิด
- ปุ่มบันทึก: loading spinner icon

### 10. หน้าแบบประเมิน (AssessmentForm)

| ไฟล์ | `src/pages/AssessmentForm.jsx` |
|------|------------------------------|

- **Progress bar ใหม่**: แสดงจำนวนตัวชี้วัดที่กรอกแล้ว / ทั้งหมด พร้อม gradient bar
- Indicator card ที่กรอกครบ: `border-l-4 border-l-green-400` + checkmark icon
- Code badge: gradient (`from-blue-600 to-blue-700`) + shadow
- Tab bar: active tab มี `scale-[1.02]`, inactive มี `hover:bg-white/50`
- Level selector dropdown: `animate-slide-up` + `shadow-xl`
- Level reference grid: responsive `grid-cols-2 lg:grid-cols-4`
- เปลี่ยน tab: `animate-fade-in` ทั้ง section
- ใช้ `Toast` แทน inline success message

### 11. หน้าจัดลำดับ OFI (PriorityOFI)

| ไฟล์ | `src/pages/PriorityOFI.jsx` |
|------|---------------------------|

- ใช้ `Toast`, `Badge`, `PageHeader`, `CardSkeleton`
- Section headers มี icon (Target, Trophy)
- Indicator cards: `hover:border-blue-200` transition
- Ranking medals: ใหญ่ขึ้น `w-8 h-8` + shadow สำหรับอันดับ 1
- P/R Ratio: แสดงใน badge box (`bg-blue-50 rounded`)
- อันดับ 1: highlight `bg-yellow-50 border-yellow-200 shadow-sm`

### 12. ToastProvider

| ไฟล์ | `src/main.jsx` |
|------|---------------|

- Wrap `<App />` ด้วย `<ToastProvider>` เพื่อให้ทุกหน้าเรียก `useToast()` ได้

---

## สรุปไฟล์ทั้งหมด

### ไฟล์ที่แก้ไข (12 ไฟล์)

| # | ไฟล์ | การเปลี่ยนแปลงหลัก |
|---|------|-------------------|
| 1 | `tailwind.config.js` | animation, colors, fontFamily |
| 2 | `src/index.css` | component classes ใหม่, skeleton |
| 3 | `src/main.jsx` | เพิ่ม ToastProvider |
| 4 | `src/components/Layout.jsx` | responsive sidebar, gradient, mobile menu |
| 5 | `src/pages/Login.jsx` | glassmorphism, gradient bg, spinner |
| 6 | `src/pages/Register.jsx` | เหมือน Login |
| 7 | `src/pages/AssessmentList.jsx` | PageHeader, EmptyState, Skeleton, colored cards |
| 8 | `src/pages/AssessmentResult.jsx` | StatCard, zebra table, animation |
| 9 | `src/pages/AdminDashboard.jsx` | StatCard, responsive table, Skeleton |
| 10 | `src/pages/ImprovementPlan.jsx` | Modal, Toast, Badge, EmptyState |
| 11 | `src/pages/OrgProfile.jsx` | Toast, colored sections, Skeleton |
| 12 | `src/pages/AssessmentForm.jsx` | progress bar, Toast, green checkmark |
| 13 | `src/pages/PriorityOFI.jsx` | Toast, Badge, icon headers, Skeleton |

### ไฟล์ที่สร้างใหม่ (7 ไฟล์)

| # | ไฟล์ | ขนาด |
|---|------|------|
| 1 | `src/components/ui/Skeleton.jsx` | ~40 บรรทัด |
| 2 | `src/components/ui/Toast.jsx` | ~60 บรรทัด |
| 3 | `src/components/ui/PageHeader.jsx` | ~10 บรรทัด |
| 4 | `src/components/ui/StatCard.jsx` | ~12 บรรทัด |
| 5 | `src/components/ui/Badge.jsx` | ~20 บรรทัด |
| 6 | `src/components/ui/Modal.jsx` | ~35 บรรทัด |
| 7 | `src/components/ui/EmptyState.jsx` | ~12 บรรทัด |

---

## เทคนิคที่ใช้

| เทคนิค | รายละเอียด |
|--------|-----------|
| **Glassmorphism** | `bg-white/95 backdrop-blur-sm` ใน Login card, mobile top bar |
| **Gradient** | ปุ่ม primary, sidebar, login background, code badge |
| **Animation** | `animate-fade-in` ทุกหน้า, `animate-slide-up` toast/dropdown, `animate-slide-down` form |
| **Skeleton Loading** | shimmer effect แทนข้อความ "กำลังโหลด..." |
| **Responsive Design** | mobile sidebar drawer, responsive table columns, icon-only buttons บน mobile |
| **Hover Effects** | card lift (`hover:-translate-y-0.5 hover:shadow-md`), button scale (`active:scale-[0.98]`) |
| **Toast System** | Context-based notification แทน inline alert messages |
| **Modal Dialog** | Backdrop blur + slide-up animation แทน `window.confirm()` |
| **Progress Tracking** | Progress bar ในหน้าแบบประเมิน, green checkmark เมื่อกรอกครบ |
| **Color Coding** | border-l-4 บ่งบอกสถานะ (เหลือง=draft, เขียว=completed, น้ำเงิน=plan) |

---

## Feature: PDF Export Report

### ภาพรวม

เพิ่มฟีเจอร์ **ส่งออกรายงาน PDF** จากหน้าผลการประเมิน (AssessmentResult) เป็นรายงานที่ออกแบบให้สวยงาม เหมาะสำหรับนำเสนอผู้บริหารหรือแนบในวิทยานิพนธ์

### Library ที่เพิ่ม

| Library | Version | วัตถุประสงค์ |
|---------|---------|-------------|
| `pdfkit` | latest | สร้างเอกสาร PDF ฝั่ง backend ด้วย Node.js |

### ไฟล์ที่เพิ่ม / แก้ไข

| ไฟล์ | การเปลี่ยนแปลง |
|------|---------------|
| `backend/src/routes/exportPdf.js` | **ไฟล์ใหม่** — API route สำหรับสร้าง PDF report |
| `backend/src/app.js` | เพิ่ม `exportPdfRoutes` ลงทะเบียน route |
| `frontend/src/pages/AssessmentResult.jsx` | เพิ่มปุ่ม "PDF Report" พร้อม loading state |

### API Endpoint

```
GET /api/assessments/:id/export-pdf
Authorization: Bearer <token>
Response: application/pdf (binary stream)
```

### โครงสร้าง PDF Report (4+ หน้า)

#### หน้า 1: Cover + Summary
- **Header Bar** — แถบน้ำเงินเข้ม พร้อมชื่อรายงาน + ชื่อระบบ ID4MAS + ชื่อสถานประกอบการ
- **ข้อมูลสถานประกอบการ** — ตารางข้อมูลองค์กร (ชื่อ, ที่อยู่, จังหวัด, ขนาดกิจการ, จำนวนพนักงาน, วันที่ประเมิน)
- **Stat Cards** — การ์ดสรุป 3 ใบ: As Is เฉลี่ย (น้ำเงิน), To Be เฉลี่ย (เขียว), Gap เฉลี่ย (ส้ม)
- **Radar Chart** — Spider chart วาดด้วย PDFKit vector graphics แสดงคะแนนเฉลี่ยรายหมวด As-Is vs To-Be พร้อม legend

#### หน้า 2+: คะแนนรายตัวชี้วัด
- ตาราง score ทุกตัวชี้วัด จัดกลุ่มตามหมวด (category sub-header สีฟ้าอ่อน)
- Columns: รหัส, ตัวชี้วัด, As Is, To Be, Gap, หลักฐาน
- Zebra striping, auto page break, re-draw header เมื่อขึ้นหน้าใหม่

#### หน้า 3+: Priority OFI (ถ้ามี)
- ตาราง priority ranking: ลำดับ, รหัส, ตัวชี้วัด, Potential, Resource, P/R Ratio
- Top 3 highlight ด้วยสีส้ม

#### หน้า 4+: แผนพัฒนา (ถ้ามี)
- Plan cards พร้อม accent bar สีน้ำเงิน + number badge
- แสดง: ชื่อโครงการ, ตัวชี้วัด, วัตถุประสงค์, ผลลัพธ์, วิธีดำเนินการ, ระยะเวลา

#### Footer ทุกหน้า
- เส้นแบ่ง + ข้อความ "ID4MAS" ซ้าย + เลขหน้า "หน้า X / N" ขวา

### Design Features ของ PDF

| เทคนิค | รายละเอียด |
|--------|-----------|
| **Thai Font** | ใช้ Tahoma (Windows built-in) รองรับภาษาไทยเต็ม |
| **Radar Chart** | วาดด้วย PDFKit vector paths — grid circles, axis lines, filled polygons, dots, legend |
| **Stat Cards** | Rounded rect + left accent bar + ค่าตัวเลขใหญ่ + label |
| **Auto Page Break** | ตรวจสอบพื้นที่เหลือก่อนเพิ่ม row — ถ้าไม่พอจะขึ้นหน้าใหม่พร้อม re-draw header |
| **Color Coding** | Gap > 0 แสดงสีส้ม, As Is สีน้ำเงิน, To Be สีเขียว, Priority Top 3 สีส้ม |
| **Buffered Pages** | ใช้ `bufferPages: true` เพื่อเพิ่ม footer ทุกหน้าหลังสร้างเนื้อหาเสร็จ |

### วิธีใช้งาน

1. เข้าหน้า **ผลการประเมิน** ของ assessment ที่ต้องการ
2. กดปุ่ม **"PDF Report"** (สีน้ำเงิน, icon FileText) ที่ด้านบนขวา
3. รอสักครู่ — ปุ่มจะแสดง loading spinner ขณะสร้างไฟล์
4. ไฟล์ PDF จะดาวน์โหลดอัตโนมัติ ชื่อ `ID4MAS_Report_<ปี>_<id>.pdf`

---

## Feature: Compare Year-over-Year (เปรียบเทียบผลรายปี)

### ภาพรวม

เพิ่มหน้า **เปรียบเทียบผลประเมินรายปี** สำหรับดูพัฒนาการของสถานประกอบการข้ามปี โดยแสดง Radar Chart ซ้อนกันหลายปี + Bar Chart + ตารางเปรียบเทียบรายตัวชี้วัด

### ไฟล์ที่เพิ่ม / แก้ไข

| ไฟล์ | การเปลี่ยนแปลง |
|------|---------------|
| `backend/src/routes/compare.js` | **ไฟล์ใหม่** — API route สำหรับดึง scores หลาย assessment ในครั้งเดียว |
| `backend/src/app.js` | เพิ่ม `compareRoutes` ลงทะเบียน route |
| `frontend/src/pages/CompareYoY.jsx` | **ไฟล์ใหม่** — หน้าเปรียบเทียบรายปี |
| `frontend/src/App.jsx` | เพิ่ม route `/compare` |
| `frontend/src/components/Layout.jsx` | เพิ่ม nav item "เปรียบเทียบรายปี" + icon `GitCompareArrows` |
| `frontend/src/pages/AssessmentList.jsx` | เพิ่มปุ่ม "เปรียบเทียบรายปี" ใน PageHeader (แสดงเมื่อมี completed >= 2) |

### API Endpoint

```
GET /api/assessments/compare?ids=1,2,3
Authorization: Bearer <token>
Response: { assessments: [...], scores: [...] }
```

- รับ query param `ids` เป็น comma-separated assessment IDs
- ตรวจ ownership: ทุก assessment ต้องเป็นขององค์กรเดียวกัน + user เป็นเจ้าของ
- Query scores ทุก assessment ในครั้งเดียว (1 Prisma query)
- Response รวม assessments metadata + scores ทั้งหมดพร้อม indicator/category data

### โครงสร้างหน้า CompareYoY

#### Year Selector
- แสดงเฉพาะ assessment ที่สถานะ `completed`
- Toggle chip buttons สีตามปี — กดเลือก/ยกเลิก
- Default: เลือก 2 ปีล่าสุดอัตโนมัติ
- ต้องเลือกอย่างน้อย 2 ปี ถึงจะแสดง chart

#### Stat Cards (3 ใบ)
- **คะแนนเฉลี่ยล่าสุด** — ค่าเฉลี่ย As-Is ของปีล่าสุดที่เลือก
- **เปลี่ยนแปลง** — delta จากปีก่อนหน้า (ลูกศร ↑ เขียว / ↓ แดง)
- **หมวดที่ดีขึ้น** — จำนวนหมวดที่คะแนนเฉลี่ยเพิ่มขึ้น vs ลดลง

#### Radar Chart (Spider Chart ซ้อนกัน)
- แต่ละปี = 1 polygon สีต่างกัน (น้ำเงิน, เขียว, เหลือง, แดง, ม่วง)
- 5 แกน = 5 หมวดการประเมิน
- Domain [0, 4]
- Toggle สลับ As-Is / To-Be

#### Bar Chart (กลุ่มแท่ง)
- X-axis: 5 หมวด
- แต่ละหมวด: แท่งเรียงตามปี (สีเดียวกับ radar)
- Y-axis: คะแนนเฉลี่ย [0, 4]

#### Comparison Table
- Columns: รหัส | ตัวชี้วัด | ปี 2567 | ปี 2568 | เปลี่ยนแปลง
- จัดกลุ่มตามหมวด (sub-header สีฟ้าอ่อน)
- คะแนนแสดงใน colored circle ตามสีของปี
- เปลี่ยนแปลง: ↑ เขียว (ดีขึ้น), ↓ แดง (แย่ลง), — เทา (เท่าเดิม)

#### Edge Cases
- มีไม่ถึง 2 assessment ที่ completed → แสดง EmptyState พร้อมลิงก์ไปหน้าประเมิน
- Loading → CardSkeleton

### วิธีใช้งาน

1. ทำแบบประเมินอย่างน้อย **2 ปี** แล้วกด "ยืนยันการประเมิน" ในแต่ละปี
2. เข้าหน้า **"เปรียบเทียบรายปี"** จาก sidebar หรือปุ่มในหน้าภาพรวม
3. เลือกปีที่ต้องการเปรียบเทียบ (toggle chip buttons)
4. ดู Spider Chart ซ้อนกัน + Bar Chart + ตารางเปรียบเทียบ
5. กด toggle "As Is / To Be" บน Radar Chart เพื่อสลับมุมมอง
