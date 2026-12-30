import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";
import { loadSetting } from "./secureSettingsStore.js";

const UPLOADS_ROOT = path.resolve(process.cwd(), "uploads");
const PRIVATE_UPLOADS_ROOT = path.resolve(process.cwd(), "private_uploads");

export const STORAGE_SETTING_KEY = "storage_cloudinary";
export const STORAGE_SECRET_PATHS = ["apiSecret"];

let cachedCreds = { at: 0, value: null };

export function invalidateStorageCache() {
    cachedCreds = { at: 0, value: null };
}

/**
 * Cloudinary credentials: Admin panel (Settings stored in DB) first, then env vars.
 * Cached for 60s so uploads don't hit the DB every time.
 */
export async function getCloudinaryCredentials() {
    if (cachedCreds.value && Date.now() - cachedCreds.at < 60000) return cachedCreds.value;
    const { value: db } = await loadSetting(STORAGE_SETTING_KEY, STORAGE_SECRET_PATHS);
    const creds =
        db?.enabled !== false && db?.cloudName && db?.apiKey && db?.apiSecret
            ? { cloudName: db.cloudName, apiKey: db.apiKey, apiSecret: db.apiSecret, source: "admin_panel" }
            : process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
            ? {
                  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
                  apiKey: process.env.CLOUDINARY_API_KEY,
                  apiSecret: process.env.CLOUDINARY_API_SECRET,
                  source: "env"
              }
            : null;
    cachedCreds = { at: Date.now(), value: creds };
    return creds;
}

async function isCloudinaryConfigured() {
    return Boolean(await getCloudinaryCredentials());
}

async function configureCloudinary(override) {
    const creds = override || (await getCloudinaryCredentials());
    cloudinary.config({
        cloud_name: creds?.cloudName,
        api_key: creds?.apiKey,
        api_secret: creds?.apiSecret,
        secure: true
    });
}

/** Used by the admin "Test connection" button. */
export async function testCloudinaryCredentials(creds) {
    await configureCloudinary(creds);
    const result = await cloudinary.api.ping();
    await configureCloudinary();
    return result?.status === "ok";
}

function sanitizeExt(originalName, mimeType) {
    const ext = path.extname(originalName || "").toLowerCase();
    if ([".jpg", ".jpeg", ".png", ".webp", ".pdf"].includes(ext)) return ext;
    if (mimeType === "application/pdf") return ".pdf";
    if (mimeType === "image/png") return ".png";
    if (mimeType === "image/webp") return ".webp";
    return ".jpg";
}

async function uploadBufferToCloudinary(buffer, options) {
    await configureCloudinary();
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
            if (error) return reject(error);
            resolve(result);
        });
        stream.end(buffer);
    });
}

/**
 * Stores public CMS media assets in Cloudinary (or local public uploads folder in dev).
 */
export async function storePublicMedia(file) {
    const ext = sanitizeExt(file.originalname, file.mimetype);
    const uniqueName = `${Date.now()}_${crypto.randomBytes(6).toString("hex")}${ext}`;

    if (await isCloudinaryConfigured()) {
        const result = await uploadBufferToCloudinary(file.buffer, {
            folder: "pathway_cms",
            resource_type: "image",
            use_filename: false,
            unique_filename: true
        });
        return {
            url: result.secure_url,
            publicId: result.public_id,
            storageProvider: "cloudinary",
            dimensions: result.width && result.height ? `${result.width}x${result.height}` : "1200x800"
        };
    }

    const publicDir = path.join(UPLOADS_ROOT, "media");
    await fs.mkdir(publicDir, { recursive: true });
    const fullPath = path.join(publicDir, uniqueName);
    await fs.writeFile(fullPath, file.buffer);

    return {
        url: `/uploads/media/${uniqueName}`,
        publicId: `local_media_${uniqueName}`,
        storageProvider: "local_asset",
        dimensions: "auto"
    };
}

