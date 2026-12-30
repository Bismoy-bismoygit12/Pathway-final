'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, Send, RotateCcw } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import {
  createInitialAssistantMessage,
  detectCrisis,
  riskFallbackText,
  sendChatMessageToGemini
} from '../../services/chat';
import { RiskSupportCard } from './RiskSupportCard';
import { ChatMessage } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { ChatMascot, MascotAvatar } from './ChatMascot';
import { useCompanionLook } from '../../services/recovery';

export const FloatingChatWidget: React.FC<{ onOpenEmergency: () => void; hasBottomNav?: boolean }> = ({
  onOpenEmergency,
  hasBottomNav = false
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const { reducedMotion } = useTheme();
  const look = useCompanionLook();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createInitialAssistantMessage(isBn)]);
  const [isTyping, setIsTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      const end = messagesEndRef.current;
    const box = end?.parentElement;
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isOpen, isTyping]);

  const handleNewConversation = () => {
    setMessages([createInitialAssistantMessage(isBn)]);
    setErrorMsg(null);
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isTyping) return;

    if (detectCrisis(text)) {
      onOpenEmergency();
    }

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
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
      setErrorMsg(res.error || 'Unable to get a response right now.');
    }
    if (res.crisisDetected) {
      onOpenEmergency();
    }
  };

  return (
    <>
      {!isOpen && (
        <ChatMascot
          onOpen={() => setIsOpen(true)}
          isBn={isBn}
          reducedMotion={reducedMotion}
          look={look}
          className={`fixed ${hasBottomNav ? 'bottom-20 lg:bottom-5' : 'bottom-3 sm:bottom-5'} right-3 sm:right-5 z-30`}
        />
      )}

      {isOpen && (
        <div className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-4 sm:right-4 z-50 sm:w-96 max-w-[calc(100vw-1.5rem)] h-[min(540px,calc(100dvh-1.5rem))] bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 flex flex-col overflow-hidden mascot-chat">
          <div className="px-4 py-3 mascot-chat-head text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <MascotAvatar look={look} happy className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-bold text-xs sm:text-sm">Pathway Companion</h4>
                <p className="text-[10px] text-white/75">AI companion &bull; Not a doctor</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleNewConversation}
                title="New conversation"
                className="p-2 rounded-full hover:bg-white/20 text-white transition"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="p-2 rounded-full hover:bg-white/20 text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain min-h-0 p-4 space-y-3 text-xs">
            {messages.map((m) => (
              <React.Fragment key={m.id}>
              <div className={`flex items-end gap-1.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.sender !== 'user' && <MascotAvatar look={look} className="w-7 h-7 shrink-0 mb-0.5" />}
                <div
                  className={`max-w-[85%] rounded-2xl p-3 leading-relaxed ${
                    m.sender === 'user'
                      ? 'mascot-chat-mine text-white rounded-br-xs'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 rounded-bl-xs'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  <span className="text-[9px] opacity-60 block text-right mt-1">{m.timestamp}</span>
                </div>
              </div>
              {m.risk && <RiskSupportCard risk={m.risk} isBn={isBn} compact onOpenHelp={onOpenEmergency} />}
              </React.Fragment>
            ))}

            {isTyping && (
              <div className="flex items-end gap-1.5 justify-start">
                <MascotAvatar look={look} className="w-7 h-7 shrink-0 mb-0.5" />
                <div className="bg-stone-100 dark:bg-stone-800 p-2.5 rounded-2xl text-stone-500 text-[11px] animate-pulse">
                  {isBn ? 'সহায়ক লিখছে...' : 'Pathway AI is thinking...'}
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-[11px]">
                {errorMsg}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="px-3 py-1.5 border-t border-stone-100 dark:border-stone-800 flex items-center gap-1.5 overflow-x-auto text-[11px]">
            <button
              onClick={() => handleSend(isBn ? 'আমি তীব্র আকাঙ্ক্ষা অনুভব করছি' : 'I feel a craving')}
              className="px-2.5 py-1 rounded-full bg-stone-100 dark:bg-stone-800 mascot-chat-chip whitespace-nowrap text-stone-600 dark:text-stone-300"
            >
              {isBn ? 'আকাঙ্ক্ষা জাগছে' : 'I feel a craving'}
            </button>
            <button
              onClick={() => handleSend(isBn ? 'আমি মানসিক চাপে আছি' : 'I am feeling stressed')}
              className="px-2.5 py-1 rounded-full bg-stone-100 dark:bg-stone-800 mascot-chat-chip whitespace-nowrap text-stone-600 dark:text-stone-300"
            >
              {isBn ? 'চাপে আছি' : 'I feel stressed'}
            </button>
          </div>

          <div className="p-3 bg-stone-50 dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={isBn ? 'শান্তভাবে লিখুন...' : 'Ask Pathway AI...'}
              className="flex-1 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs mascot-chat-input"
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isTyping}
              className="p-2.5 rounded-xl mascot-chat-send text-white disabled:opacity-40 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
