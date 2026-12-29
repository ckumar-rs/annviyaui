import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import type { StorefrontSettings } from '@/services/storeSettingsService';

type Props = {
  settings: Pick<
    StorefrontSettings,
    | 'helpComposerHeadline'
    | 'helpComposerPlaceholder'
    | 'helpComposerCamera'
    | 'helpComposerMic'
  >;
  className?: string;
  /** When true, omit the large headline (e.g. page already has one). */
  hideHeadline?: boolean;
  /**
   * When the headline is shown, make the composer body expandable.
   * Defaults to true. Pass false to always show the input.
   */
  collapsible?: boolean;
  /** Initial open state when collapsible (default: true). */
  defaultOpen?: boolean;
};

const PHOTO_STORAGE_KEY = 'helpComposerPhotoDataUrl';
const MESSAGE_STORAGE_KEY = 'helpComposerPrefillMessage';
const OPEN_STORAGE_KEY = 'helpComposerPanelOpen';

export function HelpComposer({
  settings,
  className = '',
  hideHeadline = false,
  collapsible = true,
  defaultOpen = true,
}: Props) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const canCollapse = collapsible && !hideHeadline;

  useEffect(() => {
    if (!canCollapse || typeof window === 'undefined') return;
    try {
      const stored = sessionStorage.getItem(OPEN_STORAGE_KEY);
      if (stored === '0') setOpen(false);
      else if (stored === '1') setOpen(true);
    } catch {
      /* private mode */
    }
  }, [canCollapse]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const setPanelOpen = (next: boolean) => {
    setOpen(next);
    if (!next) {
      recognitionRef.current?.stop();
      setListening(false);
    }
    try {
      sessionStorage.setItem(OPEN_STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* private mode */
    }
  };

  const canSend = text.trim().length > 0 || !!photoDataUrl;

  const handleSend = () => {
    if (!canSend) return;
    const trimmed = text.trim();

    if (photoDataUrl) {
      try {
        sessionStorage.setItem(PHOTO_STORAGE_KEY, photoDataUrl);
        sessionStorage.setItem(
          MESSAGE_STORAGE_KEY,
          trimmed || 'I attached a photo — please help me find what I need.'
        );
      } catch {
        /* quota / private mode */
      }
      void router.push('/contact?from=help-composer');
      return;
    }

    void router.push(`/products?search=${encodeURIComponent(trimmed)}`);
  };

  const handleCamera = () => {
    fileRef.current?.click();
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleMic = () => {
    setMicError(null);
    const SpeechRecognitionCtor =
      typeof window !== 'undefined'
        ? (window as unknown as {
            SpeechRecognition?: new () => SpeechRecognitionLike;
            webkitSpeechRecognition?: new () => SpeechRecognitionLike;
          }).SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
            .webkitSpeechRecognition
        : undefined;

    if (!SpeechRecognitionCtor) {
      setMicError('Voice input is not supported in this browser.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US';
    recognition.onresult = (event: { results: ArrayLike<{ 0: { transcript: string } }> }) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setText((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setMicError('Could not capture voice. Check microphone permission.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const body = (
    <>
      <div className="relative rounded-3xl border border-teal-200/80 bg-white shadow-sm">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          rows={3}
          placeholder={settings.helpComposerPlaceholder}
          className="w-full resize-none rounded-3xl border-0 bg-transparent px-5 pb-14 pt-4 text-base text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0"
          aria-label={settings.helpComposerPlaceholder}
          tabIndex={canCollapse && !open ? -1 : undefined}
        />

        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          {settings.helpComposerCamera && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={onFileChange}
              />
              <button
                type="button"
                onClick={handleCamera}
                className="touch-manipulation flex h-10 w-10 items-center justify-center rounded-full border border-teal-300 text-teal-700 transition hover:bg-teal-50"
                aria-label="Attach a photo"
                tabIndex={canCollapse && !open ? -1 : undefined}
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.75}
                    d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.75}
                    d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </button>
            </>
          )}
          {settings.helpComposerMic && (
            <button
              type="button"
              onClick={toggleMic}
              className={`touch-manipulation flex h-10 w-10 items-center justify-center rounded-full border transition ${
                listening
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-teal-300 text-teal-700 hover:bg-teal-50'
              }`}
              aria-label={listening ? 'Stop listening' : 'Voice input'}
              aria-pressed={listening}
              tabIndex={canCollapse && !open ? -1 : undefined}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"
                />
              </svg>
            </button>
          )}
          {photoDataUrl && (
            <button
              type="button"
              onClick={() => setPhotoDataUrl(null)}
              className="touch-manipulation relative h-10 w-10 overflow-hidden rounded-full border border-teal-300"
              aria-label="Remove attached photo"
              tabIndex={canCollapse && !open ? -1 : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoDataUrl} alt="" className="h-full w-full object-cover" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={!canSend}
          className={`absolute bottom-3 right-3 touch-manipulation flex h-11 w-11 items-center justify-center rounded-full transition ${
            canSend
              ? 'bg-teal-700 text-white shadow-md hover:bg-teal-800'
              : 'bg-slate-100 text-slate-400'
          }`}
          aria-label="Send"
          tabIndex={canCollapse && !open ? -1 : undefined}
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </button>
      </div>
      {micError && <p className="mt-2 text-sm text-amber-700">{micError}</p>}
    </>
  );

  if (!canCollapse) {
    return (
      <div className={className}>
        {!hideHeadline && (
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {settings.helpComposerHeadline}
          </h2>
        )}
        <div className={hideHeadline ? '' : 'mt-4'}>{body}</div>
      </div>
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setPanelOpen(!open)}
        className="group flex w-full touch-manipulation items-center justify-between gap-3 rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 focus-visible:ring-offset-2"
        aria-expanded={open}
        aria-controls="help-composer-panel"
      >
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {settings.helpComposerHeadline}
        </h2>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-teal-200 bg-white text-teal-800 shadow-sm transition duration-300 ease-out group-hover:border-teal-300 group-hover:bg-teal-50 ${
            open ? 'rotate-180' : 'rotate-0'
          }`}
          aria-hidden
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </button>

      <div
        id="help-composer-panel"
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
        aria-hidden={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-4">{body}</div>
        </div>
      </div>
    </div>
  );
}

export const helpComposerStorage = {
  PHOTO_KEY: PHOTO_STORAGE_KEY,
  MESSAGE_KEY: MESSAGE_STORAGE_KEY,
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};
