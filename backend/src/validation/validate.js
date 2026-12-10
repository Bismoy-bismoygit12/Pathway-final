import { z } from "zod";

/**
 * Express middleware: validates req.body (or req.query / req.params) with a Zod schema.
 * On failure responds 400 with a friendly first message plus per-field errors:
 *   { success: false, message: "Phone number must be 11 digits...", errors: { phone: "..." } }
 * On success the parsed (trimmed / normalised) values replace the original source.
 */
export function validate(schema, source = "body") {
    return (req, res, next) => {
        const input = req[source] ?? {};
        const result = schema.safeParse(input);
        if (!result.success) {
            const errors = {};
            for (const issue of result.error.issues) {
                const key = issue.path.length ? issue.path.join(".") : "_";
                if (!errors[key]) errors[key] = issue.message;
            }
            const first = result.error.issues[0];
            return res.status(400).json({
                success: false,
                message: first?.message || "Invalid request.",
                errors
            });
        }
        if (source === "body") {
            req.body = result.data;
        } else {
            // req.query is a getter in Express 5, so copy values instead of reassigning.
            Object.assign(req[source], result.data);
        }
        return next();
    };
}

export { z };
