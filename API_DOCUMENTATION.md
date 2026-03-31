# ID4MAS Backend & API Documentation

## ภาพรวมของ Backend (Backend Overview)
ระบบ Backend ถูกพัฒนาด้วย **Node.js** และ **Express.js** โดยใช้ **Prisma ORM** ในการจัดการฐานข้อมูล **MySQL** 
มีการใช้ **JSON Web Token (JWT)** ในการยืนยันตัวตน (Authentication) และมีการแบ่งสิทธิ์ผู้ใช้ระหว่าง `member` และ `admin`

### เทคโนโลยีหลัก
- **Framework**: Express.js
- **Database**: MySQL (เชื่อมต่อผ่าน Prisma ORM)
- **Security**: `bcryptjs` (สำหรับเข้ารหัสรหัสผ่าน), `jsonwebtoken` (สำหรับการทำ Authentication)
- **CORS**: รองรับ Cross-Origin Resource Sharing สำหรับให้ Frontend ส่งคำขอข้ามโดเมนได้

---

## สรุป API ทั้งหมด (API Endpoints Summary)

| Endpoint | Method | Auth Required | Role | Description |
| -------- | ------ | ------------- | ---- | ----------- |
| `/api/health` | GET | No | Any | ตรวจสอบสถานะของ API |
| `/api/auth/register` | POST | No | Any | สมัครสมาชิกใหม่ |
| `/api/auth/login` | POST | No | Any | เข้าสู่ระบบ |
| `/api/organizations/me` | GET | Yes | Any | ดึงข้อมูลสถานประกอบการของผู้ใช้ที่ล็อกอินอยู่ |
| `/api/organizations` | POST | Yes | Any | เพิ่มข้อมูลสถานประกอบการ |
| `/api/organizations/:id` | PUT | Yes | Any | แก้ไขข้อมูลสถานประกอบการ |
| `/api/assessments` | GET | Yes | Any | ดึงรายการประเมินทั้งหมดของสถานประกอบการ |
| `/api/assessments` | POST | Yes | Any | สร้างรายการประเมินใหม่ |
| `/api/assessments/:id` | GET | Yes | Any | ดึงข้อมูลการประเมินตาม ID |
| `/api/assessments/:id/complete` | PATCH | Yes | Any | อัปเดตสถานะการประเมินเป็น completed ยืนยันผล |
| `/api/assessments/:id/scores` | GET | Yes | Any | ดึงข้อมูลคะแนนของการประเมิน |
| `/api/assessments/:id/scores` | PUT | Yes | Any | บันทึก/อัปเดตคะแนน (Bulk Upsert แบบส่งไปทีหลายรายการ) |
| `/api/assessments/:id/priority` | GET | Yes | Any | ดึงข้อมูลลำดับความสำคัญสำหรับการปรับปรุง (OFI) |
| `/api/assessments/:id/priority` | PUT | Yes | Any | บันทึก/อัปเดตลำดับความสำคัญ (Bulk Upsert) |
| `/api/assessments/:id/plans` | GET | Yes | Any | ดึงรายการแผนงานปรับปรุงทั้งหมดของการประเมิน |
| `/api/assessments/:id/plans` | POST | Yes | Any | สร้างแผนงานปรับปรุงใหม่ |
| `/api/assessments/:id/plans/:planId`| PUT | Yes | Any | แก้ไขข้อมูลแผนงานปรับปรุง |
| `/api/assessments/:id/plans/:planId`| DELETE| Yes | Any | ลบแผนงานปรับปรุงออกจากระบบ |
| `/api/master/categories` | GET | No | Any | ดึงข้อมูล Master Data: หมวดหมู่และตัวชี้วัดทั้งหมด |
| `/api/admin/organizations` | GET | Yes | Admin | ดึงข้อมูลสถานประกอบการทั้งหมดในระบบ (สำหรับ Admin) |
| `/api/admin/stats` | GET | Yes | Admin | ดึงภาพรวมสถิติ จำนวนผู้ใช้และงานประเมิน (สำหรับ Admin) |

---

## ตัวอย่างการใช้งานและผลลัพธ์ (Examples & Responses)

> **หมายเหตุ**: สำหรับ API ที่ต้องการ Auth (`Yes`), ต้องแนบ Header ดังนี้:
> `Authorization: Bearer <your_jwt_token>`

### 1. Authentication (`/api/auth`)

