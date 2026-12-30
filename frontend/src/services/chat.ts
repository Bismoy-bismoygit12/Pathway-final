import { ChatMessage } from '../types';
import { api } from './api';
import { assessRiskText, type ChatRisk, type RiskLevel } from '../lib/risk';

export function detectCrisis(text: string): boolean {
  return assessRiskText(text) === 'high';
}

/** Used when the server could not be reached, so the chat can still point to help. */
function localRisk(text: string): ChatRisk {
  const level = assessRiskText(text);
  return {
    level,
    showHelpline: level === 'high',
    suggestDoctor: level !== 'none',
    sms: { status: 'not_needed', contactsNotified: [] },
  };
}

/** A short caring line for when the AI itself could not answer but the message showed risk. */
export function riskFallbackText(level: RiskLevel, isBn: boolean): string {
  if (level === 'high') {
    return isBn
      ? 'আপনি যা লিখেছেন তা আমি গুরুত্ব দিয়ে নিচ্ছি। আপনি একা নন। এখনই নিচের নম্বরে কল করুন বা কাছের কাউকে পাশে ডাকুন।'
      : 'I am taking what you wrote seriously, and you are not alone. Please call one of the numbers below now, or ask someone nearby to stay with you.';
  }
  return isBn
    ? 'মনে হচ্ছে সময়টা খুব কঠিন যাচ্ছে। একজন ডাক্তারের সাথে কথা বললে হালকা লাগতে পারে।'
    : 'It sounds like things are really heavy right now. Talking to a doctor could take some of the weight off.';
}

export function createInitialAssistantMessage(isBn = false): ChatMessage {
  return {
    id: `msg-welcome-${Date.now()}`,
    sender: 'assistant',
    text: isBn
      ? 'হাই! আমি পাথওয়ে, আপনার এআই সঙ্গী। আজ কেমন লাগছে? মন খুলে বলতে পারেন, আমি শুনছি। (আমি এআই, ডাক্তার নই।)'
      : "Hi, I'm Pathway, your AI companion. How are you feeling today? You can tell me anything, I'm listening. (I'm an AI, not a doctor.)",
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export async function sendChatMessageToGemini(params: {
  message: string;
  history: ChatMessage[];
  language: 'en' | 'bn';
}): Promise<{ success: boolean; reply?: string; crisisDetected?: boolean; risk: ChatRisk; error?: string }> {
  const formattedHistory = params.history
    .filter((m) => m.sender === 'user' || m.sender === 'assistant')
    .slice(-16)
    .map((m) => ({
      role: m.sender === 'assistant' ? 'model' : 'user',
      text: m.text,
    }));

  const res = await api.post(
    '/chat/message',
    {
      message: params.message,
      history: formattedHistory,
      language: params.language,
    },
    { timeoutMs: 45000 }
  );

  if (res.success && res.data?.reply) {
    const risk: ChatRisk = res.data.risk || localRisk(params.message);
    return {
      success: true,
      reply: res.data.reply,
      crisisDetected: Boolean(res.data.crisisDetected) || risk.showHelpline,
      risk,
    };
  }

  // On an error the server still sends its risk verdict when it got that far.
  const risk: ChatRisk = res.errorData?.risk || localRisk(params.message);
  return {
    success: false,
    error: res.error || 'Unable to reach Pathway AI right now.',
    crisisDetected: risk.showHelpline,
    risk,
  };
}
