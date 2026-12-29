import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { adminAgentService } from '@/services/adminAgentService';
import type { AgentChatMessage, AgentLink, AgentOrderCard, AgentTicketCard } from '@/services/storefrontAgentService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useCurrency } from '@/context/CurrencyContext';

type UiMessage = {
  type: 'user' | 'bot';
  text: string;
  orders?: AgentOrderCard[];
  tickets?: AgentTicketCard[];
  links?: AgentLink[];
};

const CHIPS = [
  'Show recent orders',
  'Any open support tickets?',
  'Low stock products?',
  'How do I update branding?',
  'Where are gift cards?',
];

export function AdminAgentChat() {
  const { format } = useCurrency();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>([
    {
      type: 'bot',
      text: 'Store admin assistant ready. Ask about orders, inventory, settings, or open support tickets. I am read-only — use admin pages to make changes.',
      links: [
        { label: 'Support inbox', href: '/admin/support' },
        { label: 'Orders', href: '/admin/orders' },
        { label: 'Settings', href: '/admin/settings' },
      ],
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);
  const sessionIdRef = useRef(`admin-${Date.now()}`);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, typing]);

  const ask = async (text: string, prior: UiMessage[]) => {
    const history: AgentChatMessage[] = prior
      .filter((m) => m.text.trim())
      .slice(-10)
      .map((m) => ({
        role: m.type === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));
    history.push({ role: 'user', content: text });
    try {
      const res = await adminAgentService.chat(history, sessionIdRef.current);
      setMessages((prev) => [
        ...prev,
        {
          type: 'bot',
          text: res.reply,
          orders: res.orders,
          tickets: res.tickets,
          links: res.links,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          type: 'bot',
          text: getApiErrorMessage(err, 'Admin assistant unavailable. Check API keys or open Support inbox.'),
          links: [{ label: 'Support inbox', href: '/admin/support' }],
        },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || typing) return;
    const prior = messages;
    setMessages((prev) => [...prev, { type: 'user', text: trimmed }]);
    setInput('');
    setTyping(true);
    await ask(trimmed, prior);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-4 z-[60] flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg touch-manipulation hover:bg-slate-800 md:bottom-6 md:right-6"
        aria-label={open ? 'Close admin assistant' : 'Open admin assistant'}
      >
        {open ? (
          <span className="text-lg leading-none">×</span>
        ) : (
          <span className="text-xs font-bold tracking-tight">AI</span>
        )}
      </button>

      {open ? (
        <div className="fixed bottom-20 right-4 z-[60] flex h-[min(70vh,560px)] w-[min(100vw-2rem,22rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:bottom-24 md:right-6">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
            <div>
              <p className="text-sm font-semibold">Admin assistant</p>
              <p className="text-[11px] text-white/70">Orders · inventory · tickets</p>
            </div>
            <button type="button" className="text-white/80 touch-manipulation" onClick={() => setOpen(false)} aria-label="Close">
              ×
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-slate-100 px-3 py-2">
            {CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                disabled={typing}
                onClick={() => void send(c)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 touch-manipulation disabled:opacity-50"
              >
                {c}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50/80 p-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${
                    m.type === 'user' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                  {m.orders?.length ? (
                    <ul className="mt-2 space-y-1 text-xs">
                      {m.orders.map((o) => (
                        <li key={o.orderCode} className="rounded-lg bg-slate-50 px-2 py-1.5">
                          <span className="font-semibold">{o.orderCode}</span> · {o.status}
                          {o.total != null ? ` · ${format(Number(o.total))}` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {m.tickets?.length ? (
                    <ul className="mt-2 space-y-1 text-xs">
                      {m.tickets.map((t) => (
                        <li key={t.id} className="rounded-lg bg-amber-50 px-2 py-1.5 text-amber-950">
                          <span className="font-semibold">{t.subject}</span> · {t.status}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {m.links?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.links.map((l) => (
                        <Link
                          key={l.href + l.label}
                          href={l.href}
                          className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-teal-900"
                          onClick={() => setOpen(false)}
                        >
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {typing ? <p className="text-xs text-slate-500">Thinking…</p> : null}
            <div ref={endRef} />
          </div>

          <div className="flex gap-2 border-t border-slate-200 p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              placeholder="Ask about your store…"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="button"
              disabled={typing || !input.trim()}
              onClick={() => void send(input)}
              className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40 touch-manipulation"
            >
              Send
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
