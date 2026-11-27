import path from "path";
import multer from "multer";

const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const DOC_MIMES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const DOC_EXTS = new Set([".pdf", ".jpg", ".jpeg", ".png"]);

function createUploader({ allowedMimes, allowedExts, maxSizeMb = 10 }) {
    return multer({
        storage: multer.memoryStorage(),
        limits: {
            fileSize: maxSizeMb * 1024 * 1024,
            files: 6
        },
        fileFilter: (req, file, cb) => {
            const ext = path.extname(file.originalname || "").toLowerCase();
            if (!allowedMimes.has(file.mimetype) || !allowedExts.has(ext)) {
                return cb(new Error("Unsupported file type. Allowed: " + Array.from(allowedExts).join(", ")));
            }
            cb(null, true);
        }
    });
}

export const uploadImageMiddleware = createUploader({
    allowedMimes: IMAGE_MIMES,
    allowedExts: IMAGE_EXTS,
    maxSizeMb: 10
});

export const uploadDocumentMiddleware = createUploader({
    allowedMimes: DOC_MIMES,
    allowedExts: DOC_EXTS,
    maxSizeMb: 10
});
