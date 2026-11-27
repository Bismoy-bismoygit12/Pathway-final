import { ChatMessage } from '../types';
import { api } from './api';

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
  /আত্মহত্যা/,
];

export function detectCrisis(text: string): boolean {
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}

export function createInitialAssistantMessage(isBn = false): ChatMessage {
  return {
    id: `msg-welcome-${Date.now()}`,
    sender: 'assistant',
    text: isBn
      ? 'হ্যালো। আমি পাথওয়ে এআই সহায়ক। আমি আপনার কথা শুনতে এবং শান্ত থাকার কৌশল শেয়ার করতে এখানে আছি। মনে রাখবেন: আমি একজন এআই সহায়ক, কোনো চিকিৎসক নই।'
      : 'Hello. I am the Pathway AI Companion. I can help you navigate Pathway, explore recovery support services, and share calm coping tools. Remember: I am an AI assistant, not a doctor.',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export async function sendChatMessageToGemini(params: {
  message: string;
  history: ChatMessage[];
  language: 'en' | 'bn';
}): Promise<{ success: boolean; reply?: string; crisisDetected?: boolean; error?: string }> {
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
    { timeoutMs: 25000 }
  );

  if (res.success && res.data?.reply) {
    return {
      success: true,
      reply: res.data.reply,
      crisisDetected: Boolean(res.data.crisisDetected),
    };
  }

  return {
    success: false,
    error: res.error || 'Unable to reach Pathway AI right now.',
    crisisDetected: detectCrisis(params.message),
  };
}
