import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");

const RUN = Date.now();
const EMAIL = `docprofile_${RUN}@pathway.test`;
const SPECIALTY = `Test Specialty ${RUN}`;
const PASS = "TestPass!2026";
const PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
);
const phone = (n) => `017${String((RUN + n) % 1e8).padStart(8, "0")}`;
let server;
let baseUrl;
let token;
let doctorId;
const userIds = [];

async function call(method, url, body) {
    const isForm = body instanceof FormData;
    const res = await fetch(`${baseUrl}/api${url}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, ...(body && !isForm ? { "Content-Type": "application/json" } : {}) },
        body: body && !isForm ? JSON.stringify(body) : body
    });
    return { status: res.status, data: await res.json() };
}

const myProfile = async () => (await call("GET", "/doctor/me/profile")).data.profile;

function photoForm(buffer, name, type) {
    const fd = new FormData();
    fd.append("photo", new Blob([buffer], { type }), name);
    return fd;
}

describe("A doctor who signed up without a photo can edit their profile later", () => {
    before(async () => {
        await ensureBackendInitialized();
        const hash = await bcrypt.hash(PASS, 4);
        const insertUser = async (email, role, phoneNumber) => {
            const [r] = await pool.execute(
                `INSERT INTO users (full_name, email, email_verified, email_verified_at, phone, password_hash, role, is_active, account_status)
                 VALUES ('Dr. No Photo', ?, 1, NOW(), ?, ?, ?, 1, 'active')`,
                [email, phoneNumber, hash, role]
            );
            userIds.push(r.insertId);
            return r.insertId;
        };
        await pool.execute("INSERT INTO specialties (name) VALUES (?)", [SPECIALTY]);
        await insertUser(`other_${EMAIL}`, "patient", phone(1));
        const userId = await insertUser(EMAIL, "doctor", phone(2));
        const [dp] = await pool.execute(
            `INSERT INTO doctor_profiles (user_id, license_number, qualifications, hospital) VALUES (?, ?, 'MBBS', 'Old Hospital')`,
            [userId, `BMDC-P-${RUN}`]
        );
        doctorId = dp.insertId;
        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        const res = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: EMAIL, password: PASS })
        });
        ({ token } = await res.json());
        assert.ok(token, "login");
    });

    after(async () => {
        await pool.query("DELETE FROM users WHERE id IN (?)", [userIds]);
        await pool.execute("DELETE FROM specialties WHERE name = ?", [SPECIALTY]);
        await new Promise((resolve) => server.close(resolve));
        await pool.end();
    });

    it("uploads a photo and serves it", async () => {
        assert.equal((await myProfile()).profile_image, null);
        const res = await call("POST", "/doctor/me/photo", photoForm(PNG, "me.png", "image/png"));
        assert.equal(res.status, 200, JSON.stringify(res.data));
        const url = res.data.profile_image;
        assert.equal((await myProfile()).profile_image, url);
        if (url.startsWith("/uploads/media/")) {
            const img = await fetch(`${baseUrl}${url}`);
            assert.equal(img.status, 200);
            assert.deepEqual(Buffer.from(await img.arrayBuffer()), PNG);
            await fs.unlink(path.join(process.cwd(), url));
        }
    });

    it("refuses a file that is not an image, with a clear message", async () => {
        const res = await call("POST", "/doctor/me/photo", photoForm(PNG, "me.pdf", "application/pdf"));
        assert.equal(res.status, 400);
        assert.match(res.data.message, /Unsupported file type/);
        assert.equal((await call("POST", "/doctor/me/photo", new FormData())).status, 400);
        const empty = await call("POST", "/doctor/me/photo", photoForm(Buffer.alloc(0), "me.png", "image/png"));
        assert.equal(empty.status, 400);
    });

    it("saves every editable field", async () => {
        const changes = {
            full_name: "Dr. New Name",
            phone: phone(3),
            hospital: "New Hospital",
            designation: "Professor",
            sub_specialization: "Addiction Psychiatry",
            city: "Sylhet",
            address: "12 Lake Road",
            languages: "Bengali",
            experience_years: 9,
            consultation_fee: 800,
            consultation_type: "online",
            bio: "New bio",
            specialties: [SPECIALTY]
        };
        const res = await call("PATCH", "/doctor/me/profile", changes);
        assert.equal(res.status, 200, JSON.stringify(res.data));
        const profile = await myProfile();
        for (const [key, value] of Object.entries(changes)) assert.deepEqual(profile[key], value, key);
    });

    it("explains a phone number that is already taken and saves nothing", async () => {
        const res = await call("PATCH", "/doctor/me/profile", { phone: phone(1), hospital: "Should Not Save" });
        assert.equal(res.status, 409);
        assert.match(res.data.message, /already registered/);
        assert.equal((await myProfile()).hospital, "New Hospital");
    });

    it("does not let the doctor change the admin-verified credentials", async () => {
        await call("PATCH", "/doctor/me/profile", { license_number: "FAKE", qualifications: "FAKE", approval_status: "approved" });
        const [[row]] = await pool.execute(
            "SELECT license_number, qualifications, approval_status FROM doctor_profiles WHERE id = ?",
            [doctorId]
        );
        assert.deepEqual({ ...row }, { license_number: `BMDC-P-${RUN}`, qualifications: "MBBS", approval_status: "pending" });
    });
});
