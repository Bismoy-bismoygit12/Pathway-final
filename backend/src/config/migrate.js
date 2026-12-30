import pool from "./db.js";
import { ensureSchema } from "./schema.js";

async function columnExists(conn, tableName, columnName) {
    const [rows] = await conn.execute(
        `SELECT COUNT(*) AS cnt
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [tableName, columnName]
    );
    return rows[0].cnt > 0;
}

async function tableExists(conn, tableName) {
    const [rows] = await conn.execute(
        `SELECT COUNT(*) AS cnt
         FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
        [tableName]
    );
    return rows[0].cnt > 0;
}

async function indexExists(conn, tableName, indexName) {
    const [rows] = await conn.execute(
        `SELECT COUNT(*) AS cnt
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
        [tableName, indexName]
    );
    return rows[0].cnt > 0;
}

const DEFAULT_SERVICES_CMS = {
    badgeEn: "Recovery & Clinical Services",
    badgeBn: "সুস্থতা ও ক্লিনিক্যাল সেবা",
    pageTitleEn: "Compassionate Programs Built Around Your Pace",
    pageTitleBn: "আপনার গতি ও গোপনীয়তা অনুযায়ী সাজানো সেবা",
    pageDescriptionEn:
        "From daily micro-habits and confidential AI support to verified BMDC-registered psychiatric consultations, every Pathway service prioritizes safety and dignity.",
    pageDescriptionBn:
        "দৈনিক ছোট অভ্যাস ও গোপনীয় সহায়তা থেকে শুরু করে যাচাইকৃত সাইকিয়াট্রিস্ট পরামর্শ—পাথওয়ের প্রতিটি সেবা আপনার নিরাপত্তা ও আত্মমর্যাদাকে প্রাধান্য দেয়।",
    services: [
        {
            id: "srv-1",
            order: 1,
            enabled: true,
            titleEn: "Verified Psychiatric Consultations",
            titleBn: "যাচাইকৃত সাইকিয়াট্রিস্ট পরামর্শ",
            descriptionEn:
                "Book private online video sessions or in-person clinic visits with BMDC-registered addiction and mental health specialists.",
            descriptionBn:
                "BMDC নিবন্ধিত বিশেষজ্ঞ চিকিৎসকদের সাথে গোপনীয় অনলাইন ভিডিও বা চেম্বার ভিজিট বুক করুন।",
            imageUrl:
                "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=900&auto=format&fit=crop",
            ctaLabelEn: "Browse Doctors",
            ctaLabelBn: "ডাক্তার খুঁজুন",
            ctaLink: "/doctors"
        },
        {
            id: "srv-2",
            order: 2,
            enabled: true,
            titleEn: "Daily Recovery Micro-Habits",
            titleBn: "দৈনিক সুস্থতার মাইক্রো-অভ্যাস",
            descriptionEn:
                "2-to-10 minute calming practices including box breathing, urge surfing, hydration resets, and gratitude reflections without streak-shaming.",
            descriptionBn:
                "বক্স ব্রিদিং, আর্জ সার্ফিং, পানি পান ও কৃতজ্ঞতা চর্চার মতো ২-১০ মিনিটের সহজ অনুশীলন।",
            imageUrl:
                "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&auto=format&fit=crop",
            ctaLabelEn: "Start Daily Goals",
            ctaLabelBn: "অভ্যাস শুরু করুন",
            ctaLink: "/register"
        },
        {
            id: "srv-3",
            order: 3,
            enabled: true,
            titleEn: "Confidential Medical Report Vault",
            titleBn: "সুরক্ষিত মেডিকেল রিপোর্ট সংরক্ষণ",
            descriptionEn:
                "Store lab panels privately and control with a single toggle which verified doctors are permitted to review each report.",
            descriptionBn:
                "আপনার ল্যাব রিপোর্ট সম্পূর্ণ গোপনে সংরক্ষণ করুন এবং নির্দিষ্ট ডাক্তারকে দেখার অনুমতি দিন।",
            imageUrl:
                "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1200&auto=format&fit=crop",
            ctaLabelEn: "Manage Reports",
            ctaLabelBn: "রিপোর্ট দেখুন",
            ctaLink: "/dashboard"
        },
        {
            id: "srv-4",
            order: 4,
            enabled: true,
            titleEn: "24/7 Crisis & Relapse Safety Net",
            titleBn: "২৪/৭ জরুরি ক্রাইসিস সহায়তা",
            descriptionEn:
                "Immediate access to verified national emergency hotlines, accredited clinical centers, and grounding exercises without login barriers.",
            descriptionBn:
                "লগইন ছাড়াই যেকোনো সময় জাতীয় জরুরি হেল্পলাইন, অনুমোদিত কেন্দ্র ও গ্রাউন্ডিং টুল।",
            imageUrl:
                "https://images.unsplash.com/photo-1511295742362-92c96b1cf484?w=800&auto=format&fit=crop",
            ctaLabelEn: "Emergency Support",
            ctaLabelBn: "জরুরি সহায়তা",
            ctaLink: "/emergency"
        }
    ]
};

const migrations = [
    {
        name: "009_email_verification_and_security.sql",
        async up(conn) {
            if (!(await columnExists(conn, "users", "email_verified"))) {
                await conn.execute(
                    `ALTER TABLE users ADD COLUMN email_verified TINYINT(1) NOT NULL DEFAULT 0 AFTER email`
                );
                // Preserve access for existing pre-migration accounts
                await conn.execute(`UPDATE users SET email_verified = 1`);
            }

            if (!(await columnExists(conn, "users", "email_verified_at"))) {
                await conn.execute(
                    `ALTER TABLE users ADD COLUMN email_verified_at TIMESTAMP NULL DEFAULT NULL AFTER email_verified`
                );
                await conn.execute(
                    `UPDATE users SET email_verified_at = COALESCE(created_at, NOW()) WHERE email_verified = 1 AND email_verified_at IS NULL`
                );
            }

            if (!(await tableExists(conn, "email_verification_tokens"))) {
                await conn.execute(`
                    CREATE TABLE email_verification_tokens (
                        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                        user_id BIGINT UNSIGNED NOT NULL,
                        token_hash CHAR(64) COLLATE utf8mb4_unicode_ci NOT NULL,
                        expires_at DATETIME NOT NULL,
                        used_at DATETIME NULL DEFAULT NULL,
                        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (id),
                        UNIQUE KEY uniq_evt_token_hash (token_hash),
                        KEY idx_evt_user_created (user_id, created_at),
                        CONSTRAINT fk_evt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                `);
            }

            if (!(await tableExists(conn, "password_reset_tokens"))) {
                await conn.execute(`
                    CREATE TABLE password_reset_tokens (
                        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                        user_id BIGINT UNSIGNED NOT NULL,
                        token_hash CHAR(64) COLLATE utf8mb4_unicode_ci NOT NULL,
                        expires_at DATETIME NOT NULL,
                        used_at DATETIME NULL DEFAULT NULL,
                        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (id),
                        UNIQUE KEY uniq_prt_token_hash (token_hash),
                        KEY idx_prt_user_created (user_id, created_at),
                        CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                `);
            }
        }
    },
    {
        name: "010_appointments_reports_checkins.sql",
        async up(conn) {
            // Support 'requested' status alongside existing statuses
            await conn.execute(`
                ALTER TABLE appointments
                MODIFY COLUMN status ENUM('requested','pending','confirmed','cancelled','completed','rejected')
                COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'requested'
            `);

            if (!(await columnExists(conn, "appointments", "doctor_note"))) {
                await conn.execute(
                    `ALTER TABLE appointments ADD COLUMN doctor_note TEXT COLLATE utf8mb4_unicode_ci NULL AFTER concerns`
                );
            }

            if (!(await columnExists(conn, "appointments", "cancelled_reason"))) {
                await conn.execute(
                    `ALTER TABLE appointments ADD COLUMN cancelled_reason TEXT COLLATE utf8mb4_unicode_ci NULL AFTER status`
                );
            }

            if (!(await columnExists(conn, "medical_reports", "file_url"))) {
                await conn.execute(
                    `ALTER TABLE medical_reports ADD COLUMN file_url VARCHAR(1000) COLLATE utf8mb4_unicode_ci NULL AFTER storage_path`
                );
            }
            if (!(await columnExists(conn, "medical_reports", "public_id"))) {
                await conn.execute(
                    `ALTER TABLE medical_reports ADD COLUMN public_id VARCHAR(255) COLLATE utf8mb4_unicode_ci NULL AFTER file_url`
                );
            }
            if (!(await columnExists(conn, "medical_reports", "storage_provider"))) {
                await conn.execute(
                    `ALTER TABLE medical_reports ADD COLUMN storage_provider ENUM('cloudinary','local') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'local' AFTER public_id`
                );
            }
            if (!(await columnExists(conn, "medical_reports", "mime_type"))) {
                await conn.execute(
                    `ALTER TABLE medical_reports ADD COLUMN mime_type VARCHAR(100) COLLATE utf8mb4_unicode_ci NULL AFTER storage_provider`
                );
            }
            if (!(await columnExists(conn, "medical_reports", "file_size_bytes"))) {
                await conn.execute(
                    `ALTER TABLE medical_reports ADD COLUMN file_size_bytes INT UNSIGNED NOT NULL DEFAULT 0 AFTER mime_type`
                );
            }
            if (!(await columnExists(conn, "medical_reports", "notes"))) {
                await conn.execute(
                    `ALTER TABLE medical_reports ADD COLUMN notes TEXT COLLATE utf8mb4_unicode_ci NULL AFTER file_size_bytes`
                );
            }

            if (!(await tableExists(conn, "report_doctor_shares"))) {
                await conn.execute(`
                    CREATE TABLE report_doctor_shares (
                        report_id BIGINT UNSIGNED NOT NULL,
                        doctor_id BIGINT UNSIGNED NOT NULL,
                        granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (report_id, doctor_id),
                        KEY idx_rds_doctor (doctor_id),
                        CONSTRAINT fk_rds_report FOREIGN KEY (report_id) REFERENCES medical_reports (id) ON DELETE CASCADE,
                        CONSTRAINT fk_rds_doctor FOREIGN KEY (doctor_id) REFERENCES doctor_profiles (id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                `);
            }

            if (!(await tableExists(conn, "mood_checkins"))) {
                await conn.execute(`
                    CREATE TABLE mood_checkins (
                        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                        user_id BIGINT UNSIGNED NOT NULL,
                        mood ENUM('peaceful','good','neutral','struggling','heavy') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'neutral',
                        craving_level TINYINT UNSIGNED NOT NULL DEFAULT 0,
                        triggers_json JSON NULL,
                        notes TEXT COLLATE utf8mb4_unicode_ci NULL,
                        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (id),
                        KEY idx_mc_user_created (user_id, created_at),
                        CONSTRAINT fk_mc_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                `);
            }

            if (!(await indexExists(conn, "doctor_profiles", "idx_dp_approval_status"))) {
                await conn.execute(
                    `ALTER TABLE doctor_profiles ADD INDEX idx_dp_approval_status (approval_status)`
                );
            }
        }
    },
    {
        name: "011_cms_services_and_ordering.sql",
        async up(conn) {
            if (!(await columnExists(conn, "cms_sections", "is_enabled"))) {
                await conn.execute(
                    `ALTER TABLE cms_sections ADD COLUMN is_enabled TINYINT(1) NOT NULL DEFAULT 1 AFTER has_unpublished_changes`
                );
            }
            if (!(await columnExists(conn, "cms_sections", "display_order"))) {
                await conn.execute(
                    `ALTER TABLE cms_sections ADD COLUMN display_order INT UNSIGNED NOT NULL DEFAULT 10 AFTER is_enabled`
                );
            }

            const [existing] = await conn.execute(
                `SELECT section_key FROM cms_sections WHERE section_key = 'services'`
            );
            if (existing.length === 0) {
                const payload = JSON.stringify(DEFAULT_SERVICES_CMS);
                await conn.execute(
                    `INSERT INTO cms_sections (section_key, draft_json, published_json, has_unpublished_changes, is_enabled, display_order, last_saved_draft_at, last_published_at, last_published_by)
                     VALUES ('services', ?, ?, 0, 1, 3, NOW(), NOW(), 'System Migration')`,
                    [payload, payload]
                );
            }

            // Ensure homepage section_order metadata exists cleanly if not already set
            const [hpRows] = await conn.execute(
                `SELECT published_json, draft_json FROM cms_sections WHERE section_key = 'homepage'`
            );
            if (hpRows.length > 0) {
                const pub = typeof hpRows[0].published_json === "string"
                    ? JSON.parse(hpRows[0].published_json)
                    : hpRows[0].published_json;
                const draft = typeof hpRows[0].draft_json === "string"
                    ? JSON.parse(hpRows[0].draft_json)
                    : hpRows[0].draft_json;
                if (!pub.sectionOrder) {
                    const defaultBlocks = [
                        { key: "hero", label: "Hero Section", enabled: true },
                        { key: "pillars", label: "Core Feature Pillars", enabled: true },
                        { key: "metrics", label: "Metrics Banner", enabled: true },
                        { key: "howItWorks", label: "How It Works Steps", enabled: true },
                        { key: "doctors", label: "Featured Psychiatrists", enabled: true },
                        { key: "testimonials", label: "Testimonials", enabled: true },
                        { key: "library", label: "Educational Library", enabled: true },
                        { key: "bottomCta", label: "Bottom Call-to-Action", enabled: true }
                    ];
                    pub.sectionOrder = defaultBlocks;
                    draft.sectionOrder = defaultBlocks;
                    await conn.execute(
                        `UPDATE cms_sections SET published_json = ?, draft_json = ? WHERE section_key = 'homepage'`,
                        [JSON.stringify(pub), JSON.stringify(draft)]
                    );
                }
            }
        }
    },
    {
        name: "012_goal_template_codes.sql",
        async up(conn) {
            // Daily CBT goals are identified by a stable text code (e.g. "cope-urge-surf").
            if (!(await columnExists(conn, "goal_templates", "code"))) {
                await conn.execute(
                    `ALTER TABLE goal_templates ADD COLUMN code VARCHAR(60) COLLATE utf8mb4_unicode_ci NULL AFTER id`
                );
            }
            if (!(await indexExists(conn, "goal_templates", "uniq_goal_template_code"))) {
                await conn.execute(`ALTER TABLE goal_templates ADD UNIQUE INDEX uniq_goal_template_code (code)`);
            }
        }
    },
    {
        name: "013_backfill_user_activity_days.sql",
        async up(conn) {
            // Active days were not recorded before. Fill them from what is already known
            // (finished goals, check-ins, last sign-in) so the admin figures do not start empty.
            if (!(await tableExists(conn, "user_activity_days"))) return;
            await conn.execute(
                `INSERT IGNORE INTO user_activity_days (user_id, activity_date)
                 SELECT ug.user_id, DATE(ug.completed_at) FROM user_goals ug
                 JOIN users u ON u.id = ug.user_id AND u.role = 'patient'
                 WHERE ug.completed_at IS NOT NULL`
            );
            if (await tableExists(conn, "mood_checkins")) {
                await conn.execute(
                    `INSERT IGNORE INTO user_activity_days (user_id, activity_date)
                     SELECT mc.user_id, DATE(mc.created_at) FROM mood_checkins mc
                     JOIN users u ON u.id = mc.user_id AND u.role = 'patient'`
                );
            }
            await conn.execute(
                `INSERT IGNORE INTO user_activity_days (user_id, activity_date)
                 SELECT id, DATE(last_login_at) FROM users
                 WHERE role = 'patient' AND last_login_at IS NOT NULL`
            );
        }
    }
];

export async function runMigrations() {
    const conn = await pool.getConnection();
    // Only one process migrates at a time (e.g. old + new container during a deploy).
    let locked = false;
    try {
        const [lockRows] = await conn.query(`SELECT GET_LOCK('pathway_migrations', 120) AS got`);
        locked = Number(lockRows?.[0]?.got) === 1;
        if (!locked) throw new Error("Timed out waiting for the migration lock.");
        await conn.execute(`
            CREATE TABLE IF NOT EXISTS migrations_history (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT,
                migration_name VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
                executed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                UNIQUE KEY migration_name (migration_name)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        // Create any missing tables/columns first so a brand-new database works.
        await ensureSchema(conn);

        const [appliedRows] = await conn.execute(`SELECT migration_name FROM migrations_history`);
        const applied = new Set(appliedRows.map((r) => r.migration_name));

        for (const migration of migrations) {
            if (applied.has(migration.name)) continue;
            console.log(`Applying migration: ${migration.name}`);
            await migration.up(conn);
            await conn.execute(
                `INSERT INTO migrations_history (migration_name) VALUES (?)`,
                [migration.name]
            );
            console.log(`Migration applied: ${migration.name}`);
        }
    } finally {
        if (locked) await conn.query(`SELECT RELEASE_LOCK('pathway_migrations')`).catch(() => {});
        conn.release();
    }
}

if (process.argv[1]?.endsWith("migrate.js")) {
    runMigrations()
        .then(() => {
            console.log("All migrations completed.");
            process.exit(0);
        })
        .catch((err) => {
            console.error("Migration error:", err);
            process.exit(1);
        });
}
