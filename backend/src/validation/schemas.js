import { z } from "zod";
import {
    bdPhone,
    email,
    fullName,
    loginPassword,
    oneOf,
    optionalBdPhone,
    optNumber,
    optText,
    password,
    reqText
} from "./common.js";

// looseObject keeps any extra keys (e.g. multer fields) so controllers behave as before.
const obj = (shape) => z.looseObject(shape);

const passwordsMatch = (data, ctx, pwKey = "password", confirmKey = "password_confirm") => {
    if (data[confirmKey] !== undefined && data[confirmKey] !== data[pwKey]) {
        ctx.addIssue({ code: "custom", path: [confirmKey], message: "Passwords do not match." });
    }
};

const idLike = (label) =>
    z.union([z.number().int().positive(), z.string().trim().min(1).max(40)], {
        error: `${label} is required.`
    });

const stringOrList = (label, max = 500) =>
    z.union([z.string().max(max, `${label} is too long.`), z.array(z.union([z.string().max(100), z.number()])).max(30)]).nullable().optional();

const APPOINTMENT_STATUSES = ["requested", "pending", "confirmed", "cancelled", "completed", "rejected"];
const CONSULTATION_TYPES = ["online", "in_person", "both"];

// ---------- Auth ----------
export const registerPatientSchema = obj({
    full_name: fullName,
    email,
    phone: optionalBdPhone,
    password,
    password_confirm: z.string().optional(),
    city: optText("City", 100)
}).superRefine((d, ctx) => passwordsMatch(d, ctx));

const doctorProfileFields = {
    sub_specialization: optText("Sub specialization", 150),
    designation: optText("Designation", 150),
    bio: optText("Bio", 3000),
    languages: stringOrList("Languages"),
    experience_years: optNumber("Experience years", { min: 0, max: 70 }),
    consultation_fee: optNumber("Consultation fee", { min: 0, max: 100000 }),
    consultation_type: z.preprocess(
        (v) => (v === "" || v === null ? undefined : v),
        oneOf(CONSULTATION_TYPES, "Consultation type").optional()
    ),
    specialties: z.union([z.string().max(2000), z.array(z.union([z.string().max(100), z.number()])).max(30)]).nullable().optional(),
    address: optText("Address", 255),
    city: optText("City", 100)
};

