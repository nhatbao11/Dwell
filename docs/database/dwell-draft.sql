-- DWELL: BAN NHAP DE THAO LUAN, KHONG PHAI MIGRATION PRODUCTION.
-- Da thu trong DB tam cuc bo; chua chay tren Supabase cua ban.
-- Chi chay tren Supabase project dung de thu/thao luan.
-- Tao schema rieng dwell_draft de xem quan he; khong noi vao Web/API.
-- Chay toan bo file. Neu bang da ton tai, dung lai; khong xoa hay ghi de.
-- PostGIS can nam trong schema extensions. Khong tu dong di chuyen extension.

BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

DO $$
BEGIN
  IF (
    SELECT n.nspname
    FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace
    WHERE e.extname = 'postgis'
  ) <> 'extensions' THEN
    RAISE EXCEPTION 'PostGIS phai nam trong schema extensions. Dung lai va kiem tra cau hinh extension.';
  END IF;
END $$;

CREATE SCHEMA IF NOT EXISTS dwell_draft;
-- Ghi day du schema cho moi bang/quan he, khong phu thuoc search_path.
-- Cac bang van phai duoc tao theo thu tu; khong chay rieng doan giua file.

-- 1. TAI KHOAN VA QUYEN
-- users la tai khoan nghiep vu. Chua chot Supabase Auth hay NestJS Auth.
-- auth_provider/auth_subject la cho lien ket nha cung cap xac thuc sau nay.
-- Khong tao mat khau, token hoac tai khoan admin co the dang nhap trong ban nhap.

CREATE TABLE dwell_draft.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (length(btrim(full_name)) > 0),
  phone text UNIQUE,
  email text,
  avatar_url text,
  auth_provider text,
  auth_subject text,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (auth_provider, auth_subject),
  CHECK ((auth_provider IS NULL) = (auth_subject IS NULL))
);
CREATE UNIQUE INDEX users_email_unique ON dwell_draft.users (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE dwell_draft.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z][A-Z0-9_]*$'),
  name text NOT NULL,
  description text,
  is_system boolean NOT NULL DEFAULT false
);

CREATE TABLE dwell_draft.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text NOT NULL
);

CREATE TABLE dwell_draft.user_roles (
  user_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  role_id uuid NOT NULL REFERENCES dwell_draft.roles(id),
  granted_by uuid REFERENCES dwell_draft.users(id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE dwell_draft.role_permissions (
  role_id uuid NOT NULL REFERENCES dwell_draft.roles(id),
  permission_id uuid NOT NULL REFERENCES dwell_draft.permissions(id),
  PRIMARY KEY (role_id, permission_id)
);

-- 2. VI TRI, KHU TRO, PHONG VA TIN DANG
-- Toa do la mot nguon duy nhat: location duoc sinh tu longitude/latitude.

CREATE TABLE dwell_draft.industrial_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  province text NOT NULL,
  district text NOT NULL,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  location extensions.geometry(Point, 4326) GENERATED ALWAYS AS (
    extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)
  ) STORED,
  radius_km numeric(6,2) NOT NULL DEFAULT 5 CHECK (radius_km > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX industrial_zones_location_idx ON dwell_draft.industrial_zones USING gist (location);
CREATE INDEX industrial_zones_radius_idx ON dwell_draft.industrial_zones USING gist ((location::extensions.geography));

CREATE TABLE dwell_draft.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  name text NOT NULL,
  property_type text NOT NULL CHECK (property_type IN (
    'BOARDING_HOUSE', 'MINI_APARTMENT', 'APARTMENT', 'DORMITORY', 'SHARED_HOUSE'
  )),
  address_line text NOT NULL,
  ward text NOT NULL,
  district text NOT NULL,
  province text NOT NULL,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  location extensions.geometry(Point, 4326) GENERATED ALWAYS AS (
    extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)
  ) STORED,
  description text,
  amenities text[] NOT NULL DEFAULT '{}',
  rules text[] NOT NULL DEFAULT '{}',
  cover_image_url text,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX properties_landlord_idx ON dwell_draft.properties (landlord_id);
CREATE INDEX properties_location_idx ON dwell_draft.properties USING gist (location);
CREATE INDEX properties_radius_idx ON dwell_draft.properties USING gist ((location::extensions.geography));
CREATE INDEX properties_area_idx ON dwell_draft.properties (province, district, ward);

CREATE TABLE dwell_draft.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES dwell_draft.properties(id),
  room_number text NOT NULL,
  floor integer,
  area_sqm numeric(8,2) NOT NULL CHECK (area_sqm > 0),
  base_price_monthly numeric(14,0) NOT NULL CHECK (base_price_monthly >= 0),
  deposit_amount numeric(14,0) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  max_tenants integer NOT NULL DEFAULT 1 CHECK (max_tenants > 0),
  electricity_rate numeric(12,0) CHECK (electricity_rate >= 0),
  water_rate numeric(12,0) CHECK (water_rate >= 0),
  water_billing_unit text CHECK (water_billing_unit IN ('M3', 'PERSON', 'MONTH')),
  service_fee_monthly numeric(14,0) NOT NULL DEFAULT 0 CHECK (service_fee_monthly >= 0),
  amenities text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN (
    'AVAILABLE', 'RESERVED', 'OCCUPIED', 'MAINTENANCE'
  )),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (property_id, room_number)
);
CREATE INDEX rooms_search_idx ON dwell_draft.rooms (status, base_price_monthly, property_id);

