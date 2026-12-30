import { z } from "zod";
import { TRACK_KEYS } from "../data/trainingContent.js";

const obj = (shape) => z.looseObject(shape);
const language = z.enum(["en", "bn"]).optional();

export const trainingConsentSchema = obj({
    agree: z.literal(true, { error: "Please read and agree before you start." })
});

export const trainingDiscoverySchema = obj({
    answers: z.record(z.string().max(10), z.string().max(10), { error: "Please answer the questions." }),
    tryout: z.string().trim().max(1500, "Please keep it under 1500 characters.").optional(),
    language
});

export const trainingPlanSchema = obj({
    trackKey: z.enum(TRACK_KEYS, { error: "Please choose a path." }),
    experience: z.enum(["new", "some"], { error: "Please tell us where you are starting from." }),
    minutesPerDay: z.union([z.literal(10), z.literal(20), z.literal(30)], { error: "Please choose 10, 20 or 30 minutes." })
});

export const trainingAskSchema = obj({
    message: z.string({ error: "Message is required." }).trim().min(1, "Message cannot be empty.").max(1500, "Message cannot be more than 1500 characters."),
    history: z
        .array(obj({ role: z.string().max(20), text: z.string().max(2000) }))
        .max(16)
        .optional(),
    language
});

export const trainingTaskSchema = obj({
    answer: z.string({ error: "Please write your work first." }).trim().min(10, "Please write a little more before you hand it in.").max(6000, "Please keep your work under 6000 characters."),
    language
});

export const trainingQuizSchema = obj({
    answers: z.array(z.number().int().min(0).max(10), { error: "Please answer the questions." }).min(1).max(10),
    language
});

export const trainingCertificateSchema = obj({
    explanation: z.string({ error: "Please explain your final work." }).trim().min(80, "Please explain your final work in a few sentences (at least 80 characters).").max(4000, "Please keep it under 4000 characters."),
    language
});

export const trainingAccessSchema = obj({
    allow: z.boolean({ error: "Choose allow or stop." })
});
