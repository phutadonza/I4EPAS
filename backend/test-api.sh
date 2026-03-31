#!/bin/bash
BASE="http://localhost/api"
PASS=0
FAIL=0
ERRORS=""

green() { echo -e "\033[32m✅ PASS: $1\033[0m"; PASS=$((PASS+1)); }
red() { echo -e "\033[31m❌ FAIL: $1\033[0m"; FAIL=$((FAIL+1)); ERRORS="$ERRORS\n  - $1: $2"; }

check() {
  local desc="$1" expected_code="$2" actual_code="$3" body="$4"
  if [ "$actual_code" = "$expected_code" ]; then
    green "$desc (HTTP $actual_code)"
  else
    red "$desc (expected $expected_code, got $actual_code)" "$body"
  fi
}

echo "======================================"
echo "   ID4MAS API Test Suite"
echo "======================================"
echo ""

# ── 1. Health Check ──
echo "── 1. Health ──"
RESP=$(curl -s -w "\n%{http_code}" "$BASE/health")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$d')
check "GET /api/health" "200" "$CODE" "$BODY"

# ── 2. Auth - Register ──
echo ""
echo "── 2. Auth ──"
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Test","last_name":"User","email":"testuser@test.com","password":"Test@1234"}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$d')
check "POST /api/auth/register (new user)" "201" "$CODE" "$BODY"
MEMBER_TOKEN=$(echo "$BODY" | grep -o '"token":"[^"]*"' | head -1 | cut -d'"' -f4)

# Register duplicate
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Test","last_name":"User","email":"testuser@test.com","password":"Test@1234"}')
CODE=$(echo "$RESP" | tail -1)
check "POST /api/auth/register (duplicate email)" "409" "$CODE" ""

# Register missing fields
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Test"}')
CODE=$(echo "$RESP" | tail -1)
check "POST /api/auth/register (missing fields)" "400" "$CODE" ""

# ── 3. Auth - Login ──
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"testuser@test.com","password":"Test@1234"}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$d')
check "POST /api/auth/login (valid)" "200" "$CODE" "$BODY"
MEMBER_TOKEN=$(echo "$BODY" | grep -o '"token":"[^"]*"' | head -1 | cut -d'"' -f4)

# Login wrong password
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"testuser@test.com","password":"WrongPass"}')
CODE=$(echo "$RESP" | tail -1)
check "POST /api/auth/login (wrong password)" "401" "$CODE" ""

# Login missing fields
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{}')
CODE=$(echo "$RESP" | tail -1)
check "POST /api/auth/login (missing fields)" "400" "$CODE" ""

# Admin login
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@id4mas.local","password":"Admin@1234"}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$d')
check "POST /api/auth/login (admin)" "200" "$CODE" "$BODY"
ADMIN_TOKEN=$(echo "$BODY" | grep -o '"token":"[^"]*"' | head -1 | cut -d'"' -f4)

echo ""
echo "TOKENS:"
echo "  MEMBER: ${MEMBER_TOKEN:0:30}..."
echo "  ADMIN:  ${ADMIN_TOKEN:0:30}..."

# ── 4. Master Data ──
echo ""
echo "── 3. Master Data ──"
RESP=$(curl -s -w "\n%{http_code}" "$BASE/master/categories")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$d')
check "GET /api/master/categories" "200" "$CODE" "$BODY"

# Count categories
CAT_COUNT=$(echo "$BODY" | grep -o '"category_id"' | wc -l)
if [ "$CAT_COUNT" -ge 5 ]; then
  green "Master data has $CAT_COUNT categories (>= 5)"
else
  red "Master data has $CAT_COUNT categories (expected >= 5)" ""
fi

# ── 5. Organizations ──
echo ""
echo "── 4. Organizations ──"

# Get my org (none yet)
RESP=$(curl -s -w "\n%{http_code}" "$BASE/organizations/me" \
  -H "Authorization: Bearer $MEMBER_TOKEN")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/organizations/me (no org yet)" "200" "$CODE" ""

# Unauthorized access
RESP=$(curl -s -w "\n%{http_code}" "$BASE/organizations/me")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/organizations/me (no token)" "401" "$CODE" ""

# Create org - with numeric fields as STRING (the known bug!)
echo ""
echo "── 4a. Organizations - Bug Test (string nums) ──"
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/organizations" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $MEMBER_TOKEN" \
  -d '{
    "name_th":"บริษัท ทดสอบ จำกัด",
    "name_en":"Test Company Ltd.",
    "office_address":"123 ถนนทดสอบ",
    "office_subdistrict":"แขวงทดสอบ",
    "office_district":"เขตทดสอบ",
    "office_province":"กรุงเทพฯ",
    "office_postal":"10110",
    "office_phone":"021234567",
    "office_fax":"021234568",
    "office_email":"test@company.com",
    "office_website":"www.test.com",
    "same_as_office":true,
    "factory_reg_no":"12345678900000",
    "license_no":"12345",
    "isic_code":"2599",
    "tsic_code":"2599",
    "business_activity":"ผลิตชิ้นส่วนโลหะ",
    "factory_class":"CLASS_2",
    "business_size":"small",
    "machine_power_hp":"150.50",
    "employee_count":"25",
    "factory_type_no":"80"
  }')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$d')