CREATE TABLE dwell_draft.room_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES dwell_draft.rooms(id),
  kind text NOT NULL CHECK (kind IN ('IMAGE', 'VIDEO')),
  storage_key text NOT NULL,
  alt_text text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, sort_order)
);

CREATE TABLE dwell_draft.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES dwell_draft.rooms(id),
  created_by uuid NOT NULL REFERENCES dwell_draft.users(id),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
    'DRAFT', 'PENDING', 'PUBLISHED', 'REJECTED', 'PAUSED', 'EXPIRED', 'ARCHIVED'
  )),
  moderated_by uuid REFERENCES dwell_draft.users(id),
  moderation_note text,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, room_id),
  CHECK (expires_at IS NULL OR published_at IS NULL OR expires_at > published_at)
);
-- De xuat: mot phong chi co mot tin dang chua ket thuc.
CREATE UNIQUE INDEX listings_current_room_unique ON dwell_draft.listings (room_id)
  WHERE status IN ('DRAFT', 'PENDING', 'PUBLISHED', 'PAUSED');
CREATE INDEX listings_feed_idx ON dwell_draft.listings (status, published_at DESC, id);

CREATE TABLE dwell_draft.saved_rooms (
  user_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  room_id uuid NOT NULL REFERENCES dwell_draft.rooms(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, room_id)
);

CREATE TABLE dwell_draft.saved_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  name text NOT NULL,
  filters jsonb NOT NULL CHECK (jsonb_typeof(filters) = 'object'),
  notifications_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX saved_searches_user_idx ON dwell_draft.saved_searches (user_id, created_at DESC);

-- 3. XEM PHONG, GIU CHO, HOP DONG VA HOA DON
-- Cac unique index KHONG thay the transaction khi doi trang thai phong/giu cho.

CREATE TABLE dwell_draft.viewing_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES dwell_draft.rooms(id),
  tenant_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  scheduled_at timestamptz NOT NULL,
  tenant_note text,
  landlord_note text,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN (
    'PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'
  )),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX viewing_appointments_room_idx ON dwell_draft.viewing_appointments (room_id, scheduled_at);
CREATE INDEX viewing_appointments_tenant_idx ON dwell_draft.viewing_appointments (tenant_id, scheduled_at);

CREATE TABLE dwell_draft.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES dwell_draft.rooms(id),
  tenant_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  move_in_date date NOT NULL,
  deposit_amount numeric(14,0) NOT NULL CHECK (deposit_amount >= 0),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN (
    'PENDING', 'RESERVED', 'COMPLETED', 'CANCELLED', 'EXPIRED'
  )),
  reserved_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, room_id, tenant_id)
);
CREATE UNIQUE INDEX bookings_reserved_room_unique ON dwell_draft.bookings (room_id) WHERE status = 'RESERVED';
CREATE INDEX bookings_tenant_idx ON dwell_draft.bookings (tenant_id, created_at DESC);

