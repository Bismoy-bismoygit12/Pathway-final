import pool from "../config/db.js";
import { logAdminActivity } from "../services/adminLogService.js";

// Simple in-memory cache for published CMS data, invalidated immediately on publish/rollback
let publicCmsCache = null;
let publicCmsCacheExpiresAt = 0;
const CACHE_TTL_MS = 30 * 1000;

export function invalidateCmsCache() {
    publicCmsCache = null;
    publicCmsCacheExpiresAt = 0;
}

function parseJsonCol(val) {
    if (val === null || val === undefined) return {};
    if (typeof val === "string") {
        try {
            return JSON.parse(val);
        } catch {
            return {};
        }
    }
    return val;
}

function sanitizePublishedSection(sectionKey, data, isPreview) {
    if (sectionKey === "articles" && Array.isArray(data)) {
        return isPreview ? data : data.filter((a) => a.status === "published");
    }
    if (sectionKey === "faqs" && Array.isArray(data)) {
        const list = isPreview ? data : data.filter((f) => f.enabled !== false);
        return [...list].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    }
    if (sectionKey === "services" && data && Array.isArray(data.services)) {
        const list = isPreview ? data.services : data.services.filter((s) => s.enabled !== false);
        return {
            ...data,
            services: [...list].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
        };
    }
    if (sectionKey === "navigation" && data && Array.isArray(data.items)) {
        const list = isPreview ? data.items : data.items.filter((i) => i.enabled !== false);
        return {
            ...data,
            items: [...list].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
        };
    }
    return data;
}

// GET /api/cms/public - Retrieve all enabled & published CMS sections (or admin preview)
export const getPublicCms = async (req, res) => {
    try {
        const wantsPreview = req.query.preview === "1" && req.user?.role === "admin";

        if (!wantsPreview && publicCmsCache && Date.now() < publicCmsCacheExpiresAt) {
            return res.json({
                success: true,
                preview: false,
                sections: publicCmsCache.sections,
                meta: publicCmsCache.meta
            });
        }

        const [rows] = await pool.query(`
            SELECT section_key, draft_json, published_json, is_enabled, display_order, last_published_at
            FROM cms_sections
            ORDER BY display_order ASC, section_key ASC
        `);

        const sections = {};
        const meta = [];

        for (const row of rows) {
            if (!wantsPreview && !row.is_enabled) continue;
            const rawData = wantsPreview
                ? parseJsonCol(row.draft_json)
                : parseJsonCol(row.published_json);
            sections[row.section_key] = sanitizePublishedSection(
                row.section_key,
                rawData,
                wantsPreview
            );
            meta.push({
                sectionKey: row.section_key,
                isEnabled: Boolean(row.is_enabled),
                displayOrder: Number(row.display_order || 10),
                lastPublishedAt: row.last_published_at
            });
        }

        if (!wantsPreview) {
            publicCmsCache = { sections, meta };
            publicCmsCacheExpiresAt = Date.now() + CACHE_TTL_MS;
        }

        return res.json({
            success: true,
            preview: wantsPreview,
            sections,
            meta
        });
    } catch (error) {
        console.error("Get Public CMS Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load website content."
        });
    }
};

// GET /api/cms/public/:sectionKey
export const getPublicCmsSection = async (req, res) => {
    try {
        const { sectionKey } = req.params;
        const wantsPreview = req.query.preview === "1" && req.user?.role === "admin";

        const [rows] = await pool.execute(
            `SELECT section_key, draft_json, published_json, is_enabled, last_published_at
             FROM cms_sections
             WHERE section_key = ?
             LIMIT 1`,
            [sectionKey]
        );

        if (rows.length === 0 || (!wantsPreview && !rows[0].is_enabled)) {
            return res.status(404).json({ success: false, message: "CMS section not found." });
        }

        const rawData = wantsPreview
            ? parseJsonCol(rows[0].draft_json)
            : parseJsonCol(rows[0].published_json);

        return res.json({
            success: true,
            preview: wantsPreview,
            sectionKey,
            data: sanitizePublishedSection(sectionKey, rawData, wantsPreview),
            lastPublishedAt: rows[0].last_published_at
        });
    } catch (error) {
        console.error("Get Public CMS Section Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load CMS section." });
    }
};

