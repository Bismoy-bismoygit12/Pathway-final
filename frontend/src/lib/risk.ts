/**
 * Quick risk check that runs in the browser, so help appears the moment the person presses send,
 * before the server answers. The same lists live in backend/src/services/riskService.js, which
 * makes the final call (together with the AI model). Keep the two in step.
 */

export type RiskLevel = 'none' | 'medium' | 'high';

/** What the server says after it looked at a chat message. */
export interface ChatRisk {
  level: RiskLevel;
  showHelpline: boolean;
  suggestDoctor: boolean;
  sms: {
    status: 'sent' | 'pending' | 'cooldown' | 'no_contacts' | 'gateway_off' | 'failed' | 'not_signed_in' | 'not_needed' | 'held_back';
    contactsNotified: string[];
  };
}

const HIGH_PATTERNS: RegExp[] = [
    // English
    /\bsuicid/,
    /\bkill(ing)? (my ?self|me)\b/,
    /\b(want|wanna|wish|going|gonna|ready) to die\b/,
    /\bwish i (was|were) dead\b/,
    /\bend(ing)? (my|this) life\b/,
    /\bend it all\b/,
    /\btake my (own )?life\b/,
    /\b(do not|dont|don't) want to (live|be alive|exist)\b/,
    /\bno (reason|point) (to|in) liv(e|ing)\b/,
    /\bbetter off dead\b/,
    /\bself[- ]?harm/,
    /\b(cut|cutting|hurt|hurting|harm|harming) my ?self\b/,
    /\boverdos/,
    /\bhang(ing)? my ?self\b/,
    // Bangla
    /আত্মহত্যা/,
    /আত্নহত্যা/,
    /সুইসাইড/,
    /মরে (যেতে|যাইতে) (চাই|ইচ্ছ)/,
    /মরতে (চাই|ইচ্ছ)/,
    /মরে যাব/,
    /মরে গেলে(ই)? (ভালো|ভাল|শান্তি)/,
    /(বাঁচতে|বাচতে|বেঁচে থাকতে|বেচে থাকতে) (চাই না|ইচ্ছা করে না|ইচ্ছে করে না|ইচ্ছা নেই|ইচ্ছে নেই|ইচ্ছা নাই)/,
    /(বাঁচার|বাচার|বেঁচে থাকার|বেচে থাকার) (কোনো |কোন )?(ইচ্ছা|ইচ্ছে|মানে|কারণ|কারন) (নেই|নাই)/,
    /(বেঁচে|বেচে) থেকে (কোনো |কোন |কি |কী |আর )?(লাভ|লাভ নেই|লাভ নাই)/,
    /(নিজেকে|জীবনটা|জীবন|সব) শেষ করে (দিব|দেব|দিতে|ফেল)/,
    /নিজেকে (মেরে|আঘাত|কষ্ট দিতে|কেটে)/,
    /নিজের (ক্ষতি|হাত কাট)/,
    /গলায় (দড়ি|ফাঁস|ফাস)/,
    /বিষ (খাব|খেয়ে|খাই)/,
    /ওভারডোজ/,
    // Banglish (Bangla written in English letters)
    /\b(att?o|atm[oa]|atn[oa])h[ao]t+[iy]?a\b/,
    /\bm[oa]re (jete|jaite) (chai|cai|chay|iccha|icche|isse|mon chay)\b/,
    /\bm[oa]rte (chai|cai|iccha|icche|isse)\b/,
    /\b(ami|amar) .{0,20}\bm[oa]re ja(bo|ibo|mu)\b/,
    /\bm[oa]re gele(i)? (bhalo|valo|shanti)\b/,
    /\b(ba[cn]h?[cs]?h?te|bachte|bas?te|be[cs]h?e thakte) (chai na|cai na|iccha kore na|icche kore na|isse kore na|iccha nai|icche nai|mon chay na)\b/,
    /\b(bachar|be[cs]h?e thakar) (kono )?(iccha|icche|mane|karon) (nai|nei)\b/,
    /\bbe[cs]h?e theke (ki |ar |kono )?(lav|labh|lab)\b/,
    /\b(nijeke|jibon|jibonta|shob|sob) (shesh|ses|sesh) kore (dibo|debo|dite|felbo|fel)/,
    /\bnijeke (mere|aghat|kete)\b/,
    /\bnijer (khoti|hat kat)/,
    /\bgolay (dori|fash|fas|phash)\b/,
    /\bbi[s]h? (khabo|kheye|khai)\b/
];

const MEDIUM_PATTERNS: RegExp[] = [
    // English
    /\bhopeless/,
    /\b(can ?not|cant|can't) (take|do|handle|bear) (it|this) any ?more\b/,
    /\b(can ?not|cant|can't) go on\b/,
    /\bgiv(e|ing) up on (life|everything)\b/,
    /\b(i )?(relapsed|am relapsing|about to relapse|going to relapse)\b/,
    /\b(about|going|want) to (use|drink|take drugs) again\b/,
    /\bnobody cares\b/,
    /\b(panic attack|can ?not breathe|cant breathe|can't breathe)\b/,
    /\bwithdrawal/,
    // Bangla
    /আর (পারছি|পারতেছি|পারি) না/,
    /আর সহ্য (হচ্ছে|করতে পারছি) না/,
    /কোনো আশা (নেই|নাই)/,
    /আবার (নেশা|মদ|ইয়াবা|গাঁজা|ড্রাগ)/,
    /(নেশা|মদ|ড্রাগ) (করে ফেলেছি|করে ফেলব|নিয়ে ফেলেছি)/,
    /কেউ (আমাকে )?(বোঝে|বুঝে) না/,
    // Banglish
    /\bar (parchi|partesi|parsi|pari) na\b/,
    /\bar (sojjo|shojjo|sohyo) (hocche|hosse|korte parchi) na\b/,
    /\bkono (asha|aasha) (nai|nei)\b/,
    /\babar (nesha|mod|yaba|ganja|drug)/,
    /\b(nesha|mod|drug) (kore felsi|kore felechi|kore felbo|niye felsi)\b/
];

function normalizeText(text: string): string {
    return String(text || "")
        .toLowerCase()
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[.,!?;:"()\[\]{}*_~|/\\-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

export function assessRiskText(text: string): RiskLevel {
  const t = normalizeText(text);
  if (!t) return 'none';
  if (HIGH_PATTERNS.some((rx) => rx.test(t))) return 'high';
  if (MEDIUM_PATTERNS.some((rx) => rx.test(t))) return 'medium';
  return 'none';
}