CREATE TABLE dwell_draft.rental_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_number text NOT NULL UNIQUE,
  room_id uuid NOT NULL REFERENCES dwell_draft.rooms(id),
  tenant_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  landlord_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  booking_id uuid UNIQUE,
  start_date date NOT NULL,
  end_date date,
  monthly_rent numeric(14,0) NOT NULL CHECK (monthly_rent >= 0),
  deposit_paid numeric(14,0) NOT NULL DEFAULT 0 CHECK (deposit_paid >= 0),
  payment_cycle_months integer NOT NULL DEFAULT 1 CHECK (payment_cycle_months > 0),
  document_storage_key text,
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, tenant_id),
  FOREIGN KEY (booking_id, room_id, tenant_id) REFERENCES dwell_draft.bookings(id, room_id, tenant_id),
  CHECK (tenant_id <> landlord_id),
  CHECK (end_date IS NULL OR end_date > start_date)
);
CREATE UNIQUE INDEX rental_contracts_active_room_unique ON dwell_draft.rental_contracts (room_id) WHERE status = 'ACTIVE';
CREATE INDEX rental_contracts_tenant_idx ON dwell_draft.rental_contracts (tenant_id, status);
CREATE INDEX rental_contracts_landlord_idx ON dwell_draft.rental_contracts (landlord_id, status);

CREATE TABLE dwell_draft.monthly_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  contract_id uuid NOT NULL REFERENCES dwell_draft.rental_contracts(id),
  month smallint NOT NULL CHECK (month BETWEEN 1 AND 12),
  year smallint NOT NULL CHECK (year BETWEEN 2000 AND 2200),
  old_electricity_num numeric(14,3),
  new_electricity_num numeric(14,3),
  old_water_num numeric(14,3),
  new_water_num numeric(14,3),
  total_amount numeric(14,0) NOT NULL CHECK (total_amount >= 0),
  status text NOT NULL DEFAULT 'UNPAID' CHECK (status IN ('UNPAID', 'PAID', 'OVERDUE')),
  due_date date NOT NULL,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (contract_id, year, month),
  CHECK (new_electricity_num IS NULL OR old_electricity_num IS NULL OR new_electricity_num >= old_electricity_num),
  CHECK (new_water_num IS NULL OR old_water_num IS NULL OR new_water_num >= old_water_num),
  CHECK ((status = 'PAID') = (paid_at IS NOT NULL))
);

CREATE TABLE dwell_draft.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES dwell_draft.monthly_invoices(id),
  kind text NOT NULL CHECK (kind IN ('ROOM', 'ELECTRICITY', 'WATER', 'SERVICE')),
  name text NOT NULL,
  quantity numeric(14,3) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  unit_price numeric(14,0) NOT NULL CHECK (unit_price >= 0),
  amount numeric(14,0) NOT NULL CHECK (amount >= 0)
);
CREATE INDEX invoice_items_invoice_idx ON dwell_draft.invoice_items (invoice_id);

CREATE TABLE dwell_draft.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payer_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  booking_id uuid REFERENCES dwell_draft.bookings(id),
  invoice_id uuid REFERENCES dwell_draft.monthly_invoices(id),
  amount numeric(14,0) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'VND' CHECK (currency = 'VND'),
  method text NOT NULL CHECK (method IN ('BANK_TRANSFER', 'CASH', 'PAYMENT_GATEWAY')),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED')),
  provider_reference text,
  confirmed_by uuid REFERENCES dwell_draft.users(id),
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(booking_id, invoice_id) = 1)
);
CREATE INDEX payments_booking_idx ON dwell_draft.payments (booking_id) WHERE booking_id IS NOT NULL;
CREATE INDEX payments_invoice_idx ON dwell_draft.payments (invoice_id) WHERE invoice_id IS NOT NULL;

-- 4. NHAN TIN
-- Mot cuoc tro chuyen gan voi phong; listing_id tuy chon luu nguon lien he.

CREATE TABLE dwell_draft.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES dwell_draft.rooms(id),
  listing_id uuid,
  created_by uuid NOT NULL REFERENCES dwell_draft.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (listing_id, room_id) REFERENCES dwell_draft.listings(id, room_id)
);
CREATE INDEX conversations_room_idx ON dwell_draft.conversations (room_id);