// GET /api/admin/cms/sections
export const getAllCmsSectionsAdmin = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT section_key, draft_json, published_json, has_unpublished_changes,
                   is_enabled, display_order, last_saved_draft_at, last_published_at, last_published_by
            FROM cms_sections
            ORDER BY display_order ASC, section_key ASC
        `);

        return res.json({
            success: true,
            sections: rows.map((r) => ({
                sectionKey: r.section_key,
                draft: parseJsonCol(r.draft_json),
                published: parseJsonCol(r.published_json),
                hasUnpublishedChanges: Boolean(r.has_unpublished_changes),
                isEnabled: Boolean(r.is_enabled),
                displayOrder: Number(r.display_order || 10),
                lastSavedDraftAt: r.last_saved_draft_at,
                lastPublishedAt: r.last_published_at,
                lastPublishedBy: r.last_published_by
            }))
        });
    } catch (error) {
        console.error("Admin Get CMS Sections Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load CMS sections." });
    }
};

// GET /api/admin/cms/sections/:sectionKey
export const getCmsSectionAdmin = async (req, res) => {
    try {
        const { sectionKey } = req.params;
        const [rows] = await pool.execute(
            `SELECT section_key, draft_json, published_json, has_unpublished_changes,
                    is_enabled, display_order, last_saved_draft_at, last_published_at, last_published_by
             FROM cms_sections WHERE section_key = ? LIMIT 1`,
            [sectionKey]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "CMS section not found." });
        }

        const [revisions] = await pool.execute(
            `SELECT id, version_number, summary, snapshot_json, published_by, published_at
             FROM cms_revisions
             WHERE section_key = ?
             ORDER BY version_number DESC
             LIMIT 25`,
            [sectionKey]
        );

        const row = rows[0];
        return res.json({
            success: true,
            section: {
                sectionKey: row.section_key,
                draft: parseJsonCol(row.draft_json),
                published: parseJsonCol(row.published_json),
                hasUnpublishedChanges: Boolean(row.has_unpublished_changes),
                isEnabled: Boolean(row.is_enabled),
                displayOrder: Number(row.display_order || 10),
                lastSavedDraftAt: row.last_saved_draft_at,
                lastPublishedAt: row.last_published_at,
                lastPublishedBy: row.last_published_by
            },
            revisions: revisions.map((rev) => ({
                ...rev,
                snapshot: parseJsonCol(rev.snapshot_json)
            }))
        });
    } catch (error) {
        console.error("Admin Get CMS Section Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load CMS section." });
    }
};

// PUT /api/admin/cms/sections/:sectionKey/draft
export const saveCmsDraft = async (req, res) => {
    try {
        const { sectionKey } = req.params;
        const { content, isEnabled, displayOrder } = req.body;

        if (content === undefined || content === null || typeof content !== "object") {
            return res.status(400).json({ success: false, message: "Valid content payload is required." });
        }

        const [existing] = await pool.execute(
            `SELECT section_key FROM cms_sections WHERE section_key = ? LIMIT 1`,
            [sectionKey]
        );
        if (existing.length === 0) {
            return res.status(404).json({ success: false, message: "Unknown CMS section." });
        }

        const serialized = JSON.stringify(content);
        const updates = ["draft_json = ?", "has_unpublished_changes = 1", "last_saved_draft_at = NOW()"];
        const params = [serialized];

        if (typeof isEnabled === "boolean") {
            updates.push("is_enabled = ?");
            params.push(isEnabled ? 1 : 0);
        }
        if (displayOrder !== undefined && Number.isFinite(Number(displayOrder))) {
            updates.push("display_order = ?");
            params.push(Math.max(1, Math.floor(Number(displayOrder))));
        }

        params.push(sectionKey);
        await pool.execute(
            `UPDATE cms_sections SET ${updates.join(", ")} WHERE section_key = ?`,
            params
        );

        await logAdminActivity({
            category: "website_content",
            action: `Saved ${sectionKey} draft`,
            target: `CMS Section: ${sectionKey}`,
            details: "Updated unpublished CMS draft.",
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({
            success: true,
            message: "Draft saved successfully (not yet published)."
        });
    } catch (error) {
        console.error("Save CMS Draft Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save draft." });
    }
};

// POST /api/admin/cms/sections/:sectionKey/publish
export const publishCmsSection = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { sectionKey } = req.params;
        const { content, summary = "Published updates", isEnabled, displayOrder } = req.body || {};

        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT draft_json, is_enabled, display_order FROM cms_sections WHERE section_key = ? LIMIT 1 FOR UPDATE`,
            [sectionKey]
        );
        if (rows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "CMS section not found." });
        }

        const payloadObj =
            content !== undefined && content !== null && typeof content === "object"
                ? content
                : parseJsonCol(rows[0].draft_json);
        const serialized = JSON.stringify(payloadObj);

        const nextEnabled =
            typeof isEnabled === "boolean" ? (isEnabled ? 1 : 0) : rows[0].is_enabled;
        const nextOrder =
            displayOrder !== undefined && Number.isFinite(Number(displayOrder))
                ? Math.max(1, Math.floor(Number(displayOrder)))
                : rows[0].display_order;

        await connection.execute(
            `UPDATE cms_sections
             SET draft_json = ?, published_json = ?, has_unpublished_changes = 0,
                 is_enabled = ?, display_order = ?,
                 last_saved_draft_at = COALESCE(last_saved_draft_at, NOW()),
                 last_published_at = NOW(), last_published_by = ?
             WHERE section_key = ?`,
            [serialized, serialized, nextEnabled, nextOrder, req.user.full_name, sectionKey]
        );

        const [[verRow]] = await connection.execute(
            `SELECT COALESCE(MAX(version_number), 0) + 1 AS nextVer FROM cms_revisions WHERE section_key = ?`,
            [sectionKey]
        );

        await connection.execute(
            `INSERT INTO cms_revisions (section_key, version_number, summary, snapshot_json, published_by)
             VALUES (?, ?, ?, ?, ?)`,
            [sectionKey, verRow.nextVer, String(summary).slice(0, 250), serialized, req.user.full_name]
        );

        await connection.commit();
        invalidateCmsCache();

        await logAdminActivity({
            category: "website_content",
            action: `Published ${sectionKey}`,
            target: `CMS Section: ${sectionKey}`,
            details: `Published version v${verRow.nextVer}: ${summary}`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({
            success: true,
            versionNumber: verRow.nextVer,
            message: `Section "${sectionKey}" published live (v${verRow.nextVer}).`
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Publish CMS Section Error:", error);
        return res.status(500).json({ success: false, message: "Failed to publish CMS section." });
    } finally {
        connection.release();
    }
};

// POST /api/admin/cms/sections/:sectionKey/rollback/:revisionId
export const rollbackCmsSection = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { sectionKey, revisionId } = req.params;
        await connection.beginTransaction();

        const [revRows] = await connection.execute(
            `SELECT version_number, snapshot_json FROM cms_revisions WHERE id = ? AND section_key = ? LIMIT 1`,
            [Number(revisionId), sectionKey]
        );
        if (revRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "Revision not found." });
        }

        const snapshotObj = parseJsonCol(revRows[0].snapshot_json);
        const serialized = JSON.stringify(snapshotObj);

        await connection.execute(
            `UPDATE cms_sections
             SET draft_json = ?, published_json = ?, has_unpublished_changes = 0,
                 last_published_at = NOW(), last_published_by = ?
             WHERE section_key = ?`,
            [serialized, serialized, req.user.full_name, sectionKey]
        );

        const [[verRow]] = await connection.execute(
            `SELECT COALESCE(MAX(version_number), 0) + 1 AS nextVer FROM cms_revisions WHERE section_key = ?`,
            [sectionKey]
        );

        await connection.execute(
            `INSERT INTO cms_revisions (section_key, version_number, summary, snapshot_json, published_by)
             VALUES (?, ?, ?, ?, ?)`,
            [
                sectionKey,
                verRow.nextVer,
                `Rolled back to v${revRows[0].version_number}`,
                serialized,
                req.user.full_name
            ]
        );

        await connection.commit();
        invalidateCmsCache();

        await logAdminActivity({
            category: "website_content",
            action: `Rolled back ${sectionKey} to v${revRows[0].version_number}`,
            target: `CMS Section: ${sectionKey}`,
            details: `Created revision v${verRow.nextVer} from v${revRows[0].version_number}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({
            success: true,
            message: `Restored "${sectionKey}" to revision v${revRows[0].version_number}.`,
            content: snapshotObj
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Rollback CMS Error:", error);
        return res.status(500).json({ success: false, message: "Failed to roll back revision." });
    } finally {
        connection.release();
    }
};
