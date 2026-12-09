import fs from "fs";
import path from "path";
import pool from "../config/db.js";
import { logAdminActivity } from "../services/adminLogService.js";
import { deletePublicMediaAsset, storePublicMedia } from "../services/storageService.js";

// GET /api/admin/media
export const listMediaAssets = async (req, res) => {
    try {
        const search = String(req.query.search || "").trim();
        const category = String(req.query.category || "all").trim();

        let query = `SELECT * FROM media_assets WHERE 1 = 1`;
        const params = [];

        if (category !== "all") {
            query += ` AND category = ?`;
            params.push(category);
        }
        if (search) {
            query += ` AND (file_name LIKE ? OR alt_text_en LIKE ? OR alt_text_bn LIKE ?)`;
            const like = `%${search}%`;
            params.push(like, like, like);
        }

        query += ` ORDER BY uploaded_at DESC, id DESC`;
        const [rows] = await pool.execute(query, params);

        return res.json({
            success: true,
            assets: rows.map((r) => ({
                ...r,
                tags: typeof r.tags_json === "string" ? JSON.parse(r.tags_json || "[]") : r.tags_json || [],
                // Files saved on the server disk disappear when Railway redeploys. Flag them so the
                // admin knows which images to upload again (they go to Cloudinary once it is set up).
                fileMissing:
                    r.storage_provider === "local_asset" &&
                    String(r.url || "").startsWith("/uploads/media/") &&
                    !fs.existsSync(path.resolve(process.cwd(), "uploads", "media", path.basename(r.url)))
            }))
        });
    } catch (error) {
        console.error("List Media Assets Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load media library." });
    }
};

// POST /api/admin/media/upload
export const uploadMediaAsset = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "Image file is required." });
        }

        const stored = await storePublicMedia(req.file);
        const category = String(req.body?.category || "general").trim().slice(0, 50);
        const altEn = String(req.body?.alt_text_en || req.file.originalname).trim().slice(0, 255);
        const altBn = String(req.body?.alt_text_bn || "").trim().slice(0, 255);
        let tags = [];
        if (req.body?.tags) {
            tags = String(req.body.tags)
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean);
        }

        const [result] = await pool.execute(
            `INSERT INTO media_assets
             (file_name, url, public_id, storage_provider, category, mime_type, dimensions, size_bytes, alt_text_en, alt_text_bn, tags_json, uploaded_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.file.originalname,
                stored.url,
                stored.publicId,
                stored.storageProvider,
                category,
                req.file.mimetype,
                stored.dimensions,
                req.file.size || 0,
                altEn,
                altBn,
                JSON.stringify(tags),
                req.user.full_name
            ]
        );

        await logAdminActivity({
            category: "website_content",
            action: "Uploaded Media Asset",
            target: req.file.originalname,
            details: `Stored in ${stored.storageProvider} under category "${category}".`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        const [rows] = await pool.execute(`SELECT * FROM media_assets WHERE id = ?`, [result.insertId]);
        return res.status(201).json({
            success: true,
            message: "Media asset uploaded successfully.",
            asset: rows[0]
        });
    } catch (error) {
        console.error("Upload Media Asset Error:", error);
        return res.status(500).json({ success: false, message: "Failed to upload media asset." });
    }
};

// PUT /api/admin/media/:id/replace
export const replaceMediaAsset = async (req, res) => {
    try {
        const assetId = Number(req.params.id);
        const [rows] = await pool.execute(`SELECT * FROM media_assets WHERE id = ? LIMIT 1`, [assetId]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Media asset not found." });
        }
        if (!req.file) {
            return res.status(400).json({ success: false, message: "Replacement image file is required." });
        }

        const old = rows[0];
        const stored = await storePublicMedia(req.file);
        await deletePublicMediaAsset(old.public_id, old.storage_provider);

        await pool.execute(
            `UPDATE media_assets
             SET file_name = ?, url = ?, public_id = ?, storage_provider = ?,
                 mime_type = ?, dimensions = ?, size_bytes = ?, uploaded_by = ?, uploaded_at = NOW()
             WHERE id = ?`,
            [
                req.file.originalname,
                stored.url,
                stored.publicId,
                stored.storageProvider,
                req.file.mimetype,
                stored.dimensions,
                req.file.size || 0,
                req.user.full_name,
                assetId
            ]
        );

        const [updated] = await pool.execute(`SELECT * FROM media_assets WHERE id = ?`, [assetId]);
        return res.json({
            success: true,
            message: "Media asset replaced successfully.",
            asset: updated[0]
        });
    } catch (error) {
        console.error("Replace Media Asset Error:", error);
        return res.status(500).json({ success: false, message: "Failed to replace media asset." });
    }
};

// DELETE /api/admin/media/:id
export const deleteMediaAsset = async (req, res) => {
    try {
        const assetId = Number(req.params.id);
        const [rows] = await pool.execute(`SELECT * FROM media_assets WHERE id = ? LIMIT 1`, [assetId]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Media asset not found." });
        }

        const asset = rows[0];

        // Check if referenced in active CMS sections before deleting
        const [cmsRows] = await pool.query(`SELECT section_key, draft_json, published_json FROM cms_sections`);
        const usedIn = [];
        for (const c of cmsRows) {
            const draftStr = typeof c.draft_json === "string" ? c.draft_json : JSON.stringify(c.draft_json);
            const pubStr = typeof c.published_json === "string" ? c.published_json : JSON.stringify(c.published_json);
            if (draftStr.includes(asset.url) || pubStr.includes(asset.url)) {
                usedIn.push(c.section_key);
            }
        }

        if (usedIn.length > 0 && req.query.force !== "1") {
            return res.status(409).json({
                success: false,
                message: `This image is currently referenced in CMS section(s): ${usedIn.join(", ")}. Remove it from those sections before deleting.`
            });
        }

        await deletePublicMediaAsset(asset.public_id, asset.storage_provider);
        await pool.execute(`DELETE FROM media_assets WHERE id = ?`, [assetId]);

        await logAdminActivity({
            category: "website_content",
            action: "Deleted Media Asset",
            target: asset.file_name,
            details: `Removed media asset #${assetId}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({ success: true, message: "Media asset deleted." });
    } catch (error) {
        console.error("Delete Media Asset Error:", error);
        return res.status(500).json({ success: false, message: "Failed to delete media asset." });
    }
};