CREATE TABLE dwell_draft.conversation_members (
  conversation_id uuid NOT NULL REFERENCES dwell_draft.conversations(id),
  user_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  last_read_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz,
  PRIMARY KEY (conversation_id, user_id),
  CHECK (left_at IS NULL OR left_at >= joined_at)
);
CREATE INDEX conversation_members_user_idx ON dwell_draft.conversation_members (user_id, conversation_id);

CREATE TABLE dwell_draft.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES dwell_draft.conversations(id),
  sender_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  client_message_id uuid NOT NULL,
  body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 5000),
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (conversation_id, sender_id) REFERENCES dwell_draft.conversation_members(conversation_id, user_id),
  UNIQUE (conversation_id, sender_id, client_message_id)
);
CREATE INDEX messages_history_idx ON dwell_draft.messages (conversation_id, created_at DESC, id);

-- 5. DANH GIA SAU THUE, PHAN HOI/KHIEU NAI GUI DWELL
-- Hai nghiep vu rieng, can thao luan lai nghia cua "phan hoi".

CREATE TABLE dwell_draft.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL UNIQUE,
  reviewer_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL,
  landlord_reply text,
  replied_by uuid REFERENCES dwell_draft.users(id),
  replied_at timestamptz,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PUBLISHED', 'HIDDEN')),
  moderated_by uuid REFERENCES dwell_draft.users(id),
  moderation_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (contract_id, reviewer_id) REFERENCES dwell_draft.rental_contracts(id, tenant_id)
);

CREATE TABLE dwell_draft.feedback_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES dwell_draft.users(id),
  assigned_to uuid REFERENCES dwell_draft.users(id),
  listing_id uuid REFERENCES dwell_draft.listings(id),
  reported_user_id uuid REFERENCES dwell_draft.users(id),
  category text NOT NULL CHECK (category IN ('SUGGESTION', 'LISTING_REPORT', 'USER_REPORT', 'DISPUTE', 'SUPPORT')),
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (category <> 'LISTING_REPORT' OR listing_id IS NOT NULL),
  CHECK (category <> 'USER_REPORT' OR reported_user_id IS NOT NULL)
);
CREATE INDEX feedback_tickets_queue_idx ON dwell_draft.feedback_tickets (status, created_at, id);
CREATE INDEX feedback_tickets_creator_idx ON dwell_draft.feedback_tickets (created_by, created_at DESC);

CREATE TABLE dwell_draft.feedback_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES dwell_draft.feedback_tickets(id),
  author_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  body text NOT NULL CHECK (length(btrim(body)) > 0),
  is_internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX feedback_replies_ticket_idx ON dwell_draft.feedback_replies (ticket_id, created_at, id);

-- 6. THONG BAO VA NHAT KY QUAN TRI

CREATE TABLE dwell_draft.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES dwell_draft.users(id),
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  target_path text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_inbox_idx ON dwell_draft.notifications (user_id, created_at DESC, id);
CREATE INDEX notifications_unread_idx ON dwell_draft.notifications (user_id) WHERE read_at IS NULL;

