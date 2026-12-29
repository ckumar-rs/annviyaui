import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { SEO } from '@/components/SEO';
import { AnnviyaLotus } from '@/components/annviya/AnnviyaMarks';
import { MarketplaceLogo } from '@/components/MarketplaceLogo';
import { enabledOrderChannels, useOrderChannels } from '@/hooks/useOrderChannels';
import { storeSettingsService } from '@/services/storeSettingsService';
import { getApiErrorMessage } from '@/lib/apiError';

type ChannelId = 'whatsapp' | 'facebook' | 'instagram';

const CHANNELS: Array<{ id: ChannelId; api: 'whatsapp' | 'messenger' | 'instagram'; label: string }> = [
  { id: 'whatsapp', api: 'whatsapp', label: 'WhatsApp' },
  { id: 'facebook', api: 'messenger', label: 'Facebook' },
  { id: 'instagram', api: 'instagram', label: 'Instagram' },
];

function sessionKey(channel: ChannelId) {
  return `annviya-order-${channel}`;
}

function readSession(channel: ChannelId) {
  try {
    return localStorage.getItem(sessionKey(channel)) || '';
  } catch {
    return '';
  }
}

function writeSession(channel: ChannelId, value: string) {
  try {
    localStorage.setItem(sessionKey(channel), value);
  } catch {
    /* ignore */
  }
}

function newSocialSession(channel: 'messenger' | 'instagram') {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now()}${Math.random().toString(16).slice(2, 10)}`;
  return `web-${channel}-${id}`;
}

export default function ChatOrderPage() {
  const router = useRouter();
  const channels = useOrderChannels();
  const enabled = enabledOrderChannels(channels);
  const requested = typeof router.query.channel === 'string' ? router.query.channel : '';
  const activeId = (CHANNELS.find((item) => item.id === requested)?.id ||
    enabled[0]?.[0] ||
    'whatsapp') as ChannelId;
  const active = CHANNELS.find((item) => item.id === activeId) || CHANNELS[0];
  const publicChannel =
    active.id === 'facebook' ? channels?.facebook : active.id === 'instagram' ? channels?.instagram : channels?.whatsapp;

  const [phone, setPhone] = useState('');
  const [from, setFrom] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'you' | 'store'; text: string }>>([]);
  const scroller = useRef<HTMLDivElement>(null);

  const ready = Boolean(from);

  useEffect(() => {
    if (!router.isReady) return;
    setMessages([]);
    setError('');
    setDraft('');
    if (active.id === 'whatsapp') {
      const saved = readSession('whatsapp');
      setFrom(saved);
      setPhone(saved);
      return;
    }
    const saved = readSession(active.id);
    if (saved) {
      setFrom(saved);
      return;
    }
    const created = newSocialSession(active.api === 'instagram' ? 'instagram' : 'messenger');
    writeSession(active.id, created);
    setFrom(created);
  }, [active.api, active.id, router.isReady]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages, busy]);

  const send = async (text: string, sender = from) => {
    const body = text.trim();
    if (!body || !sender || busy) return;
    setBusy(true);
    setError('');
    setMessages((prev) => [...prev, { role: 'you', text: body }]);
    setDraft('');
    try {
      const result = await storeSettingsService.sendOrderChat(active.api, sender, body);
      const replies = result.replies?.length ? result.replies : ['The store did not reply. Send HELP to try again.'];
      setMessages((prev) => [...prev, ...replies.map((reply) => ({ role: 'store' as const, text: reply }))]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not send that message.'));
    } finally {
      setBusy(false);
    }
  };

  const startWhatsApp = async (event: FormEvent) => {
    event.preventDefault();
    const digits = phone.replace(/\D/g, '');
    const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
    if (local.length !== 10) {
      setError('Enter a 10-digit Indian mobile number.');
      return;
    }
    const e164 = `+91${local}`;
    writeSession('whatsapp', e164);
    setFrom(e164);
    setPhone(e164);
    await send('HELP', e164);
  };

  const startSocial = async () => {
    if (!from) return;
    await send('HELP', from);
  };

  const channelTabs = useMemo(
    () => CHANNELS.filter((item) => enabled.some(([id]) => id === item.id)),
    [enabled]
  );

  return (
    <div className="annviya-brand av-order-page">
      <SEO
        title="Order Annviya rice on WhatsApp, Facebook, or Instagram"
        description="Order Annviya rice on WhatsApp, Facebook, or Instagram. Send HELP, pick a pack, and confirm cash on delivery at the same prices as the shop."
      />
      <header className="av-header">
        <div className="av-header-inner">
          <Link href="/" className="av-logo">
            <AnnviyaLotus className="av-logo-mark" />
            <span className="av-logo-name">Annviya</span>
          </Link>
          <div className="av-header-actions av-header-actions-always">
            <Link href="/products" className="av-shop-link">
              Shop
            </Link>
          </div>
        </div>
      </header>

      <main className="av-order-chat">
        <p className="av-deepgold">Chat order</p>
        <h1>Order on WhatsApp, Facebook, or Instagram</h1>
        <p className="av-body">
          Pick a channel, message HELP, then reply with a rice name. Checkout is cash on delivery at shop prices.
        </p>

        {channelTabs.length > 0 ? (
          <div className="av-order-tabs" role="tablist" aria-label="Order channel">
            {channelTabs.map((item) => (
              <Link
                key={item.id}
                href={`/order?channel=${item.id}`}
                className={item.id === active.id ? 'is-active' : undefined}
                role="tab"
                aria-selected={item.id === active.id}
              >
                <MarketplaceLogo id={item.id} />
                {item.label}
              </Link>
            ))}
          </div>
        ) : (
          <p className="av-body">Chat ordering is not enabled for this store yet.</p>
        )}

        {publicChannel?.href ? (
          <a className="av-order-app" href={publicChannel.href} target="_blank" rel="noreferrer">
            <MarketplaceLogo id={active.id} />
            Open in {publicChannel.label}
          </a>
        ) : null}

        {active.id === 'whatsapp' && !ready ? (
          <form className="av-order-start" onSubmit={(event) => void startWhatsApp(event)}>
            <label>
              Your WhatsApp mobile
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                autoComplete="tel"
                placeholder="9876543210"
              />
            </label>
            <button type="submit" disabled={busy}>
              Start WhatsApp order
            </button>
          </form>
        ) : null}

        {ready && messages.length === 0 ? (
          <button
            type="button"
            className="av-order-start-btn"
            onClick={() => void (active.id === 'whatsapp' ? send('HELP') : startSocial())}
            disabled={busy || !from}
          >
            Start {active.label} order
          </button>
        ) : null}

        {ready && messages.length > 0 ? (
          <div className="av-chat">
            <div className="av-chat-log" ref={scroller}>
              {messages.map((message, index) => (
                <p key={`${message.role}-${index}`} className={message.role === 'you' ? 'is-you' : 'is-store'}>
                  {message.text}
                </p>
              ))}
              {busy ? <p className="is-store">…</p> : null}
            </div>
            <form
              className="av-chat-compose"
              onSubmit={(event) => {
                event.preventDefault();
                void send(draft);
              }}
            >
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="HELP, rice name, CART, CHECKOUT"
                aria-label="Order message"
              />
              <button type="submit" disabled={busy || !draft.trim()}>
                Send
              </button>
            </form>
          </div>
        ) : null}

        {error ? <p className="av-order-error">{error}</p> : null}
      </main>
    </div>
  );
}
