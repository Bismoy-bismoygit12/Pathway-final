/**
 * One place that decides when a message is about a crisis.
 * The AI Helper chat and the Pathway training trainer both ask here, so the two can never disagree.
 */

const CRISIS_PATTERNS = [
    /suicide/i,
    /kill myself/i,
    /want to die/i,
    /end my life/i,
    /self[- ]?harm/i,
    /cut myself/i,
    /overdose/i,
    /মরে যেতে চাই/,
    /বাঁচতে ইচ্ছা করে না/,
    /আত্মহত্যা/
];

// The training trainer also steps back when relapse or using comes up. That talk belongs with a doctor.
const TRAINING_STOP_PATTERNS = [
    /relaps/i,
    /hurt myself/i,
    /harm myself/i,
    /don'?t want to live/i,
    /no reason to live/i,
    /used again/i,
    /using again/i,
    /morte chai/i,
    /more jete chai/i,
    /bachte (ichcha|iccha|icche) (kore|korche) na/i,
    /nijeke shesh/i,
    /nijer khoti/i,
    /abar nesha/i,
    /abar (kheye|niye) (felechi|felsi|fellam)/i,
    /রিল্যাপ্স/,
    /রিল্যাপস/,
    /ওভারডোজ/,
    /নিজের ক্ষতি/,
    /নিজেকে শেষ/,
    /মরে যাব/,
    /মরতে চাই/,
    /বাঁচতে ইচ্ছে করে না/,
    /বাঁচতে চাই না/,
    /আবার নেশা/,
    /আবার খেয়ে ফেলেছি/
];

export function isCrisisMessage(text) {
    const value = String(text || "");
    return CRISIS_PATTERNS.some((rx) => rx.test(value));
}

/** True when the trainer must stop teaching and point to Emergency and the doctor instead. */
export function isTrainingStopMessage(text) {
    const value = String(text || "");
    return isCrisisMessage(value) || TRAINING_STOP_PATTERNS.some((rx) => rx.test(value));
}
