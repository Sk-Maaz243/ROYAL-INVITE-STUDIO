import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquareText, Send, Sparkles, X } from 'lucide-react';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

const WELCOME_MSG: ChatItem = {
  id: 'welcome',
  role: 'assistant',
  text: 'Assalam o Alaikum! Main AI Chat hoon.\nAap English, Hinglish (Roman Urdu), Hindi ya Urdu mein kuch bhi pooch sakte hain — demos, ₹499 QR payment, photo/song upload, ya order tracking ke baare mein!',
};

const QUICK_PROMPTS = [
  'App kaise kaam karta hai?',
  '₹499 payment kaise karein?',
  'Photo aur song kaise lagayein?',
  'Email OTP login kaise karein?',
  'SK se chat kaise karein?',
];

function renderInlineClean(line: string): React.ReactNode[] {
  // Safely strip raw markdown asterisks/backticks while turning **text** into clean bold spans
  const cleaned = line.replace(/`([^`]+)`/g, '$1');
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#f5d88b]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part.replace(/\*/g, '')}</React.Fragment>;
  });
}

function CleanChatBubbleText({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l, i, arr) => !(l.trim() === '' && arr[i - 1]?.trim() === ''));

  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        // Remove markdown heading hashes if any slip through
        const noHash = trimmed.replace(/^#{1,6}\s+/, '');

        // Bullet lines (* foo or - foo or • foo)
        const bulletMatch = /^[*\-•]\s+(.*)$/.exec(noHash);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-[#e0b861] shrink-0" />
              <span className="flex-1 leading-relaxed">
                {renderInlineClean(bulletMatch[1])}
              </span>
            </div>
          );
        }

        // Numbered lines (1. foo or 1) foo)
        const numMatch = /^(\d+)[.)]\s+(.*)$/.exec(noHash);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="mt-0.5 min-w-[18px] h-[18px] rounded-full bg-[#e0b861]/20 text-[#f5d88b] text-[10px] font-bold flex items-center justify-center shrink-0">
                {numMatch[1]}
              </span>
              <span className="flex-1 leading-relaxed">
                {renderInlineClean(numMatch[2])}
              </span>
            </div>
          );
        }

        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineClean(noHash)}
          </p>
        );
      })}
    </div>
  );
}

export const StudioAssistant: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open]);

  const sendMessage = async (rawText: string) => {
    const clean = rawText.trim().slice(0, 1000);
    if (!clean || loading) return;

    const userMsg: ChatItem = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: historyPayload,
        }),
      });
      const json = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !json.reply) {
        throw new Error(
          json.error || 'AI Chat abhi unavailable hai. Thodi der baad try karein.',
        );
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: json.reply!,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          isError: true,
          text:
            err instanceof Error
              ? err.message
              : 'AI Chat se connect nahi ho paaya. Please retry karein.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating AI Chat Button — Sapphire Holographic Crystal Glass */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close AI Chat' : 'Open AI Chat'}
        className="fixed right-4 bottom-4 z-[80] flex items-center gap-2 px-4 py-2.5 rounded-full glass-holo-active hover:scale-[1.04] active:scale-[0.98] transition-transform cursor-pointer pb-safe"
      >
        {open ? (
          <X className="w-4 h-4 text-[#e0f2fe]" />
        ) : (
          <MessageSquareText className="w-4 h-4 text-[#e0f2fe]" />
        )}
        <span className="text-xs font-semibold tracking-wide text-white">
          {open ? 'Close' : 'AI Chat'}
        </span>
      </button>

      {/* AI Chat Drawer — Translucent Sapphire Glass */}
      {open && (
        <div className="fixed right-3 sm:right-4 bottom-18 z-[80] w-[calc(100vw-1.5rem)] max-w-sm h-[520px] max-h-[75dvh] flex flex-col rounded-2xl border border-[#7dd3fc]/45 bg-[#041236]/76 backdrop-blur-2xl shadow-[0_0_32px_rgba(37,99,235,0.34),0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden text-[#eef6ff]">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-[#0c3178]/85 to-[#061c50]/85 border-b border-[#7dd3fc]/30 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#04143a]/80 border border-[#7dd3fc]/60 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(56,189,248,0.45)]">
                <Sparkles className="w-4 h-4 text-[#bae6fd]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold flex items-center gap-1.5 truncate text-white">
                  <span>AI Chat</span>
                  <span className="font-script text-xl text-[#93d7ff] leading-none">
                    SK
                  </span>
                </p>
                <p className="text-[10px] text-[#cfe7ff] truncate">
                  English · Hinglish · हिंदी · اردو
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Minimize AI Chat"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-[#38bdf8]/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs break-words ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-[#0284c7] to-[#2563eb] text-white rounded-br-sm border border-[#bae6fd]/45 leading-relaxed whitespace-pre-wrap'
                      : m.isError
                        ? 'bg-[#351624]/85 text-[#fda4af] rounded-bl-sm border border-[#f43f5e]/45 leading-relaxed'
                        : 'bg-[#082058]/72 text-[#eaf5ff] rounded-bl-sm border border-[#7dd3fc]/28 backdrop-blur-md shadow-sm'
                  }`}
                >
                  {m.role === 'assistant' && !m.isError ? (
                    <CleanChatBubbleText text={m.text} />
                  ) : (
                    m.text
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2 bg-[#082058]/72 border border-[#7dd3fc]/30 text-xs text-[#bae6fd] inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Likha ja raha hai...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-1.5 border-t border-[#7dd3fc]/22 bg-[#030f2e]/72 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={loading}
                onClick={() => void sendMessage(qp)}
                className="px-2.5 py-1 rounded-full border border-[#7dd3fc]/32 bg-[#0b2764]/65 hover:border-[#bae6fd]/75 hover:bg-[#133b8f]/75 text-[10px] text-[#dbeafe] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-2.5 bg-[#030d29]/82 border-t border-[#7dd3fc]/28 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              maxLength={1000}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Apna sawaal type karein..."
              className="flex-1 rounded-xl border border-[#7dd3fc]/35 bg-[#071d52]/75 px-3 py-2 text-xs text-white placeholder:text-[#8cb4e0] focus:outline-none focus:border-[#7dd3fc]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-xl glass-holo-active text-white flex items-center justify-center cursor-pointer disabled:opacity-45 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
