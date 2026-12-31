import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useSellora } from '../context/SelloraContext';
import { selloraApi } from '../lib/apiClient';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'Plans & $2/6mo offer?',
  'EasyPaisa / JazzCash se pay kese krain?',
  'Pakistan couriers & airway bill?',
  'Sellora vs Shopify?',
];

const INITIAL_WELCOME: ChatMessage = {
  role: 'assistant',
  text: 'Assalam-o-Alaikum! I am Sellora Support AI, powered by Gemini AI by default. Ask me anything about plans ($0 registration, Basic $2/mo x 6m), 3-day free trial, EasyPaisa / JazzCash / Bank payments, Pakistan couriers & airway bills, AI ads, or themes — in English or Roman Urdu.',
};

export function SupportChatWidget() {
  const { platformSettings, launchCountries, plans, activeStore } = useSellora();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, busy]);

  const buildSiteContext = () => {
    const live = launchCountries
      .filter((c) => c.status !== 'offline')
      .map((c) => `${c.name} (${c.status})`)
      .join(', ');
    const planSummary = plans
      .map((p) => {
        const promoText =
          p.promoPrice != null && p.promoMonths != null
            ? `, promo $${p.promoPrice}/mo x ${p.promoMonths}m`
            : '';
        return `${p.name}: $${p.monthlyPrice}/mo (annual $${p.annualPrice}/mo, ${p.trialDays}d trial${promoText})`;
      })
      .join(' | ');
    return [
      `Active Shop: ${activeStore.name} (${activeStore.country}${activeStore.city ? `, ${activeStore.city}` : ''})`,
      `Registration Fee: FREE ($0 USD)`,
      `Support Phone: ${platformSettings.supportPhone}`,
      `Support WhatsApp: ${platformSettings.supportWhatsApp}`,
      `Support Email: ${platformSettings.supportEmail}`,
      `PKR Rate: ${platformSettings.pkrRate} PKR per 1 USD`,
      `Active Launch Countries: ${live || 'Pakistan (online)'}`,
      `Current Plans: ${planSummary}`,
      `Payment Accounts Configured: EasyPaisa (${platformSettings.easypaisaNumber} — ${platformSettings.easypaisaTitle}), JazzCash (${platformSettings.jazzcashNumber} — ${platformSettings.jazzcashTitle}), Bank (${platformSettings.bankName}, ${platformSettings.bankAccountTitle}, Acc ${platformSettings.bankAccountNumber})`,
    ].join('\n');
  };

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || busy) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: clean }];
    setMessages(nextMessages);
    setInput('');
    setErrorMsg(null);
    setBusy(true);

    try {
      const apiHistory = nextMessages.slice(-14).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      const res = await selloraApi.askSupportChat({
        messages: apiHistory,
        siteContext: buildSiteContext(),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            res.reply ||
            `Sorry, I could not generate a reply. Please reach us at ${platformSettings.supportPhone} or ${platformSettings.supportEmail}.`,
        },
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'AI chatbot is temporarily unavailable. Please call or email support.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const cleanWa = platformSettings.supportWhatsApp.replace(/[^0-9]/g, '');

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div
          className="w-[340px] sm:w-[380px] h-[520px] max-h-[80vh] rounded-xl bg-light-surface border border-light-outline-variant shadow-2xl flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Sellora Support AI Chat"
        >
          {/* Header */}
          <div className="bg-dark-navy text-white px-4 py-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-light-primary flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-white" />
                </span>
                <div>
                  <p className="font-title text-title-sm leading-tight">Sellora Support AI</p>
                  <p className="text-[11px] text-white/70">Gemini AI · English &amp; Roman Urdu</p>
                </div>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMessages([INITIAL_WELCOME]);
                    setErrorMsg(null);
                  }}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="p-1.5 rounded hover:bg-white/10 text-white/75 hover:text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close support chat"
                  className="p-1.5 rounded hover:bg-white/10 text-white/80 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/85 pt-1 border-t border-white/10">
              <a
                href={`tel:${platformSettings.supportPhone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1 hover:text-white underline-offset-2 hover:underline"
              >
                <Phone className="w-3 h-3 text-emerald-400" />
                <span>{platformSettings.supportPhone}</span>
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`mailto:${platformSettings.supportEmail}`}
                className="inline-flex items-center gap-1 hover:text-white underline-offset-2 hover:underline truncate max-w-[165px]"
              >
                <Mail className="w-3 h-3 text-accent-lavender" />
                <span className="truncate">{platformSettings.supportEmail}</span>
              </a>
              {cleanWa && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`https://wa.me/${cleanWa}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white text-emerald-300"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>WhatsApp</span>
                  </a>
                </>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-2.5 bg-light-surface-container-low">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`max-w-[88%] rounded-lg px-3 py-2 text-body-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'self-end bg-light-primary text-white rounded-br-none'
                    : 'self-start bg-light-surface border border-light-outline-variant text-light-on-surface rounded-bl-none'
                }`}
              >
                {m.text}
              </div>
            ))}

            {busy && (
              <div className="self-start bg-light-surface border border-light-outline-variant rounded-lg px-3 py-2 text-body-sm text-light-outline inline-flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-light-primary" />
                <span>Thinking...</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-md bg-red-50 border border-red-200 p-2.5 text-[12px] text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span>{errorMsg}</span>
                  <span className="text-[11px] text-red-700">
                    Direct support: {platformSettings.supportPhone} · {platformSettings.supportEmail}
                  </span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-2 bg-light-surface border-t border-light-outline-variant flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={busy}
                onClick={() => void sendMessage(qp)}
                className="px-2.5 py-1 rounded border border-light-outline-variant text-[11px] text-light-on-surface-variant hover:border-light-primary hover:text-light-primary whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-light-surface border-t border-light-outline-variant flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English or Roman Urdu..."
              className="flex-1 rounded-md border border-light-outline-variant px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="p-2 rounded-md bg-light-primary text-white hover:opacity-95 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="px-4 py-2.5 rounded-full bg-dark-navy text-white shadow-lg border border-white/15 hover:bg-light-primary transition-colors inline-flex items-center gap-2 font-label text-label-md"
      >
        <Sparkles className="w-4 h-4 text-emerald-400" />
        <span>{open ? 'Close Support' : 'AI Support Chat'}</span>
      </button>
    </div>
  );
}
