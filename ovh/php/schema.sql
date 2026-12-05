-- Dedicated MySQL database. No WordPress tables or existing records are changed.
-- Apply explicitly to an empty target, then import a verified private snapshot.
-- All application writes use InnoDB transactions. Times are integer milliseconds.
CREATE TABLE IF NOT EXISTS rp_workshop (
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  revision BIGINT UNSIGNED NOT NULL,
  data LONGTEXT NOT NULL,
  CHECK (revision < 1000000000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_admin (
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  id TINYINT UNSIGNED NOT NULL DEFAULT 1,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  role VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'admin',
  UNIQUE KEY rp_admin_identity (workshop_id,id),
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id),
  CHECK (id=1), CHECK (role='admin')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_sessions (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  admin_id TINYINT UNSIGNED NOT NULL DEFAULT 1,
  csrf VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expires_at BIGINT UNSIGNED NOT NULL,
  seen_at BIGINT UNSIGNED NOT NULL,
  KEY rp_sessions_workshop_seen (workshop_id,seen_at),
  KEY rp_sessions_expires (expires_at),
  FOREIGN KEY (workshop_id,admin_id) REFERENCES rp_admin(workshop_id,id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_client_accounts (
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  client_id VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  enabled TINYINT UNSIGNED NOT NULL DEFAULT 1,
  created_at BIGINT UNSIGNED NOT NULL,
  updated_at BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (workshop_id,client_id),
  UNIQUE KEY rp_client_email (workshop_id,email),
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id),
  CHECK (enabled IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_client_sessions (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  client_id VARCHAR(120) NOT NULL,
  csrf VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expires_at BIGINT UNSIGNED NOT NULL,
  seen_at BIGINT UNSIGNED NOT NULL,
  KEY rp_client_sessions_owner (workshop_id,client_id,seen_at),
  KEY rp_client_sessions_expires (expires_at),
  FOREIGN KEY (workshop_id,client_id) REFERENCES rp_client_accounts(workshop_id,client_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_limits (
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  key_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  hits BIGINT UNSIGNED NOT NULL,
  expires_at BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (workshop_id,key_hash),
  KEY rp_limits_expiry (workshop_id,expires_at),
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_hash_leases (
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slot TINYINT UNSIGNED NOT NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expires_at BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (workshop_id,slot),
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id),
  CHECK (slot IN (1,2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_notification_settings (
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  enabled TINYINT UNSIGNED NOT NULL DEFAULT 1,
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id),
  CHECK (enabled IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_notification_preferences (
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  payload LONGTEXT NOT NULL,
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_repair_notifications (
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  id VARCHAR(255) NOT NULL,
  client_id VARCHAR(120) NOT NULL,
  console_id VARCHAR(120) NOT NULL,
  repair_id VARCHAR(120) NOT NULL,
  recipient VARCHAR(254) NOT NULL,
  payload LONGTEXT NOT NULL,
  status VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'pending',
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  created_at BIGINT UNSIGNED NOT NULL,
  next_attempt_at BIGINT UNSIGNED NOT NULL,
  claim_token VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  lease_until BIGINT UNSIGNED NOT NULL DEFAULT 0,
  sent_at BIGINT UNSIGNED NULL,
  provider_id VARCHAR(256) NOT NULL DEFAULT '',
  error TEXT NOT NULL,
  PRIMARY KEY (workshop_id,id),
  KEY rp_notifications_delivery (workshop_id,status,next_attempt_at,lease_until),
  KEY rp_notifications_client (workshop_id,client_id,created_at),
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id),
  CHECK (status IN ('pending','sent','failed','cancelled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_saas_workshops (
  id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  owner_name VARCHAR(120) NOT NULL,
  created_at BIGINT UNSIGNED NOT NULL,
  FOREIGN KEY (id) REFERENCES rp_workshop(workshop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_saas_session_index (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  kind VARCHAR(8) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expires_at BIGINT UNSIGNED NOT NULL,
  KEY rp_saas_sessions_workshop (workshop_id,kind),
  KEY rp_saas_sessions_expiry (expires_at),
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id) ON DELETE CASCADE,
  CHECK (kind IN ('admin','client'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_registration_requests (
  id VARCHAR(120) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  workshop_name VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  password_hash VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL,
  status VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'pending',
  created_at BIGINT UNSIGNED NOT NULL,
  updated_at BIGINT UNSIGNED NOT NULL,
  reviewed_at BIGINT UNSIGNED NULL,
  reviewed_by VARCHAR(254) NOT NULL DEFAULT '',
  review_note TEXT NOT NULL,
  review_token VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  KEY rp_registration_status (status,created_at),
  CHECK (status IN ('pending','approved','rejected')),
  CHECK ((status='pending' AND password_hash IS NOT NULL AND reviewed_at IS NULL)
    OR (status<>'pending' AND password_hash IS NULL AND reviewed_at IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_staff_admins (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name VARCHAR(320) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  enabled TINYINT UNSIGNED NOT NULL DEFAULT 1,
  created_at BIGINT UNSIGNED NOT NULL,
  updated_at BIGINT UNSIGNED NOT NULL,
  UNIQUE KEY rp_staff_identity (workshop_id,id),
  FOREIGN KEY (workshop_id) REFERENCES rp_workshop(workshop_id),
  CHECK (enabled IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS rp_staff_sessions (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  workshop_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  staff_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  csrf VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expires_at BIGINT UNSIGNED NOT NULL,
  seen_at BIGINT UNSIGNED NOT NULL,
  KEY rp_staff_sessions_owner (workshop_id,staff_id,seen_at),
  KEY rp_staff_sessions_expires (expires_at),
  FOREIGN KEY (workshop_id,staff_id) REFERENCES rp_staff_admins(workshop_id,id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
