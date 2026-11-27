import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import pool from "../config/db.js";

dotenv.config();

async function run() {
    const emailArg = process.argv[2] && process.argv[3] ? process.argv[2] : process.env.SUPER_ADMIN_EMAIL;
    const passwordArg = process.argv[2] && process.argv[3] ? process.argv[3] : process.argv[2];

    if (!emailArg || !passwordArg || passwordArg.length < 8) {
        console.error(
            'Usage: npm run admin:set-password -- "<new_password_min_8_chars>"  OR  "<admin_email>" "<new_password>"'
        );
        process.exit(1);
    }

    const email = String(emailArg).trim().toLowerCase();
    const hash = await bcrypt.hash(passwordArg, 12);

    const [rows] = await pool.execute(
        `SELECT id, role FROM users WHERE email = ? LIMIT 1`,
        [email]
    );

    if (rows.length === 0) {
        await pool.execute(
            `INSERT INTO users
             (full_name, email, email_verified, email_verified_at, password_hash, role, admin_subrole, is_active, account_status)
             VALUES ('Pathway Super Admin', ?, 1, NOW(), ?, 'admin', 'super_admin', 1, 'active')`,
            [email, hash]
        );
        console.log(`Created Super Admin account for ${email}.`);
    } else {
        await pool.execute(
            `UPDATE users
             SET password_hash = ?, role = 'admin', admin_subrole = 'super_admin',
                 email_verified = 1, email_verified_at = COALESCE(email_verified_at, NOW()),
                 is_active = 1, account_status = 'active'
             WHERE id = ?`,
            [hash, rows[0].id]
        );
        console.log(`Updated Super Admin password hash in MySQL for ${email}.`);
    }

    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
        const nextLines = [];
        let updatedEmail = false;
        let updatedHash = false;

        for (const line of lines) {
            if (line.startsWith("SUPER_ADMIN_EMAIL=")) {
                nextLines.push(`SUPER_ADMIN_EMAIL=${email}`);
                updatedEmail = true;
            } else if (line.startsWith("SUPER_ADMIN_PASSWORD_HASH=")) {
                nextLines.push(`SUPER_ADMIN_PASSWORD_HASH='${hash}'`);
                updatedHash = true;
            } else if (line.length > 0 || nextLines.length === 0 || nextLines[nextLines.length - 1] !== "") {
                nextLines.push(line);
            }
        }

        if (!updatedEmail) nextLines.push(`SUPER_ADMIN_EMAIL=${email}`);
        if (!updatedHash) nextLines.push(`SUPER_ADMIN_PASSWORD_HASH='${hash}'`);
        fs.writeFileSync(envPath, `${nextLines.join("\n").replace(/\n+$/, "")}\n`, "utf8");
        console.log("Synchronized SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD_HASH in backend/.env.");
    }

    await pool.end();
}

run().catch(async (err) => {
    console.error("Failed to update Super Admin password:", err.message);
    await pool.end().catch(() => {});
    process.exit(1);
});
