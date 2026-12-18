import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageCircle,
  Send,
  X,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Phone,
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import {
  CHATBOT_PERSONA,
  QUICK_PROMPTS,
  sendChatbotMessage,
} from '../../services/chatbotApi';

const STORAGE_KEY = 'rc_reza_chat_messages_v1';

function formatCurrentTime() {
  try {
    return new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function createInitialMessages() {
  return [
    {
      id: 'welcome-reza',
      sender: 'bot',
      text:
        `Halo! Saya ${CHATBOT_PERSONA.name}, asisten virtual Reza Catering.\n\n` +
        'Saya siap membantu Anda mengecek daftar harga prasmanan & gubokan, menghitung porsi tamu dari jumlah undangan, ketentuan DP & kuota tanggal, atau cara melacak pesanan.',
      actions: [{ label: 'Mulai Simulasi Acara', to: '/recommendation' }],
      time: formatCurrentTime(),
    },
  ];
}

export default function ChatbotWidget() {
  const { services, jogloMenus, bundles, faqs } = useCatering();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore sessionStorage errors
    }
    return createInitialMessages();
  });
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Persist messages within browser session so route changes preserve conversation
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Ignore storage quota issues
    }
  }, [messages]);

  // Auto-scroll to bottom when opening or receiving new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Allow Escape key to minimize chat panel
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleToggleOpen = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => inputRef.current?.focus(), 100);
      }
      return next;
    });
  };

  const handleResetChat = () => {
    const fresh = createInitialMessages();
    setMessages(fresh);
    try {
      sessionStorage.removeItem('rc_chat_session_id');
    } catch {
      // Ignore
    }
  };

  const handleSend = async (rawText) => {
    const trimmed = String(rawText ?? inputText).trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      time: formatCurrentTime(),
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInputText('');
    setIsTyping(true);

    try {
      const response = await sendChatbotMessage({
        message: trimmed,
        history: updatedHistory,
        catalog: { services, jogloMenus, bundles, faqs },
      });

      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: response.reply,
        actions: response.actions || [],
        time: formatCurrentTime(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-err-${Date.now()}`,
          sender: 'bot',
          text: 'Mohon maaf, koneksi asisten sedang terkendala. Silakan coba beberapa saat lagi atau hubungi Admin via WhatsApp.',
          time: formatCurrentTime(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleSend(inputText);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[70] print:hidden">
      {/* EXPANDED CHAT WINDOW */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={`${CHATBOT_PERSONA.name} - ${CHATBOT_PERSONA.role}`}
          className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[390px] h-[min(570px,calc(100vh-7rem))] bg-white border border-slate-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* HEADER */}
          <div className="bg-primary text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0 border-b border-primary-container">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-gold-accent text-primary flex items-center justify-center font-serif font-extrabold text-lg shadow-sm">
                  R
                </div>
                <span
                  title="Online"
                  className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-primary absolute bottom-0 right-0"
                ></span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-serif text-base font-bold text-white leading-tight">
                    {CHATBOT_PERSONA.name}
                  </h3>
                  <Sparkles className="w-3.5 h-3.5 text-gold-accent shrink-0" />
                </div>
                <p className="text-[11px] text-gold-light/90 truncate">
                  {CHATBOT_PERSONA.role}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                title="Mulai ulang percakapan"
                aria-label="Mulai ulang percakapan"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-primary-container transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup chat"
                aria-label="Tutup chat"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-primary-container transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* MESSAGES LIST */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-surface-container-low">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-2xs ${
                      isUser
                        ? 'bg-primary text-white rounded-br-sm'
                        : 'bg-white text-on-surface border border-slate-border rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-line font-sans">{msg.text}</p>

                    {!isUser && Array.isArray(msg.actions) && msg.actions.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                        {msg.actions.map((act, idx) => (
                          <Link
                            key={idx}
                            to={act.to}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-primary hover:text-white text-primary font-semibold text-[11px] border border-slate-border transition-colors"
                          >
                            <span>{act.label}</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {msg.time && (
                    <span className="text-[10px] text-slate-400 mt-1 px-1 font-sans tabular-nums">
                      {isUser ? 'Anda' : CHATBOT_PERSONA.name} • {msg.time}
                    </span>
                  )}
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-start">
                <div className="bg-white border border-slate-border rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-slate-muted inline-flex items-center gap-2 shadow-2xs">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-gold-dark animate-bounce"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-gold-dark animate-bounce [animation-delay:150ms]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-gold-dark animate-bounce [animation-delay:300ms]"></span>
                  </span>
                  <span>{CHATBOT_PERSONA.name} sedang mengetik...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* QUICK PROMPT SUGGESTIONS */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto shrink-0">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isTyping}
                onClick={() => handleSend(prompt)}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-[11px] font-medium border border-slate-border transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* COMPOSER FORM */}
          <form
            onSubmit={handleFormSubmit}
            className="p-3 bg-white border-t border-slate-border shrink-0 space-y-2"
          >
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Tanya ${CHATBOT_PERSONA.name} seputar katering...`}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-border text-xs sm:text-sm outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isTyping}
                aria-label="Kirim pesan"
                className="p-2.5 rounded-xl bg-primary hover:bg-navy-dark text-white transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4 text-gold-accent" />
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-muted px-0.5">
              <span>Asisten Konsultasi Menu &amp; Jadwal</span>
              <a
                href="https://wa.me/628212580081?text=Halo%20Admin%20Reza%20Catering,%20saya%20ingin%20berkonsultasi%20mengenai%20pemesanan%20katering"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
              >
                <Phone className="w-2.5 h-2.5" />
                <span>Chat WhatsApp Admin</span>
              </a>
            </div>
          </form>
        </div>
      )}

      {/* FLOATING LAUNCHER BUTTON */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleToggleOpen}
          aria-expanded={isOpen}
          aria-label={isOpen ? `Tutup chat ${CHATBOT_PERSONA.name}` : `Buka chat ${CHATBOT_PERSONA.name}`}
          className="group inline-flex items-center gap-2.5 bg-primary hover:bg-navy-dark text-white pl-3.5 pr-4 py-3 rounded-full shadow-xl border-2 border-gold-accent/80 transition-all cursor-pointer"
        >
          <span className="w-7 h-7 rounded-full bg-gold-accent text-primary flex items-center justify-center font-serif font-extrabold text-sm shrink-0">
            {isOpen ? <X className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
          </span>
          <span className="text-left leading-tight">
            <span className="block text-xs font-bold text-white">
              {isOpen ? 'Tutup Chat' : `Tanya ${CHATBOT_PERSONA.name}`}
            </span>
            {!isOpen && (
              <span className="hidden sm:block text-[10px] text-gold-light/90">
                Asisten Reza Catering
              </span>
            )}
          </span>
        </button>
      </div>
    </div>
  );
}
