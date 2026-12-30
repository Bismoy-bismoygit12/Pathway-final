/**
 * Complete, idempotent database schema for Pathway.
 *
 * ensureSchema() runs on every backend start (before the numbered migrations):
 *   1. Creates every table that does not exist yet (CREATE TABLE IF NOT EXISTS).
 *   2. Adds any column that an older database is missing (ALTER TABLE ... ADD COLUMN).
 *   3. Widens ENUM columns that are missing values the code now uses.
 *
 * It never drops tables, columns or data, so it is safe to run against the live
 * Railway database as well as a brand-new empty database.
 */

const T = "ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";

// Order matters: parents before children (foreign keys).
export const TABLES = [
    {
        name: "users",
        sql: `CREATE TABLE IF NOT EXISTS users (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            full_name VARCHAR(150) NOT NULL,
            email VARCHAR(190) NOT NULL,
            email_verified TINYINT(1) NOT NULL DEFAULT 0,
            email_verified_at TIMESTAMP NULL DEFAULT NULL,
            phone VARCHAR(25) NULL DEFAULT NULL,
            city VARCHAR(100) NULL DEFAULT NULL,
            password_hash VARCHAR(255) NOT NULL,
            role ENUM('patient','doctor','admin') NOT NULL DEFAULT 'patient',
            admin_subrole VARCHAR(40) NULL DEFAULT NULL,
            plan VARCHAR(20) NOT NULL DEFAULT 'free',
            plan_expires_at DATE NULL DEFAULT NULL,
            profile_image VARCHAR(500) NULL DEFAULT NULL,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            account_status VARCHAR(20) NOT NULL DEFAULT 'active',
            last_login_at DATETIME NULL DEFAULT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY email (email),
            UNIQUE KEY phone (phone)
        ) ${T}`
    },
    {
        name: "specialties",
        sql: `CREATE TABLE IF NOT EXISTS specialties (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            description TEXT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY name (name)
        ) ${T}`
    },
    {
        name: "doctor_profiles",
        sql: `CREATE TABLE IF NOT EXISTS doctor_profiles (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            license_number VARCHAR(100) NULL DEFAULT NULL,
            qualifications VARCHAR(255) NULL DEFAULT NULL,
            sub_specialization VARCHAR(190) NULL DEFAULT NULL,
            hospital VARCHAR(190) NULL DEFAULT NULL,
            designation VARCHAR(190) NULL DEFAULT NULL,
            city VARCHAR(100) NULL DEFAULT NULL,
            address VARCHAR(255) NULL DEFAULT NULL,
            bio TEXT NULL,
            languages VARCHAR(255) NULL DEFAULT NULL,
            experience_years INT UNSIGNED DEFAULT 0,
            consultation_fee DECIMAL(10,2) DEFAULT 0.00,
            consultation_type VARCHAR(20) NOT NULL DEFAULT 'both',
            gender VARCHAR(20) NULL DEFAULT NULL,
            date_of_birth DATE NULL DEFAULT NULL,
            approval_status ENUM('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
            review_notes TEXT NULL,
            correction_notes TEXT NULL,
            reviewed_by BIGINT UNSIGNED NULL DEFAULT NULL,
            reviewed_at DATETIME NULL DEFAULT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY user_id (user_id),
            UNIQUE KEY license_number (license_number),
            KEY idx_dp_approval_status (approval_status),
            CONSTRAINT fk_doctor_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        name: "doctor_specialties",
        sql: `CREATE TABLE IF NOT EXISTS doctor_specialties (
            doctor_id BIGINT UNSIGNED NOT NULL,
            specialty_id BIGINT UNSIGNED NOT NULL,
            PRIMARY KEY (doctor_id, specialty_id),
            KEY specialty_id (specialty_id),
            CONSTRAINT doctor_specialties_ibfk_1 FOREIGN KEY (doctor_id) REFERENCES doctor_profiles (id) ON DELETE CASCADE,
            CONSTRAINT doctor_specialties_ibfk_2 FOREIGN KEY (specialty_id) REFERENCES specialties (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        name: "doctor_availability",
        sql: `CREATE TABLE IF NOT EXISTS doctor_availability (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            doctor_id BIGINT UNSIGNED NOT NULL,
            day_of_week VARCHAR(10) NOT NULL,
            start_time TIME NOT NULL,
            end_time TIME NOT NULL,
            slot_duration_minutes INT UNSIGNED NOT NULL DEFAULT 30,
            is_available TINYINT(1) NOT NULL DEFAULT 1,
            consultation_mode VARCHAR(20) NOT NULL DEFAULT 'both',
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_da_doctor (doctor_id),
            CONSTRAINT fk_da_doctor FOREIGN KEY (doctor_id) REFERENCES doctor_profiles (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        name: "doctor_documents",
        sql: `CREATE TABLE IF NOT EXISTS doctor_documents (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            doctor_id BIGINT UNSIGNED NOT NULL,
            document_type VARCHAR(60) NOT NULL DEFAULT 'other',
            title VARCHAR(255) NOT NULL,
            file_url VARCHAR(1000) NOT NULL,
            public_id VARCHAR(255) NULL DEFAULT NULL,
            storage_provider VARCHAR(30) NOT NULL DEFAULT 'local',
            mime_type VARCHAR(100) NULL DEFAULT NULL,
            file_size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
            uploaded_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_dd_doctor (doctor_id),
            CONSTRAINT fk_dd_doctor FOREIGN KEY (doctor_id) REFERENCES doctor_profiles (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        name: "appointments",
        sql: `CREATE TABLE IF NOT EXISTS appointments (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            patient_id BIGINT UNSIGNED NOT NULL,
            doctor_id BIGINT UNSIGNED NOT NULL,
            scheduled_at DATETIME NOT NULL,
            duration_minutes INT UNSIGNED NOT NULL DEFAULT 30,
            consultation_mode ENUM('online','in_person') NOT NULL,
            concerns TEXT NULL,
            doctor_note TEXT NULL,
            consent_to_share_data TINYINT(1) NOT NULL DEFAULT 0,
            status ENUM('requested','pending','confirmed','cancelled','completed','rejected') NOT NULL DEFAULT 'requested',
            cancelled_reason TEXT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_appointment_patient (patient_id),
            KEY idx_appointment_doctor_date (doctor_id, scheduled_at),
            CONSTRAINT appointments_ibfk_1 FOREIGN KEY (patient_id) REFERENCES users (id),
            CONSTRAINT appointments_ibfk_2 FOREIGN KEY (doctor_id) REFERENCES doctor_profiles (id)
        ) ${T}`
    },
    {
        name: "payments",
        sql: `CREATE TABLE IF NOT EXISTS payments (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            appointment_id BIGINT UNSIGNED NULL DEFAULT NULL,
            user_id BIGINT UNSIGNED NULL DEFAULT NULL,
            purpose VARCHAR(30) NOT NULL DEFAULT 'consultation',
            plan_months INT UNSIGNED NULL DEFAULT NULL,
            amount DECIMAL(10,2) NOT NULL,
            currency VARCHAR(3) NOT NULL DEFAULT 'BDT',
            payment_method ENUM('bkash','nagad','card','cash','other') NOT NULL,
            gateway_mode VARCHAR(20) NOT NULL DEFAULT 'manual',
            payer_number VARCHAR(30) NULL DEFAULT NULL,
            transaction_reference VARCHAR(190) NULL DEFAULT NULL,
            gateway_payment_id VARCHAR(190) NULL DEFAULT NULL,
            status ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
            admin_note VARCHAR(500) NULL DEFAULT NULL,
            verified_by BIGINT UNSIGNED NULL DEFAULT NULL,
            verified_at DATETIME NULL DEFAULT NULL,
            paid_at DATETIME NULL DEFAULT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY transaction_reference (transaction_reference),
            KEY idx_payment_appointment (appointment_id),
            KEY idx_payment_user (user_id),
            KEY idx_payment_status (status),
            CONSTRAINT payments_ibfk_1 FOREIGN KEY (appointment_id) REFERENCES appointments (id)
        ) ${T}`
    },
    {
        name: "goal_templates",
        sql: `CREATE TABLE IF NOT EXISTS goal_templates (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            title VARCHAR(190) NOT NULL,
            description TEXT NULL,
            points INT UNSIGNED NOT NULL DEFAULT 0,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            PRIMARY KEY (id)
        ) ${T}`
    },
    {
        name: "user_goals",
        sql: `CREATE TABLE IF NOT EXISTS user_goals (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            goal_template_id BIGINT UNSIGNED NOT NULL,
            assigned_date DATE NOT NULL,
            is_completed TINYINT(1) NOT NULL DEFAULT 0,
            completed_at DATETIME NULL DEFAULT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY unique_user_goal_date (user_id, goal_template_id, assigned_date),
            KEY goal_template_id (goal_template_id),
            CONSTRAINT user_goals_ibfk_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            CONSTRAINT user_goals_ibfk_2 FOREIGN KEY (goal_template_id) REFERENCES goal_templates (id)
        ) ${T}`
    },
    {
        name: "medical_reports",
        sql: `CREATE TABLE IF NOT EXISTS medical_reports (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            report_title VARCHAR(190) NOT NULL,
            report_type VARCHAR(100) NULL DEFAULT NULL,
            file_name VARCHAR(255) NOT NULL,
            storage_path VARCHAR(500) NOT NULL,
            file_url VARCHAR(1000) NULL DEFAULT NULL,
            public_id VARCHAR(255) NULL DEFAULT NULL,
            storage_provider ENUM('cloudinary','local') NOT NULL DEFAULT 'local',
            mime_type VARCHAR(100) NULL DEFAULT NULL,
            file_size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
            notes TEXT NULL,
            uploaded_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_report_user (user_id),
            CONSTRAINT medical_reports_ibfk_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        name: "notifications",
        sql: `CREATE TABLE IF NOT EXISTS notifications (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            title VARCHAR(190) NOT NULL,
            message TEXT NOT NULL,
            notification_type VARCHAR(50) NULL DEFAULT NULL,
            is_read TINYINT(1) NOT NULL DEFAULT 0,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_notification_user (user_id),
            CONSTRAINT notifications_ibfk_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // One-time email codes: signup verification and new admin activation.
        name: "email_otp_codes",
        sql: `CREATE TABLE IF NOT EXISTS email_otp_codes (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            purpose VARCHAR(40) NOT NULL,
            code_hash CHAR(64) NOT NULL,
            attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
            expires_at DATETIME NOT NULL,
            used_at DATETIME NULL DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_otp_user_purpose (user_id, purpose, used_at),
            CONSTRAINT fk_otp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        name: "platform_settings",
        sql: `CREATE TABLE IF NOT EXISTS platform_settings (
            setting_key VARCHAR(100) NOT NULL,
            setting_value JSON NULL,
            updated_by VARCHAR(150) NULL DEFAULT NULL,
            updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (setting_key)
        ) ${T}`
    },
    {
        name: "admin_activity_logs",
        sql: `CREATE TABLE IF NOT EXISTS admin_activity_logs (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            category VARCHAR(50) NOT NULL DEFAULT 'admin_action',
            action VARCHAR(190) NOT NULL,
            target VARCHAR(255) NULL DEFAULT NULL,
            details TEXT NULL,
            actor_user_id BIGINT UNSIGNED NULL DEFAULT NULL,
            actor_name VARCHAR(150) NULL DEFAULT NULL,
            actor_role VARCHAR(50) NULL DEFAULT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_aal_category_created (category, created_at)
        ) ${T}`
    },
    {
        name: "cms_sections",
        sql: `CREATE TABLE IF NOT EXISTS cms_sections (
            section_key VARCHAR(60) NOT NULL,
            draft_json JSON NULL,
            published_json JSON NULL,
            has_unpublished_changes TINYINT(1) NOT NULL DEFAULT 0,
            is_enabled TINYINT(1) NOT NULL DEFAULT 1,
            display_order INT UNSIGNED NOT NULL DEFAULT 10,
            last_saved_draft_at DATETIME NULL DEFAULT NULL,
            last_published_at DATETIME NULL DEFAULT NULL,
            last_published_by VARCHAR(150) NULL DEFAULT NULL,
            PRIMARY KEY (section_key)
        ) ${T}`
    },
    {
        name: "cms_revisions",
        sql: `CREATE TABLE IF NOT EXISTS cms_revisions (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            section_key VARCHAR(60) NOT NULL,
            version_number INT UNSIGNED NOT NULL,
            summary VARCHAR(255) NULL DEFAULT NULL,
            snapshot_json JSON NULL,
            published_by VARCHAR(150) NULL DEFAULT NULL,
            published_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_cr_section_version (section_key, version_number)
        ) ${T}`
    },
    {
        name: "media_assets",
        sql: `CREATE TABLE IF NOT EXISTS media_assets (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            file_name VARCHAR(255) NOT NULL,
            url VARCHAR(1000) NOT NULL,
            public_id VARCHAR(255) NULL DEFAULT NULL,
            storage_provider VARCHAR(30) NOT NULL DEFAULT 'local_asset',
            category VARCHAR(50) NOT NULL DEFAULT 'general',
            mime_type VARCHAR(100) NULL DEFAULT NULL,
            dimensions VARCHAR(30) NULL DEFAULT NULL,
            size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
            alt_text_en VARCHAR(255) NULL DEFAULT NULL,
            alt_text_bn VARCHAR(255) NULL DEFAULT NULL,
            tags_json JSON NULL,
            uploaded_by VARCHAR(150) NULL DEFAULT NULL,
            uploaded_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_ma_category (category)
        ) ${T}`
    },
    {
        name: "trusted_contacts",
        sql: `CREATE TABLE IF NOT EXISTS trusted_contacts (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            name VARCHAR(100) NOT NULL,
            relationship VARCHAR(60) NULL DEFAULT NULL,
            phone VARCHAR(20) NOT NULL,
            notify_on_risk TINYINT(1) NOT NULL DEFAULT 0,
            risk_consent_at DATETIME NULL DEFAULT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_tc_user (user_id),
            CONSTRAINT fk_tc_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // One row each time the app notices risk (AI chat today). It never holds what the person wrote.
        // sms_count > 0 marks the events that texted trusted contacts, which is what the cooldown reads.
        name: "risk_events",
        sql: `CREATE TABLE IF NOT EXISTS risk_events (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NULL DEFAULT NULL,
            source VARCHAR(30) NOT NULL DEFAULT 'chat',
            level VARCHAR(10) NOT NULL,
            sms_status VARCHAR(20) NOT NULL DEFAULT 'not_needed',
            sms_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_risk_user_time (user_id, created_at),
            CONSTRAINT fk_risk_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // One random key per user. It locks that user's CBT worksheets and daily plan in their own
        // browser. The answers themselves are never sent to the server.
        name: "user_device_keys",
        sql: `CREATE TABLE IF NOT EXISTS user_device_keys (
            user_id BIGINT UNSIGNED NOT NULL,
            key_material VARCHAR(64) NOT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (user_id),
            CONSTRAINT fk_udk_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // Sessions ended by Log out or Quick Exit. Only a hash of each token is kept, until it expires.
        name: "revoked_tokens",
        sql: `CREATE TABLE IF NOT EXISTS revoked_tokens (
            token_hash CHAR(64) NOT NULL,
            expires_at DATETIME NOT NULL,
            PRIMARY KEY (token_hash),
            KEY idx_rt_expires (expires_at)
        ) ${T}`
    },
    {
        name: "contact_messages",
        sql: `CREATE TABLE IF NOT EXISTS contact_messages (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(100) NULL DEFAULT NULL,
            contact_info VARCHAR(254) NOT NULL,
            message TEXT NOT NULL,
            is_read TINYINT(1) NOT NULL DEFAULT 0,
            ip_address VARCHAR(64) NULL DEFAULT NULL,
            user_agent VARCHAR(255) NULL DEFAULT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            read_at DATETIME NULL DEFAULT NULL,
            PRIMARY KEY (id),
            KEY idx_cm_read_created (is_read, created_at)
        ) ${T}`
    },
    {
        // Pathway training: one row per user. Which path they chose, their plan and where they are.
        name: "training_enrollments",
        sql: `CREATE TABLE IF NOT EXISTS training_enrollments (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'discovery',
            track_key VARCHAR(40) NULL DEFAULT NULL,
            experience VARCHAR(20) NULL DEFAULT NULL,
            minutes_per_day SMALLINT UNSIGNED NULL DEFAULT NULL,
            difficulty VARCHAR(20) NOT NULL DEFAULT 'normal',
            discovery_json JSON NULL,
            consent_at DATETIME NULL DEFAULT NULL,
            started_at DATETIME NULL DEFAULT NULL,
            paused_at DATETIME NULL DEFAULT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_te_user (user_id),
            CONSTRAINT fk_te_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // One row per lesson day a user has opened. Kept per path, so changing path loses nothing.
        name: "training_day_progress",
        sql: `CREATE TABLE IF NOT EXISTS training_day_progress (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            track_key VARCHAR(40) NOT NULL,
            day_no SMALLINT UNSIGNED NOT NULL,
            task_answer TEXT NULL,
            task_feedback TEXT NULL,
            task_submitted_at DATETIME NULL DEFAULT NULL,
            quiz_tries SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            quiz_passed_at DATETIME NULL DEFAULT NULL,
            completed_at DATETIME NULL DEFAULT NULL,
            completed_on DATE NULL DEFAULT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_tdp_user_track_day (user_id, track_key, day_no),
            CONSTRAINT fk_tdp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // Which doctor a user lets see their training progress. No row, or revoked_at set, means no access.
        name: "training_doctor_access",
        sql: `CREATE TABLE IF NOT EXISTS training_doctor_access (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            doctor_id BIGINT UNSIGNED NOT NULL,
            granted_at DATETIME NOT NULL,
            revoked_at DATETIME NULL DEFAULT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_tda_user_doctor (user_id, doctor_id),
            KEY idx_tda_doctor (doctor_id),
            CONSTRAINT fk_tda_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        name: "training_certificates",
        sql: `CREATE TABLE IF NOT EXISTS training_certificates (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            track_key VARCHAR(40) NOT NULL,
            code VARCHAR(20) NOT NULL,
            holder_name VARCHAR(150) NOT NULL,
            explanation TEXT NULL,
            issued_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_tc_code (code),
            UNIQUE KEY uniq_tc_user_track (user_id, track_key),
            CONSTRAINT fk_tcert_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // How many times a user called the AI trainer on one day, to keep the AI cost in check.
        name: "training_ai_usage",
        sql: `CREATE TABLE IF NOT EXISTS training_ai_usage (
            user_id BIGINT UNSIGNED NOT NULL,
            used_on DATE NOT NULL,
            calls INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (user_id, used_on),
            CONSTRAINT fk_tau_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // Screening questionnaire results (PHQ-9, GAD-7, AUDIT). Only the total score is kept:
        // the answers to the individual questions never leave the patient's device.
        name: "user_assessments",
        sql: `CREATE TABLE IF NOT EXISTS user_assessments (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT UNSIGNED NOT NULL,
            instrument VARCHAR(10) NOT NULL,
            score TINYINT UNSIGNED NOT NULL,
            taken_on DATE NOT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_ua_user_instrument_day (user_id, instrument, taken_on),
            CONSTRAINT fk_ua_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // One row per patient per day they used the app. Feeds the active-user and retention counts.
        name: "user_activity_days",
        sql: `CREATE TABLE IF NOT EXISTS user_activity_days (
            user_id BIGINT UNSIGNED NOT NULL,
            activity_date DATE NOT NULL,
            PRIMARY KEY (user_id, activity_date),
            KEY idx_uad_date (activity_date),
            CONSTRAINT fk_uad_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    },
    {
        // One review per completed appointment. Shown publicly without the patient's name.
        name: "doctor_reviews",
        sql: `CREATE TABLE IF NOT EXISTS doctor_reviews (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            appointment_id BIGINT UNSIGNED NOT NULL,
            doctor_id BIGINT UNSIGNED NOT NULL,
            patient_id BIGINT UNSIGNED NOT NULL,
            rating TINYINT UNSIGNED NOT NULL,
            comment VARCHAR(1000) NULL DEFAULT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'published',
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_dr_appointment (appointment_id),
            KEY idx_dr_doctor_status (doctor_id, status),
            CONSTRAINT fk_dr_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
            CONSTRAINT fk_dr_doctor FOREIGN KEY (doctor_id) REFERENCES doctor_profiles (id) ON DELETE CASCADE,
            CONSTRAINT fk_dr_patient FOREIGN KEY (patient_id) REFERENCES users (id) ON DELETE CASCADE
        ) ${T}`
    }
];

/**
 * Columns that older databases may be missing. Each entry is added with
 * ALTER TABLE ... ADD COLUMN only when absent. Never modifies existing data.
 */
export const EXPECTED_COLUMNS = {
    users: {
        email_verified: "TINYINT(1) NOT NULL DEFAULT 1",
        email_verified_at: "TIMESTAMP NULL DEFAULT NULL",
        city: "VARCHAR(100) NULL DEFAULT NULL",
        admin_subrole: "VARCHAR(40) NULL DEFAULT NULL",
        plan: "VARCHAR(20) NOT NULL DEFAULT 'free'",
        plan_expires_at: "DATE NULL DEFAULT NULL",
        account_status: "VARCHAR(20) NOT NULL DEFAULT 'active'",
        last_login_at: "DATETIME NULL DEFAULT NULL"
    },
    doctor_profiles: {
        qualifications: "VARCHAR(255) NULL DEFAULT NULL",
        sub_specialization: "VARCHAR(190) NULL DEFAULT NULL",
        hospital: "VARCHAR(190) NULL DEFAULT NULL",
        designation: "VARCHAR(190) NULL DEFAULT NULL",
        city: "VARCHAR(100) NULL DEFAULT NULL",
        address: "VARCHAR(255) NULL DEFAULT NULL",
        languages: "VARCHAR(255) NULL DEFAULT NULL",
        consultation_type: "VARCHAR(20) NOT NULL DEFAULT 'both'",
        gender: "VARCHAR(20) NULL DEFAULT NULL",
        date_of_birth: "DATE NULL DEFAULT NULL",
        review_notes: "TEXT NULL",
        correction_notes: "TEXT NULL",
        reviewed_by: "BIGINT UNSIGNED NULL DEFAULT NULL",
        reviewed_at: "DATETIME NULL DEFAULT NULL"
    },
    appointments: {
        doctor_note: "TEXT NULL",
        cancelled_reason: "TEXT NULL"
    },
    medical_reports: {
        file_url: "VARCHAR(1000) NULL DEFAULT NULL",
        public_id: "VARCHAR(255) NULL DEFAULT NULL",
        storage_provider: "ENUM('cloudinary','local') NOT NULL DEFAULT 'local'",
        mime_type: "VARCHAR(100) NULL DEFAULT NULL",
        file_size_bytes: "INT UNSIGNED NOT NULL DEFAULT 0",
        notes: "TEXT NULL"
    },
    payments: {
        user_id: "BIGINT UNSIGNED NULL DEFAULT NULL",
        purpose: "VARCHAR(30) NOT NULL DEFAULT 'consultation'",
        plan_months: "INT UNSIGNED NULL DEFAULT NULL",
        gateway_mode: "VARCHAR(20) NOT NULL DEFAULT 'manual'",
        payer_number: "VARCHAR(30) NULL DEFAULT NULL",
        gateway_payment_id: "VARCHAR(190) NULL DEFAULT NULL",
        admin_note: "VARCHAR(500) NULL DEFAULT NULL",
        verified_by: "BIGINT UNSIGNED NULL DEFAULT NULL",
        verified_at: "DATETIME NULL DEFAULT NULL"
    },
    trusted_contacts: {
        notify_on_risk: "TINYINT(1) NOT NULL DEFAULT 0",
        risk_consent_at: "DATETIME NULL DEFAULT NULL"
    },
    cms_sections: {
        is_enabled: "TINYINT(1) NOT NULL DEFAULT 1",
        display_order: "INT UNSIGNED NOT NULL DEFAULT 10"
    }
};

/** ENUM columns that must contain these values (widened in place, data kept). */
const REQUIRED_ENUM_VALUES = [
    { table: "doctor_profiles", column: "approval_status", values: ["pending", "approved", "rejected", "suspended"], def: "NOT NULL DEFAULT 'pending'" },
    { table: "appointments", column: "status", values: ["requested", "pending", "confirmed", "cancelled", "completed", "rejected"], def: "NOT NULL DEFAULT 'requested'" }
];

/** CMS sections the frontend reads. Missing rows are created empty so admins can edit them. */
const DEFAULT_CMS_SECTIONS = [
    ["homepage", 1, "{}"],
    ["about", 2, "{}"],
    ["articles", 4, "[]"],
    ["faqs", 5, "[]"],
    ["contact", 6, "{}"],
    ["navigation", 7, "{}"],
    ["footer", 8, "{}"],
    ["seo", 9, "{}"]
];

function parseEnumValues(columnType) {
    const match = /^enum\((.*)\)$/i.exec(String(columnType || ""));
    if (!match) return null;
    return match[1].split(",").map((v) => v.trim().replace(/^'|'$/g, "").replace(/''/g, "'"));
}

export async function ensureSchema(conn) {
    for (const table of TABLES) {
        await conn.query(table.sql);
    }

    const [colRows] = await conn.query(
        `SELECT TABLE_NAME AS t, COLUMN_NAME AS c, COLUMN_TYPE AS type, IS_NULLABLE AS nullable
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()`
    );
    const existing = new Map();
    for (const row of colRows) {
        existing.set(`${row.t}.${row.c}`, row);
    }

    for (const [table, columns] of Object.entries(EXPECTED_COLUMNS)) {
        for (const [column, definition] of Object.entries(columns)) {
            if (!existing.has(`${table}.${column}`)) {
                console.log(`Schema: adding missing column ${table}.${column}`);
                await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
            }
        }
    }

    for (const rule of REQUIRED_ENUM_VALUES) {
        const row = existing.get(`${rule.table}.${rule.column}`);
        const current = row ? parseEnumValues(row.type) : null;
        if (!current) continue;
        const missing = rule.values.filter((v) => !current.includes(v));
        if (missing.length === 0) continue;
        const merged = [...current, ...missing].map((v) => `'${v.replace(/'/g, "''")}'`).join(",");
        console.log(`Schema: widening ${rule.table}.${rule.column} with ${missing.join(", ")}`);
        await conn.query(
            `ALTER TABLE \`${rule.table}\` MODIFY COLUMN \`${rule.column}\` ENUM(${merged}) COLLATE utf8mb4_unicode_ci ${rule.def}`
        );
    }

    // Subscription payments have no appointment, so appointment_id must allow NULL.
    const paymentAppt = existing.get("payments.appointment_id");
    if (paymentAppt && paymentAppt.nullable === "NO") {
        console.log("Schema: allowing NULL payments.appointment_id for subscription payments");
        await conn.query(`ALTER TABLE payments MODIFY COLUMN appointment_id BIGINT UNSIGNED NULL DEFAULT NULL`);
    }

    for (const [key, order, emptyJson] of DEFAULT_CMS_SECTIONS) {
        await conn.query(
            `INSERT IGNORE INTO cms_sections
             (section_key, draft_json, published_json, has_unpublished_changes, is_enabled, display_order, last_saved_draft_at, last_published_at, last_published_by)
             VALUES (?, ?, ?, 0, 1, ?, NOW(), NOW(), 'System Bootstrap')`,
            [key, emptyJson, emptyJson, order]
        );
    }
}