export async function deletePublicMediaAsset(publicId, storageProvider) {
    if (!publicId) return;
    if (storageProvider === "cloudinary" && (await isCloudinaryConfigured())) {
        await configureCloudinary();
        await cloudinary.uploader.destroy(publicId).catch(() => {});
        return;
    }
    if (storageProvider === "local_asset" && publicId.startsWith("local_media_")) {
        const fileName = path.basename(publicId.replace("local_media_", ""));
        const target = path.join(UPLOADS_ROOT, "media", fileName);
        await fs.unlink(target).catch(() => {});
    }
}

/**
 * Stores private documents (medical reports & doctor verification credentials)
 * outside the public static web root. Never exposed via unauthenticated URLs.
 */
export async function storePrivateDocument(file, subfolder = "documents") {
    const safeFolder = subfolder.replace(/[^a-zA-Z0-9_-]/g, "");
    const ext = sanitizeExt(file.originalname, file.mimetype);
    const uniqueName = `${Date.now()}_${crypto.randomBytes(8).toString("hex")}${ext}`;

    // Store on protected private disk locally, or Cloudinary authenticated storage in production/serverless
    if (await isCloudinaryConfigured()) {
        const isPdf = file.mimetype === "application/pdf";
        const result = await uploadBufferToCloudinary(file.buffer, {
            folder: `pathway_private/${safeFolder}`,
            resource_type: isPdf ? "raw" : "image",
            type: "authenticated"
        });
        return {
            storagePath: result.public_id,
            fileUrl: "",
            publicId: result.public_id,
            storageProvider: "cloudinary"
        };
    }

    const dir = path.join(PRIVATE_UPLOADS_ROOT, safeFolder);
    await fs.mkdir(dir, { recursive: true });
    const relativePath = path.join(safeFolder, uniqueName).replace(/\\/g, "/");
    await fs.writeFile(path.join(PRIVATE_UPLOADS_ROOT, relativePath), file.buffer);

    return {
        storagePath: relativePath,
        fileUrl: "",
        publicId: `priv_${relativePath}`,
        storageProvider: "local"
    };
}

export async function readPrivateDocumentStreamInfo(storagePath, storageProvider) {
    if (storageProvider === "cloudinary" && (await isCloudinaryConfigured())) {
        await configureCloudinary();
        const isPdf = storagePath.toLowerCase().endsWith(".pdf");
        const signedUrl = cloudinary.url(storagePath, {
            resource_type: isPdf ? "raw" : "image",
            type: "authenticated",
            sign_url: true,
            expires_at: Math.floor(Date.now() / 1000) + 120
        });
        return { type: "redirect", url: signedUrl };
    }

    const resolved = path.resolve(PRIVATE_UPLOADS_ROOT, storagePath || "");
    if (!resolved.startsWith(PRIVATE_UPLOADS_ROOT)) {
        throw new Error("Invalid document path");
    }
    await fs.access(resolved);
    return { type: "file", filePath: resolved };
}

/** Removes a private document for good (used when a patient deletes their account). Never throws. */
export async function deletePrivateDocument(storagePath, storageProvider) {
    if (!storagePath) return;
    try {
        if (storageProvider === "cloudinary") {
            if (!(await isCloudinaryConfigured())) return;
            await configureCloudinary();
            const isPdf = storagePath.toLowerCase().endsWith(".pdf");
            await cloudinary.uploader.destroy(storagePath, {
                resource_type: isPdf ? "raw" : "image",
                type: "authenticated",
                invalidate: true
            });
            return;
        }
        const resolved = path.resolve(PRIVATE_UPLOADS_ROOT, storagePath);
        if (!resolved.startsWith(PRIVATE_UPLOADS_ROOT + path.sep)) return;
        await fs.unlink(resolved);
    } catch (error) {
        console.error("Delete Private Document Error:", error.message);
    }
}