#### 1.1 `POST /api/auth/login`
- **Description**: เข้าสู่ระบบเพื่อรับ Token ประจำตัว
- **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5...",
    "user": {
      "user_id": 1,
      "first_name": "Somchai",
      "last_name": "Jaidee",
      "email": "user@example.com",
      "role": "member"
    }
  }
  ```

### 2. สถานประกอบการ (`/api/organizations`)

#### 2.1 `GET /api/organizations/me`
- **Description**: ดึงฐานข้อมูลองค์กรของฉันตาม user ที่ใช้ Token
- **Response (200 OK) กรณีมีข้อมูลแล้ว**:
  ```json
  {
    "org_id": 1,
    "user_id": 1,
    "org_name": "บริษัท ทดสอบ จำกัด",
    "industry_type": "การผลิต",
    "employee_count": 50,
    "created_at": "2026-03-31T00:00:00.000Z",
    "updated_at": "2026-03-31T00:00:00.000Z"
  }
  ```

### 3. การประเมิน (`/api/assessments`)

#### 3.1 `POST /api/assessments`
- **Description**: สร้างรายการการประเมิน (ต้องมีข้อมูลสถานประกอบการแล้ว)
- **Request Body**:
  ```json
  {
    "assessment_year": 2026,
    "assessment_date": "2026-04-01"
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "assessment_id": 5,
    "org_id": 1,
    "assessment_year": 2026,
    "assessment_date": "2026-04-01T00:00:00.000Z",
    "status": "draft",
    "created_at": "2026-04-01T01:30:00.000Z",
    "updated_at": "2026-04-01T01:30:00.000Z"
  }
  ```

#### 3.2 `PUT /api/assessments/:id/scores`
- **Description**: สำหรับส่งข้อมูลคะแนน As-is และ To-be (ทีละหลาย ๆ ตัวชี้วัดได้ในรอบเดียว)
- **Request Body**:
  ```json
  [
    {
      "indicator_id": 1,
      "as_is_score": 3,
      "to_be_score": 4,
      "evidence_note": "มีคู่มือปฏิบัติงานบางส่วน"
    },
    {
      "indicator_id": 2,
      "as_is_score": 2,
      "to_be_score": 5,
      "evidence_note": "กำลังจัดสรรงบประมาณ"
    }
  ]
  ```
- **Response (200 OK)**:
  ```json
  {
    "message": "บันทึกคะแนนสำเร็จ"
  }
  ```

#### 3.3 `PUT /api/assessments/:id/priority`
- **Description**: บันทึกการประเมินลำดับความสำคัญของการปรับปรุง (ด้วย Potential และ Resource) ระบบจะนำไปคำนวณสัดส่วน (pr_ratio) ให้อัตโนมัติ
- **Request Body**:
  ```json
  [
    {
      "indicator_id": 1,
      "potential": 8,
      "resource": 4
    }
  ]
  ```
- **Response (200 OK)**:
  ```json
  {
    "message": "บันทึกลำดับความสำคัญสำเร็จ"
  }
  ```

### 4. ข้อมูล Master (`/api/master`)

#### 4.1 `GET /api/master/categories`
- **Description**: ดึงรายการหมวดหมู่, ตัวชี้วัด และระดับคะแนนมาตรฐานทั้งหมดที่สามารถใช้ในแอปพลิเคชัน
- **Response (200 OK)**:
  ```json
  [
    {
      "category_id": 1,
      "category_name": "การจัดการองค์กร",
      "category_number": 1,
      "indicators": [
        {
          "indicator_id": 1,
          "category_id": 1,
          "indicator_code": "ORG-01",
          "indicator_name": "วิสัยทัศน์",
          "levels": [
            {
              "level_id": 1,
              "level_number": 1,
              "description": "ไม่มีการตั้งวิสัยทัศน์"
            }
          ]
        }
      ]
    }
  ]
  ```

### 5. Admin (`/api/admin`)

#### 5.1 `GET /api/admin/stats`
- **Description**: ดึงข้อมูลภาพรวมการใช้งาน เช่น จำนวนบริษัท, จำนวนผู้ใช้งานทั้งหมด (ต้องมี Role เป็น `admin` ถึงจะเรียกได้)
- **Response (200 OK)**:
  ```json
  {
    "totalOrgs": 15,
    "totalAssessments": 32,
    "completedAssessments": 10,
    "totalUsers": 25
  }
  ```
