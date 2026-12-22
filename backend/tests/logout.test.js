import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");

const EMAIL = `logout_${Date.now()}@pathway.test`;
const PASS = "TestPass!2026";
let server;
let baseUrl;
let userId;

async function login() {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: EMAIL, password: PASS })
    });
    const { token } = await res.json();
    assert.ok(token, "login");
    return token;
}

const me = async (token) =>
    (await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })).status;

// A string body is sent as text/plain, the same as navigator.sendBeacon does.
const logout = async (body) => (await fetch(`${baseUrl}/api/auth/logout`, { method: "POST", body })).status;

describe("Logout ends the session on the server", () => {
    before(async () => {
        await ensureBackendInitialized();
        const [r] = await pool.execute(
            `INSERT INTO users (full_name, email, email_verified, email_verified_at, password_hash, role, is_active, account_status)
             VALUES ('Logout Patient', ?, 1, NOW(), ?, 'patient', 1, 'active')`,
            [EMAIL, await bcrypt.hash(PASS, 4)]
        );
        userId = r.insertId;
        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(async () => {
        await pool.execute("DELETE FROM users WHERE id = ?", [userId]);
        await new Promise((resolve) => server.close(resolve));
        await pool.end();
    });

    it("refuses a copied token after logout and leaves other sessions signed in", async () => {
        const [here, otherDevice] = await Promise.all([login(), login()]);
        assert.equal(await me(here), 200);
        assert.equal(await logout(here), 200);
        assert.equal(await me(here), 401);
        assert.equal(await me(otherDevice), 200);
        assert.equal(await me(await login()), 200);
    });

    it("ignores tokens this server did not sign", async () => {
        const forged = jwt.sign({ sub: userId, role: "patient" }, "wrong-secret", { expiresIn: "1d" });
        const [[before]] = await pool.query("SELECT COUNT(*) AS n FROM revoked_tokens");
        assert.equal(await logout(forged), 200);
        assert.equal(await logout(""), 200);
        const [[now]] = await pool.query("SELECT COUNT(*) AS n FROM revoked_tokens");
        assert.equal(now.n, before.n);
    });
});