check "POST /api/organizations (with string numbers)" "201" "$CODE" "$BODY"

# If the above failed (expected), get org_id from successful creation
ORG_ID=$(echo "$BODY" | grep -o '"org_id":[0-9]*' | head -1 | cut -d':' -f2)

# If we got org, test update
if [ -n "$ORG_ID" ] && [ "$ORG_ID" != "" ]; then
  echo "  ORG_ID: $ORG_ID"
  
  # Update org
  RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/organizations/$ORG_ID" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $MEMBER_TOKEN" \
    -d '{"name_en":"Test Company Updated Ltd.","employee_count":"30"}')
  CODE=$(echo "$RESP" | tail -1)
  BODY=$(echo "$RESP" | sed '$d')
  check "PUT /api/organizations/:id (update)" "200" "$CODE" "$BODY"

  # Update org - wrong user
  RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/organizations/$ORG_ID" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d '{"name_en":"Hacked"}')
  CODE=$(echo "$RESP" | tail -1)
  check "PUT /api/organizations/:id (wrong user)" "403" "$CODE" ""

  # Duplicate create
  RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/organizations" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $MEMBER_TOKEN" \
    -d '{"name_th":"ซ้ำ"}')
  CODE=$(echo "$RESP" | tail -1)
  check "POST /api/organizations (duplicate)" "409" "$CODE" ""
fi

# ── 6. Assessments ──
echo ""
echo "── 5. Assessments ──"

# List (empty)
RESP=$(curl -s -w "\n%{http_code}" "$BASE/assessments" \
  -H "Authorization: Bearer $MEMBER_TOKEN")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/assessments (list)" "200" "$CODE" ""

# Create assessment
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/assessments" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $MEMBER_TOKEN" \
  -d '{"assessment_year":"2025","assessment_date":"2025-06-15"}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$d')
check "POST /api/assessments (create)" "201" "$CODE" "$BODY"
ASSESS_ID=$(echo "$BODY" | grep -o '"assessment_id":[0-9]*' | head -1 | cut -d':' -f2)
echo "  ASSESSMENT_ID: $ASSESS_ID"

# Get single assessment
if [ -n "$ASSESS_ID" ]; then
  RESP=$(curl -s -w "\n%{http_code}" "$BASE/assessments/$ASSESS_ID" \
    -H "Authorization: Bearer $MEMBER_TOKEN")
  CODE=$(echo "$RESP" | tail -1)
  check "GET /api/assessments/:id" "200" "$CODE" ""
fi

# ── 7. Scores ──
echo ""
echo "── 6. Scores ──"

if [ -n "$ASSESS_ID" ]; then
  # Get scores (empty)
  RESP=$(curl -s -w "\n%{http_code}" "$BASE/assessments/$ASSESS_ID/scores" \
    -H "Authorization: Bearer $MEMBER_TOKEN")
  CODE=$(echo "$RESP" | tail -1)
  check "GET /api/assessments/:id/scores (empty)" "200" "$CODE" ""

  # Bulk upsert scores
  RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/assessments/$ASSESS_ID/scores" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $MEMBER_TOKEN" \
    -d '[
      {"indicator_id":1,"as_is_score":2,"to_be_score":3,"evidence_note":"test evidence 1"},
      {"indicator_id":2,"as_is_score":1,"to_be_score":4,"evidence_note":"test evidence 2"},
      {"indicator_id":3,"as_is_score":3,"to_be_score":4,"evidence_note":"test evidence 3"}
    ]')
  CODE=$(echo "$RESP" | tail -1)
  BODY=$(echo "$RESP" | sed '$d')
  check "PUT /api/assessments/:id/scores (bulk upsert)" "200" "$CODE" "$BODY"

  # Verify scores saved
  RESP=$(curl -s -w "\n%{http_code}" "$BASE/assessments/$ASSESS_ID/scores" \
    -H "Authorization: Bearer $MEMBER_TOKEN")
  CODE=$(echo "$RESP" | tail -1)
  BODY=$(echo "$RESP" | sed '$d')
  SCORE_COUNT=$(echo "$BODY" | grep -o '"score_id"' | wc -l)
  if [ "$SCORE_COUNT" -ge 3 ]; then
    green "Scores saved: $SCORE_COUNT scores found"
  else
    red "Scores saved: only $SCORE_COUNT found (expected >= 3)" "$BODY"
  fi

  # Invalid format
  RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/assessments/$ASSESS_ID/scores" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $MEMBER_TOKEN" \
    -d '{"not":"array"}')
  CODE=$(echo "$RESP" | tail -1)
  check "PUT /api/assessments/:id/scores (invalid format)" "400" "$CODE" ""
fi

# ── 8. Priority OFI ──
echo ""
echo "── 7. Priority OFI ──"