CREATE TABLE dwell_draft.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES dwell_draft.users(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  reason text,
  metadata jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_entity_idx ON dwell_draft.audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX audit_logs_actor_idx ON dwell_draft.audit_logs (actor_id, created_at DESC);

-- Chi seed danh muc vai tro/quyen; khong seed nguoi dung hay giao dich gia.
INSERT INTO dwell_draft.roles (code, name, description, is_system) VALUES
  ('TENANT', 'Nguoi thue', 'Tim phong, xem phong, thue, nhan tin va phan hoi.', true),
  ('LANDLORD', 'Chu tro', 'Dang tin va quan ly tai san/khach thue cua minh.', true),
  ('ENTERPRISE_HR', 'Nhan su doanh nghiep', 'Du phong cho luong cho o KCN giai doan sau.', true),
  ('ADMIN', 'Quan tri vien', 'Quan tri tong the qua Backend va ghi nhat ky truy cap.', true),
  ('MODERATOR', 'Kiem duyet vien', 'De xuat: duyet tin va danh gia, khong quan ly quyen.', false),
  ('SUPPORT', 'Nhan vien ho tro', 'De xuat: xu ly phan hoi, khong doc toan bo du lieu.', false);

INSERT INTO dwell_draft.permissions (code, description) VALUES
  ('rentals.read', 'Doc danh sach phong/tin dang cong khai.'),
  ('rentals.manage_own', 'Quan ly khu tro, phong, tin dang thuoc pham vi duoc giao.'),
  ('rentals.moderate', 'Duyet va an tin dang/danh gia.'),
  ('tenancies.manage_own', 'Thao tac lich hen, giu cho, hop dong, hoa don co lien quan.'),
  ('messages.participate', 'Doc/gui tin trong hoi thoai minh la thanh vien.'),
  ('feedback.create', 'Gui va theo doi phan hoi cua minh.'),
  ('feedback.manage', 'Tiep nhan va tra loi phan hoi theo phan cong.'),
  ('administration.manage', 'Quan tri du lieu nghiep vu toan he thong qua API.'),
  ('roles.manage', 'Cap/thu hoi vai tro va quan ly quyen.'),
  ('audit.read', 'Doc nhat ky quan tri theo quyen.');

INSERT INTO dwell_draft.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM dwell_draft.roles r CROSS JOIN dwell_draft.permissions p
WHERE r.code = 'ADMIN'
   OR (r.code IN ('TENANT', 'LANDLORD', 'ENTERPRISE_HR') AND p.code IN (
     'rentals.read', 'tenancies.manage_own', 'messages.participate', 'feedback.create'
   ))
   OR (r.code = 'LANDLORD' AND p.code = 'rentals.manage_own')
   OR (r.code = 'MODERATOR' AND p.code IN ('rentals.read', 'rentals.moderate'))
   OR (r.code = 'SUPPORT' AND p.code IN ('rentals.read', 'feedback.manage'));

COMMENT ON SCHEMA dwell_draft IS 'Dwell discussion draft; not a production schema or API permission implementation.';
COMMENT ON TABLE dwell_draft.users IS 'Tai khoan nghiep vu; xac thuc va lien ket auth.users chua duoc chot.';
COMMENT ON TABLE dwell_draft.user_roles IS 'Mot nguoi co the vua la nguoi thue vua la chu tro; them vai tro bang du lieu.';
COMMENT ON TABLE dwell_draft.properties IS 'Khu tro/toa nha; chu so huu va vi tri PostGIS.';
COMMENT ON TABLE dwell_draft.rooms IS 'Phong thuc te trong khu tro; gia va tinh trang su dung.';
COMMENT ON TABLE dwell_draft.listings IS 'Tin quang ba cho phong, co vong doi kiem duyet rieng.';
COMMENT ON TABLE dwell_draft.bookings IS 'Yeu cau giu cho; RESERVED can transaction voi rooms va xu ly het han.';
COMMENT ON TABLE dwell_draft.rental_contracts IS 'Ban nhap mot phong/mot nguoi dung ten chinh; dong thue can thao luan.';
COMMENT ON TABLE dwell_draft.monthly_invoices IS 'Tong tien phai khop invoice_items trong transaction, chua co trigger tinh tong.';
COMMENT ON TABLE dwell_draft.conversation_members IS 'Danh sach thanh vien; API van phai kiem tra left_at va quyen gui/doc.';
COMMENT ON TABLE dwell_draft.reviews IS 'Danh gia gan hop dong cua chinh nguoi thue; dieu kien thoi gian danh gia chua chot.';
COMMENT ON TABLE dwell_draft.feedback_tickets IS 'Gop y, bao cao tin/tai khoan, tranh chap va yeu cau ho tro.';
COMMENT ON TABLE dwell_draft.feedback_replies IS 'is_internal chi danh dau ghi chu noi bo; API phai loc, khong tu bao ve du lieu.';
COMMENT ON TABLE dwell_draft.audit_logs IS 'De xuat nhat ky quan tri; chua co co che append-only/trigger chong sua.';

-- Khong expose schema nay qua Data API, khong tao policy cho client.
-- RLS bat nhung chua co policy: khong phai he thong phan quyen da hoan chinh.
DO $$
DECLARE item record;
BEGIN
  FOR item IN SELECT tablename FROM pg_tables WHERE schemaname = 'dwell_draft' LOOP
    EXECUTE format('ALTER TABLE dwell_draft.%I ENABLE ROW LEVEL SECURITY', item.tablename);
  END LOOP;
END $$;
REVOKE ALL ON SCHEMA dwell_draft FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA dwell_draft FROM PUBLIC, anon, authenticated;

COMMIT;
