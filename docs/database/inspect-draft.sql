-- CHI DOC: khong tao, sua, xoa bang hoac du lieu.
-- Chay rieng file nay neu gap loi "relation ... already exists".

-- 1. Bang users dang o schema nao?
SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_name = 'users'
  AND table_schema IN ('dwell_draft', 'public', 'auth')
ORDER BY table_schema;

-- 2. Da co bao nhieu bang trong 26 bang du kien?
-- Day chi la kiem tra su hien dien, khong xac nhan cau truc/cac rang buoc da khop.
WITH expected (table_name) AS (
  VALUES
    ('users'), ('roles'), ('permissions'), ('user_roles'), ('role_permissions'),
    ('industrial_zones'), ('properties'), ('rooms'), ('room_media'), ('listings'),
    ('saved_rooms'), ('saved_searches'), ('viewing_appointments'), ('bookings'),
    ('rental_contracts'), ('monthly_invoices'), ('invoice_items'), ('payments'),
    ('conversations'), ('conversation_members'), ('messages'), ('reviews'),
    ('feedback_tickets'), ('feedback_replies'), ('notifications'), ('audit_logs')
), inspected AS (
  SELECT e.table_name, t.table_name IS NOT NULL AS exists_in_draft
  FROM expected e
  LEFT JOIN information_schema.tables t
    ON t.table_schema = 'dwell_draft'
   AND t.table_name = e.table_name
   AND t.table_type = 'BASE TABLE'
)
SELECT
  count(*) AS expected_tables,
  count(*) FILTER (WHERE exists_in_draft) AS existing_tables,
  coalesce(
    array_agg(table_name ORDER BY table_name) FILTER (WHERE NOT exists_in_draft),
    ARRAY[]::text[]
  ) AS missing_tables
FROM inspected;

-- 3. Danh sach bang hien co trong schema nhap.
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'dwell_draft'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