if [ -n "$ASSESS_ID" ]; then
  # Get priority (empty)
  RESP=$(curl -s -w "\n%{http_code}" "$BASE/assessments/$ASSESS_ID/priority" \
    -H "Authorization: Bearer $MEMBER_TOKEN")
  CODE=$(echo "$RESP" | tail -1)
  check "GET /api/assessments/:id/priority (empty)" "200" "$CODE" ""

  # Bulk upsert priority
  RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/assessments/$ASSESS_ID/priority" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $MEMBER_TOKEN" \
    -d '[
      {"indicator_id":1,"potential":5,"resource":3},
      {"indicator_id":2,"potential":4,"resource":2},
      {"indicator_id":3,"potential":3,"resource":5}
    ]')
  CODE=$(echo "$RESP" | tail -1)
  BODY=$(echo "$RESP" | sed '$d')
  check "PUT /api/assessments/:id/priority (bulk upsert)" "200" "$CODE" "$BODY"

  # Invalid format
  RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/assessments/$ASSESS_ID/priority" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $MEMBER_TOKEN" \
    -d '{"not":"array"}')
  CODE=$(echo "$RESP" | tail -1)
  check "PUT /api/assessments/:id/priority (invalid format)" "400" "$CODE" ""
fi

# ── 9. Improvement Plans ──
echo ""
echo "── 8. Improvement Plans ──"

if [ -n "$ASSESS_ID" ]; then
  # Get plans (empty)
  RESP=$(curl -s -w "\n%{http_code}" "$BASE/assessments/$ASSESS_ID/plans" \
    -H "Authorization: Bearer $MEMBER_TOKEN")
  CODE=$(echo "$RESP" | tail -1)
  check "GET /api/assessments/:id/plans (empty)" "200" "$CODE" ""

  # Create plan
  RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/assessments/$ASSESS_ID/plans" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $MEMBER_TOKEN" \
    -d '{
      "indicator_id":1,
      "project_name":"โครงการทดสอบ",
      "project_code":"PRJ-001",
      "objective":"ทดสอบระบบ",
      "expected_outcome":"ผลลัพธ์ทดสอบ",
      "method":"วิธีการทดสอบ",
      "start_date":"2025-07-01",
      "end_date":"2025-12-31",
      "improve_productivity":true,
      "productivity_detail":"เพิ่มผลผลิต 10%",
      "improve_efficiency":false,
      "improve_safety":false,
      "other_type":false,
      "need_funding":true,
      "need_consultant":false,
      "need_rd":false,
      "need_other":false
    }')
  CODE=$(echo "$RESP" | tail -1)
  BODY=$(echo "$RESP" | sed '$d')
  check "POST /api/assessments/:id/plans (create)" "201" "$CODE" "$BODY"
  PLAN_ID=$(echo "$BODY" | grep -o '"plan_id":[0-9]*' | head -1 | cut -d':' -f2)
  echo "  PLAN_ID: $PLAN_ID"

  # Update plan
  if [ -n "$PLAN_ID" ]; then
    RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/assessments/$ASSESS_ID/plans/$PLAN_ID" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $MEMBER_TOKEN" \
      -d '{"project_name":"โครงการทดสอบ (แก้ไข)"}')
    CODE=$(echo "$RESP" | tail -1)
    check "PUT /api/assessments/:id/plans/:planId (update)" "200" "$CODE" ""

    # Delete plan
    RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/assessments/$ASSESS_ID/plans/$PLAN_ID" \
      -H "Authorization: Bearer $MEMBER_TOKEN")
    CODE=$(echo "$RESP" | tail -1)
    check "DELETE /api/assessments/:id/plans/:planId (delete)" "200" "$CODE" ""
  fi
fi

# ── 10. Assessment Complete ──
echo ""
echo "── 9. Assessment Complete ──"

if [ -n "$ASSESS_ID" ]; then
  RESP=$(curl -s -w "\n%{http_code}" -X PATCH "$BASE/assessments/$ASSESS_ID/complete" \
    -H "Authorization: Bearer $MEMBER_TOKEN")
  CODE=$(echo "$RESP" | tail -1)
  BODY=$(echo "$RESP" | sed '$d')
  check "PATCH /api/assessments/:id/complete" "200" "$CODE" "$BODY"
fi

# ── 11. Admin Endpoints ──
echo ""
echo "── 10. Admin Endpoints ──"

# Admin - list organizations
RESP=$(curl -s -w "\n%{http_code}" "$BASE/admin/organizations" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/admin/organizations" "200" "$CODE" ""

# Admin - stats
RESP=$(curl -s -w "\n%{http_code}" "$BASE/admin/stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$d')
check "GET /api/admin/stats" "200" "$CODE" "$BODY"

# Non-admin accessing admin endpoint
RESP=$(curl -s -w "\n%{http_code}" "$BASE/admin/organizations" \
  -H "Authorization: Bearer $MEMBER_TOKEN")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/admin/organizations (non-admin)" "403" "$CODE" ""

# ── Summary ──
echo ""
echo "======================================"
echo "   Test Results"
echo "======================================"
echo -e "\033[32m  ✅ PASSED: $PASS\033[0m"
echo -e "\033[31m  ❌ FAILED: $FAIL\033[0m"
if [ -n "$ERRORS" ]; then
  echo ""
  echo "  Failed tests:"
  echo -e "$ERRORS"
fi
echo "======================================"
