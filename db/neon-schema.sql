-- AFINA Beauty Studio — PostgreSQL DDL (ready for Neon / Vercel adaptation)

CREATE TABLE IF NOT EXISTS studio_settings (
  id TEXT PRIMARY KEY,
  studio_name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  map_url TEXT NOT NULL,
  working_hours_label TEXT NOT NULL,
  telegram_channel_url TEXT NOT NULL,
  whatsapp_url TEXT NOT NULL,
  instagram_handle TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  inn TEXT NOT NULL,
  ogrnip TEXT NOT NULL,
  bank_details TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Europe/Moscow',
  currency TEXT NOT NULL DEFAULT '₽',
  slot_step_minutes INTEGER NOT NULL DEFAULT 30,
  min_lead_time_minutes INTEGER NOT NULL DEFAULT 120,
  buffer_minutes INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  base_price INTEGER NOT NULL,
  base_duration_minutes INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS masters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 1,
  bio TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS master_services (
  master_id TEXT NOT NULL REFERENCES masters(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  price INTEGER NOT NULL,
  duration_minutes INTEGER,
  PRIMARY KEY (master_id, service_id)
);

CREATE TABLE IF NOT EXISTS master_schedules (
  master_id TEXT NOT NULL REFERENCES masters(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL,
  is_working BOOLEAN NOT NULL DEFAULT TRUE,
  start_minutes INTEGER NOT NULL,
  end_minutes INTEGER NOT NULL,
  breaks JSONB NOT NULL DEFAULT '[]'::jsonb,
  PRIMARY KEY (master_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS master_date_overrides (
  id TEXT PRIMARY KEY,
  master_id TEXT NOT NULL REFERENCES masters(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  is_day_off BOOLEAN NOT NULL DEFAULT FALSE,
  start_minutes INTEGER,
  end_minutes INTEGER,
  breaks JSONB NOT NULL DEFAULT '[]'::jsonb,
  note TEXT
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  public_token TEXT NOT NULL UNIQUE,
  service_id TEXT NOT NULL REFERENCES services(id),
  master_id TEXT NOT NULL REFERENCES masters(id),
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  client_phone_normalized TEXT NOT NULL,
  date TEXT NOT NULL,
  start_minutes INTEGER NOT NULL,
  end_minutes INTEGER NOT NULL,
  status TEXT NOT NULL,
  base_price INTEGER NOT NULL,
  final_price INTEGER,
  price_note TEXT,
  cancel_reason TEXT,
  admin_comment TEXT,
  telegram_chat_id TEXT,
  telegram_username TEXT,
  telegram_linked_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  reminder_24h_sent_at TIMESTAMPTZ,
  reminder_8h_sent_at TIMESTAMPTZ,
  reminder_2h_sent_at TIMESTAMPTZ,
  source TEXT NOT NULL DEFAULT 'web',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_master ON bookings (date, master_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);

CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  chat_id TEXT,
  type TEXT NOT NULL,
  message_preview TEXT NOT NULL,
  delivery_status TEXT NOT NULL,
  error_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
