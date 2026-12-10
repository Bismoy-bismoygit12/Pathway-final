import { z } from "zod";

// Turns "" / null into undefined so optional fields can be left blank.
const blankToUndefined = (v) => (v === "" || v === null ? undefined : v);
const trimIfString = (v) => (typeof v === "string" ? v.trim() : v);

/**
 * Bangladeshi mobile number: exactly 11 digits, starting 01[3-9].
 * Accepts spaces/dashes and a leading +88 / 88, and stores the plain 11 digits.
 */
export const BD_PHONE_RX = /^01[3-9]\d{8}$/;
export function normalizeBdPhone(value) {
    let v = String(value ?? "").replace(/[\s()-]/g, "");
    if (v.startsWith("+88")) v = v.slice(3);
    else if (v.startsWith("88") && v.length === 13) v = v.slice(2);
    return v;
}

export const bdPhone = z
    .preprocess((v) => (v === undefined || v === null ? v : normalizeBdPhone(v)), z.string())
    .refine((v) => /^\d+$/.test(v), { message: "Phone number can only contain digits." })
    .refine((v) => v.length <= 11, { message: "Phone number cannot be more than 11 digits." })
    .refine((v) => BD_PHONE_RX.test(v), {
        message: "Enter a valid 11 digit Bangladeshi mobile number (e.g. 01712345678)."
    });

// Optional phone: blank / null clears it (stored as null by the controllers).
export const optionalBdPhone = z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    bdPhone.nullable().optional()
);

export const email = z.preprocess(
    (v) => (typeof v === "string" ? v.trim().toLowerCase() : v),
    z
        .string({ error: "Email is required." })
        .min(1, "Email is required.")
        .max(254, "Email is too long.")
        .email("Enter a valid email address.")
);

export const password = z
    .string({ error: "Password is required." })
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password cannot be more than 128 characters.");

// Login password: don't enforce the strength rules (old accounts), just presence.
export const loginPassword = z
    .string({ error: "Password is required." })
    .min(1, "Password is required.")
    .max(128, "Password cannot be more than 128 characters.");

export const fullName = z.preprocess(
    trimIfString,
    z
        .string({ error: "Full name is required." })
        .min(2, "Full name must be at least 2 characters.")
        .max(100, "Full name cannot be more than 100 characters.")
);

export const reqText = (label, max = 255, min = 1) =>
    z.preprocess(
        trimIfString,
        z
            .string({ error: `${label} is required.` })
            .min(min, min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
            .max(max, `${label} cannot be more than ${max} characters.`)
    );

export const optText = (label, max = 255) =>
    z.preprocess(
        (v) => (typeof v === "string" ? v.trim() : v),
        z.string().max(max, `${label} cannot be more than ${max} characters.`).nullable().optional()
    );

export const optNumber = (label, { min = 0, max = Number.MAX_SAFE_INTEGER, int = false } = {}) =>
    z.preprocess(
        (v) => {
            v = blankToUndefined(v);
            return typeof v === "string" ? Number(v) : v;
        },
        (int ? z.number({ error: `${label} must be a number.` }).int(`${label} must be a whole number.`) : z.number({ error: `${label} must be a number.` }))
            .min(min, `${label} cannot be less than ${min}.`)
            .max(max, `${label} cannot be more than ${max}.`)
            .optional()
    );

export const positiveId = (label = "ID") =>
    z.preprocess(
        (v) => (typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v) : v),
        z.number({ error: `${label} is required.` }).int().positive(`${label} is invalid.`)
    );

export const oneOf = (values, label) =>
    z.enum(values, { error: `${label} must be one of: ${values.join(", ")}.` });
