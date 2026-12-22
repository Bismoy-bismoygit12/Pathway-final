import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");

const RUN = `devkey_${Date.now()}`;
const PASS = "TestPass!2026";
const userIds = [];
let server;
let baseUrl;

async function createPatient(label) {
    const email = `${RUN}_${label}@pathway.test`;
    const [r] = await pool.execute(
        `INSERT INTO users (full_name, email, email_verified, email_verified_at, password_hash, role, is_active, account_status)
         VALUES (?, ?, 1, NOW(), ?, 'patient', 1, 'active')`,
        [`Patient ${label}`, email, await bcrypt.hash(PASS, 4)]
    );
    userIds.push(r.insertId);
    return { id: r.insertId, email };
}

async function login(email) {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: PASS })
    });
    const token = (await res.json()).token;
    assert.ok(token, "login");
    return token;
}

const getKey = (token) =>
    fetch(`${baseUrl}/api/users/device-key`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

describe("Device key for private data kept in the browser", () => {
    before(async () => {
        await ensureBackendInitialized();
        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(async () => {
        try {
            if (userIds.length) await pool.query(`DELETE FROM users WHERE id IN (?)`, [userIds]);
        } finally {
            server?.close();
            await pool.end();
        }
    });

    it("needs a signed-in user", async () => {
        assert.equal((await getKey()).status, 401);
    });

    it("gives each user their own key, and the same key on every login", async () => {
        const a = await createPatient("a");
        const b = await createPatient("b");
        const tokenA = await login(a.email);

        // Two tabs asking at the same moment must not end up with different keys.
        const [one, two] = await Promise.all([getKey(tokenA), getKey(tokenA)]);
        assert.equal(one.status, 200);
        assert.equal(one.headers.get("cache-control"), "no-store");
        const keyA = (await one.json()).key;
        assert.equal((await two.json()).key, keyA);
        assert.equal(Buffer.from(keyA, "base64").length, 32);

        assert.equal((await (await getKey(await login(a.email))).json()).key, keyA);
        assert.notEqual((await (await getKey(await login(b.email))).json()).key, keyA);
    });
});