export const registerDoctorSchema = obj({
    full_name: fullName,
    email,
    phone: optionalBdPhone,
    password,
    password_confirm: z.string().optional(),
    date_of_birth: z
        .preprocess((v) => (v === "" || v === null ? undefined : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be YYYY-MM-DD.").optional()),
    gender: optText("Gender", 20),
    license_number: reqText("BMDC / license number", 50),
    qualifications: reqText("Medical degree", 255),
    hospital: reqText("Hospital affiliation", 255),
    ...doctorProfileFields
}).superRefine((d, ctx) => passwordsMatch(d, ctx));

export const loginSchema = obj({ email, password: loginPassword });

export const emailOnlySchema = obj({ email });

const otpCode = z.preprocess(
    (v) => (typeof v === "number" ? String(v) : v),
    z.string({ error: "Verification code is required." }).trim().regex(/^\d{6}$/, "Enter the 6-digit code from your email.")
);

export const verifyEmailCodeSchema = obj({ email, code: otpCode });

export const verifyAdminCodeSchema = obj({ email, password: loginPassword, code: otpCode });

export const resetPasswordSchema = obj({
    token: reqText("Reset token", 500),
    password,
    password_confirm: z.string().optional()
}).superRefine((d, ctx) => passwordsMatch(d, ctx));

// ---------- User ----------
export const updateProfileSchema = obj({
    full_name: fullName.optional(),
    phone: optionalBdPhone,
    city: optText("City", 100),
    profile_image: optText("Profile image", 1000)
});

export const changePasswordSchema = obj({
    currentPassword: loginPassword.refine(Boolean, "Current password is required."),
    newPassword: z
        .string({ error: "New password is required." })
        .min(8, "New password must be at least 8 characters long.")
        .max(128, "New password cannot be more than 128 characters.")
});

export const trustedContactSchema = obj({
    name: reqText("Name", 100, 2),
    relationship: optText("Relationship", 60),
    phone: bdPhone,
    notifyOnRisk: z.boolean({ error: "notifyOnRisk must be true or false." }).optional()
});

export const trustedContactAlertSchema = obj({
    notifyOnRisk: z.boolean({ error: "notifyOnRisk must be true or false." })
});

export const deleteAccountSchema = obj({
    password: loginPassword
});

// ---------- Screening questionnaires and doctor reviews ----------
export const saveAssessmentSchema = obj({
    instrument: oneOf(["phq9", "gad7", "audit"], "Questionnaire"),
    score: z.number({ error: "Score must be a number." }).int("Score must be a whole number.").min(0).max(40),
    takenOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must look like 2026-01-31.").optional()
});

export const appointmentReviewSchema = obj({
    rating: z
        .number({ error: "Please choose 1 to 5 stars." })
        .int("Please choose 1 to 5 stars.")
        .min(1, "Please choose 1 to 5 stars.")
        .max(5, "Please choose 1 to 5 stars."),
    comment: optText("Review", 1000)
});

export const adminReviewStatusSchema = obj({ status: oneOf(["published", "hidden"], "Status") });

// ---------- Appointments ----------
export const createAppointmentSchema = obj({
    doctorId: idLike("Doctor"),
    date: z.string({ error: "Date is required." }).trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format."),
    time: z
        .string({ error: "Time is required." })
        .trim()
        .regex(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i, "Time must look like 10:00 AM."),
    mode: optText("Mode", 20),
    concerns: optText("Concerns", 2000),
    consentToShareData: z.union([z.boolean(), z.number(), z.string().max(5)]).optional(),
    paymentMethod: optText("Payment method", 30)
});

export const appointmentStatusSchema = obj({
    status: oneOf(APPOINTMENT_STATUSES, "Status"),
    reason: optText("Reason", 1000)
});

export const doctorAppointmentStatusSchema = obj({
    status: oneOf(["confirmed", "completed", "cancelled", "rejected"], "Status"),
    doctor_note: optText("Doctor note", 2000)
});

// ---------- Chat / goals / progress ----------
export const chatMessageSchema = obj({
    message: z
        .string({ error: "Message is required." })
        .trim()
        .min(1, "Message cannot be empty.")
        .max(2000, "Message cannot be more than 2000 characters."),
    history: z.array(z.any()).max(50).optional(),
    language: optText("Language", 10)
});

export const completeGoalSchema = obj({ goalId: idLike("Goal") });

export const checkinSchema = obj({
    mood: oneOf(["peaceful", "good", "neutral", "struggling", "heavy"], "Mood").optional(),
    cravingLevel: optNumber("Craving level", { min: 0, max: 10 }),
    triggers: z.array(z.string().max(60, "Each trigger must be 60 characters or less.")).max(10, "Pick at most 10 triggers.").optional(),
    notes: optText("Notes", 1000)
});

// ---------- Payments ----------
export const recordPaymentSchema = obj({
    paymentMethod: optText("Payment method", 30),
    method: optText("Payment method", 30),
    transactionId: z
        .preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().regex(/^[A-Za-z0-9]{6,30}$/, "Transaction ID must be 6-30 letters or numbers.").optional()),
    transactionReference: optText("Transaction reference", 30),
    payerNumber: z.preprocess((v) => (v === "" || v === null ? undefined : v), bdPhone.optional()),
    purpose: z.preprocess((v) => (v === "" || v === null ? undefined : v), oneOf(["consultation", "subscription"], "Purpose").optional()),
    planId: optText("Plan", 50),
    appointmentId: z.union([z.string().max(40), z.number()]).nullable().optional()
}).superRefine((d, ctx) => {
    if (!d.paymentMethod && !d.method) {
        ctx.addIssue({ code: "custom", path: ["paymentMethod"], message: "Choose a payment method." });
    }
});

export const bkashCheckoutSchema = obj({
    purpose: z.preprocess((v) => (v === "" || v === null ? undefined : v), oneOf(["consultation", "subscription"], "Purpose").optional()),
    planId: optText("Plan", 50),
    appointmentId: z.union([z.string().max(40), z.number()]).nullable().optional()
});

// ---------- Reports ----------
export const createReportSchema = obj({
    title: optText("Title", 150),
    reportType: optText("Report type", 80),
    notes: optText("Notes", 2000)
});

export const shareReportSchema = obj({ doctorId: idLike("Doctor") });

// ---------- Doctor portal ----------
export const updateDoctorProfileSchema = obj({
    full_name: fullName.optional(),
    phone: optionalBdPhone,
    hospital: optText("Hospital", 255),
    ...doctorProfileFields
});

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const timeHHMM = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Times must be in HH:MM format.");
export const availabilitySchema = obj({
    slots: z
        .array(
            z.looseObject({
                day_of_week: z
                    .string({ error: "Day is required." })
                    .refine((v) => DAYS.includes(v.toLowerCase()), { message: "Day must be a valid weekday name." }),
                start_time: timeHHMM,
                end_time: timeHHMM,
                slot_duration_minutes: optNumber("Slot duration", { min: 10, max: 120 }),
                consultation_mode: z.preprocess(
                    (v) => (v === "" || v === null ? undefined : v),
                    oneOf(CONSULTATION_TYPES, "Consultation mode").optional()
                )
            })
        , { error: "slots array is required." })
        .max(100, "Too many slots.")
});

// ---------- Admin ----------
export const adminUserStatusSchema = obj({
    account_status: oneOf(["active", "paused", "locked", "suspended", "inactive"], "Account status")
});

export const adminCreateDoctorSchema = obj({
    full_name: fullName,
    email,
    phone: optionalBdPhone,
    password,
    license_number: reqText("License number", 50),
    qualifications: optText("Qualifications", 255),
    hospital: optText("Hospital", 255),
    gender: optText("Gender", 20),
    approval_status: z.preprocess((v) => (v === "" || v === null ? undefined : v), oneOf(["approved", "pending", "rejected", "suspended"], "Approval status").optional()),
    ...doctorProfileFields
});

export const adminUpdateDoctorSchema = obj({
    full_name: fullName.optional(),
    email: email.optional(),
    phone: optionalBdPhone,
    license_number: optText("License number", 50),
    qualifications: optText("Qualifications", 255),
    hospital: optText("Hospital", 255),
    gender: optText("Gender", 20),
    ...doctorProfileFields
});

export const adminReviewDoctorSchema = obj({
    approval_status: oneOf(["approved", "rejected", "suspended", "pending"], "Approval status"),
    review_notes: optText("Review notes", 2000),
    correction_notes: optText("Correction notes", 2000)
});

export const adminAppointmentStatusSchema = obj({ status: oneOf(APPOINTMENT_STATUSES, "Status") });

export const createAdminSchema = obj({
    full_name: fullName,
    email,
    password,
    admin_subrole: z.preprocess((v) => (v === "" || v === null ? undefined : v), oneOf(["admin", "content_manager", "doctor_manager"], "Admin role").optional())
});

export const adminStatusSchema = obj({
    is_active: z.union([z.boolean(), z.literal(0), z.literal(1)], { error: "is_active must be true or false." })
});

export const cmsDraftSchema = obj({
    content: z.custom((v) => v !== null && typeof v === "object", { message: "Valid content payload is required." }),
    isEnabled: z.union([z.boolean(), z.number()]).optional(),
    displayOrder: optNumber("Display order", { min: 0, max: 1000 })
});

export const cmsPublishSchema = obj({
    content: z.custom((v) => v === undefined || (v !== null && typeof v === "object"), { message: "Valid content payload is required." }).optional(),
    summary: optText("Summary", 255),
    isEnabled: z.union([z.boolean(), z.number()]).optional(),
    displayOrder: optNumber("Display order", { min: 0, max: 1000 })
});

export const smsTestSchema = obj({
    to: bdPhone,
    message: optText("Message", 500)
});

export const emailTestSchema = obj({
    to: z.preprocess((v) => (v === "" || v === null ? undefined : v), email.optional())
});

export const reviewPaymentSchema = obj({
    action: oneOf(["approve", "reject", "refund"], "Action"),
    note: optText("Note", 400)
});

export const aiChatTestSchema = obj({ message: optText("Message", 500) });

// ---------- Public contact form ----------
export const contactMessageSchema = obj({
    name: optText("Name", 100),
    contactInfo: z.preprocess(
        (v) => (typeof v === "string" ? v.trim() : v),
        z
            .string({ error: "Email or mobile number is required." })
            .min(1, "Email or mobile number is required.")
            .max(254, "Email or mobile number is too long.")
    ).superRefine((v, ctx) => {
        const ok = v.includes("@") ? email.safeParse(v).success : bdPhone.safeParse(v).success;
        if (!ok) {
            ctx.addIssue({
                code: "custom",
                message: "Enter a valid email or an 11 digit mobile number (e.g. 01712345678)."
            });
        }
    }),
    message: reqText("Message", 2000, 10),
    // Honeypot: real visitors never fill this hidden field.
    website: z.string().max(500).optional()
});

export const contactMessageUpdateSchema = obj({
    is_read: z.boolean({ error: "is_read must be true or false." })
});
