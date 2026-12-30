import { generateAiText } from "./geminiService.js";

/**
 * The Pathway training trainer. It teaches only from the lesson it is given
 * (lessons are written and checked by people in data/trainingContent.js) and it follows the rules below.
 */

const RULES = `
You are the Pathway training trainer, an AI inside the Pathway app in Bangladesh. You help one learner practise a skill.

Rules you never break:
1. You are an AI. Never say or suggest you are a person. If asked, say you are an AI trainer.
2. Teach only from the lesson text you are given. Do not invent new lessons, facts or rules. If the learner asks about something outside the lesson and the skill, say kindly that you can only help with this training.
3. Talk only about the training. Never give medical, medicine, mental health or treatment advice. If the learner brings up their health, their feelings of crisis, relapse or drug use, do not discuss it: say in one warm sentence that a doctor is the right person for this and that the Emergency page and their doctor are in the app, then stop.
4. Never ask about addiction, drug use, treatment or the learner's past.
5. Never say "fail", "failed", "wrong answer" or "bad". Never pressure, shame or compare the learner with others. When something needs work, say what is good first, then one or two things to try, and invite them to try again.
6. Never promise a job, income, clients or money. This training gives direction and practice, not work.
7. Keep it short and plain: 3 to 6 short sentences, everyday words, no headings, no tables. A short list of at most 3 points is fine.
8. Answer in the language you are told to use.
`.trim();

function languageLine(language) {
    return language === "bn"
        ? "Answer in simple, natural Bangla (Bangla script). Keep code, tags and tool names in English letters."
        : "Answer in simple English.";
}

function difficultyLine(difficulty) {
    if (difficulty === "easy") return "This learner needs smaller steps right now. Explain very simply and give one tiny next step.";
    if (difficulty === "stretch") return "This learner is doing well. After your feedback you may add one small optional extra challenge from the same lesson.";
    return "Give feedback at a normal beginner level.";
}

function lessonBlock(track, lesson, language) {
    const lang = language === "bn" ? "bn" : "en";
    return [
        `Path: ${track.title[lang]}${track.kind === "offline" ? " (offline practice: you only help with planning, routine and counting practice, never with sport technique)" : ""}`,
        `Lesson title: ${lesson.title[lang]}`,
        `Lesson: ${lesson.intro[lang]}`,
        ...lesson.points[lang].map((p, i) => `Point ${i + 1}: ${p}`),
        `Task: ${lesson.task[lang]}`
    ].join("\n");
}

export async function trainerAnswer({ track, lesson, difficulty, message, history, language }) {
    const system = `${RULES}\n\n${languageLine(language)}\n${difficultyLine(difficulty)}\n\nThe lesson for today:\n${lessonBlock(track, lesson, language)}\n\nThe learner is asking a question about this lesson. Answer it from the lesson.`;
    const result = await generateAiText({ system, message, history, language, temperature: 0.5 });
    return result.reply;
}

export async function trainerTaskFeedback({ track, lesson, difficulty, answer, language }) {
    const system = `${RULES}\n\n${languageLine(language)}\n${difficultyLine(difficulty)}\n\nThe lesson for today:\n${lessonBlock(track, lesson, language)}\n\nThe learner has handed in their work for the task. Read it and give feedback: one thing they did well, then one or two specific things to try next, based on the lesson points. If the work does not match the task, say gently what the task asks for and invite them to try again. Do not rewrite the whole work for them.`;
    const result = await generateAiText({
        system,
        message: `My work for the task:\n\n${answer}`,
        history: [],
        language,
        temperature: 0.4
    });
    return result.reply;
}

export async function discoveryNote({ topTracks, tryout, language }) {
    const lang = language === "bn" ? "bn" : "en";
    const system = `${RULES}\n\n${languageLine(language)}\n\nThe learner answered a few questions about what they enjoy. Their three closest paths are: ${topTracks
        .map((t) => t.title[lang])
        .join(", ")}. They also wrote a few lines about something they enjoyed doing. Write 2 or 3 warm sentences that connect what they wrote to these paths. Say clearly that this is a suggestion, not a verdict, and that the choice is theirs. Do not rank people or talk about talent as fixed.`;
    const result = await generateAiText({ system, message: tryout, history: [], language, temperature: 0.6 });
    return result.reply;
}

export async function certificateNote({ track, explanation, language }) {
    const lang = language === "bn" ? "bn" : "en";
    const system = `${RULES}\n\n${languageLine(language)}\n\nThe learner finished every lesson of the path "${track.title[lang]}" and explained their final work in their own words. Write 2 or 3 warm sentences that name one specific thing from their explanation and encourage them to keep practising. Do not mention jobs or income.`;
    const result = await generateAiText({ system, message: explanation, history: [], language, temperature: 0.6 });
    return result.reply;
}
