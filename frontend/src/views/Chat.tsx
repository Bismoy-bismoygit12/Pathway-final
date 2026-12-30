'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Link } from '@/lib/router';
import { Send, RotateCcw, Stethoscope, Info, AlertCircle } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import {
  createInitialAssistantMessage,
  detectCrisis,
  riskFallbackText,
  sendChatMessageToGemini
} from '../services/chat';
import { RiskSupportCard } from '../components/chat/RiskSupportCard';
import { ChatMessage } from '../types';
import { GetHelpModal } from '../components/common/GetHelpModal';

export const Chat: React.FC = () => {
  const { language, t } = useLanguage();
  const isBn = language === 'bn';

  const [messages, setMessages] = useState<ChatMessage[]>(() => [createInitialAssistantMessage(isBn)]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCrisisModalOpen, setIsCrisisModalOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const end = messagesEndRef.current;
    const box = end?.parentElement;
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isTyping) return;

    if (detectCrisis(text)) {
      setIsCrisisModalOpen(true);
    }

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setErrorMsg(null);
    setIsTyping(true);

    const res = await sendChatMessageToGemini({
      message: text,
      history: messages,
      language: isBn ? 'bn' : 'en',
    });

    setIsTyping(false);

    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const risk = res.risk.level !== 'none' ? res.risk : undefined;

    if (res.success && res.reply) {
      setMessages((prev) => [...prev, { id: `bot-${Date.now()}`, sender: 'assistant', text: res.reply!, timestamp: stamp, risk }]);
    } else {
      // The AI could not answer. If the message showed risk, still point to help in the chat.
      if (risk) {
        setMessages((prev) => [
          ...prev,
          { id: `bot-${Date.now()}`, sender: 'assistant', text: riskFallbackText(risk.level, isBn), timestamp: stamp, risk },
        ]);
      }
      setErrorMsg(res.error || 'Unable to get a response from Pathway AI.');
    }
    if (res.crisisDetected) {
      setIsCrisisModalOpen(true);
    }
  };

  const handleNewConversation = () => {
    setMessages([createInitialAssistantMessage(isBn)]);
    setErrorMsg(null);
  };

  return (
    <div className="space-y-4 pb-4 lg:pb-8 max-w-4xl mx-auto min-h-[420px] h-[calc(100dvh-10.5rem)] lg:h-[calc(100dvh-8rem)] flex flex-col">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{t('chat.disclaimer')}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleNewConversation}
            className="px-3 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium hover:bg-stone-100 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
          <Link
            to="/doctors"
            className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 text-blue-800 text-xs font-semibold flex items-center gap-1"
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Talk to a Doctor</span>
          </Link>
        </div>
      </div>

      <div className="flex-1 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-4 sm:p-6 overflow-y-auto overscroll-contain min-h-0 space-y-4 shadow-xs">
        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-3xl p-4 text-xs sm:text-sm leading-relaxed shadow-xs ${
                m.sender === 'user'
                  ? 'bg-blue-700 text-white rounded-br-xs'
                  : 'bg-stone-50 dark:bg-slate-900 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-bl-xs'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>
            </div>
            {m.risk && (
              <div className="mt-2 max-w-[85%] sm:max-w-[75%]">
                <RiskSupportCard risk={m.risk} isBn={isBn} onOpenHelp={() => setIsCrisisModalOpen(true)} />
              </div>
            )}
            <span className="text-[10px] text-stone-400 mt-1 px-2">{m.timestamp}</span>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-start">
            <div className="bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-3 text-stone-500 text-xs animate-pulse">
              {isBn ? 'পাথওয়ে সহায়ক চিন্তা করছে...' : 'Pathway AI is thinking...'}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-2.5 flex items-center gap-2 shadow-xs shrink-0">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={t('chat.placeholder')}
          className="flex-1 px-4 py-2.5 text-xs sm:text-sm bg-transparent text-stone-900 dark:text-stone-100 focus:outline-none"
        />
        <button
          onClick={() => handleSend()}
          disabled={!input.trim() || isTyping}
          className="px-5 py-2.5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs shadow-sm disabled:opacity-40 transition flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{t('chat.send')}</span>
        </button>
      </div>

      <GetHelpModal isOpen={isCrisisModalOpen} onClose={() => setIsCrisisModalOpen(false)} />
    </div>
  );
};
