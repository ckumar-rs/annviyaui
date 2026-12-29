import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeVoiceSearchQuery } from '@/lib/normalizeVoiceSearchQuery';

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: {
    resultIndex: number;
    results: ArrayLike<{ isFinal?: boolean; 0: { transcript: string } }>;
  }) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}

export type VoiceSearchHandlers = {
  onFinalQuery: (query: string, meta: { rawTranscript: string }) => void;
  onInterim?: (text: string) => void;
};

export function useVoiceSearch({ onFinalQuery, onInterim }: VoiceSearchHandlers) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const handlersRef = useRef({ onFinalQuery, onInterim });

  useEffect(() => {
    handlersRef.current = { onFinalQuery, onInterim };
  }, [onFinalQuery, onInterim]);

  useEffect(() => {
    setSupported(!!getSpeechRecognitionCtor());
    return () => {
      try {
        recognitionRef.current?.abort?.();
        recognitionRef.current?.stop();
      } catch {
        /* ignore */
      }
    };
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  }, []);

  const start = useCallback(() => {
    setError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError('Voice search is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (listening) {
      stop();
      return;
    }

    try {
      recognitionRef.current?.abort?.();
    } catch {
      /* ignore */
    }

    const recognition = new Ctor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang =
      typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US';

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i]?.[0]?.transcript || '';
        if (event.results[i]?.isFinal) finalText += piece;
        else interim += piece;
      }

      if (interim) handlersRef.current.onInterim?.(interim);

      if (finalText.trim()) {
        setProcessing(true);
        const raw = finalText.trim();
        const query = normalizeVoiceSearchQuery(raw);
        handlersRef.current.onInterim?.(query);
        window.setTimeout(() => {
          handlersRef.current.onFinalQuery(query, { rawTranscript: raw });
          setProcessing(false);
        }, 180);
      }
    };

    recognition.onerror = (event) => {
      setListening(false);
      setProcessing(false);
      const code = event?.error;
      if (code === 'aborted' || code === 'no-speech') {
        if (code === 'no-speech') setError('Didn’t catch that — try again.');
        return;
      }
      if (code === 'not-allowed') {
        setError('Microphone permission blocked. Allow mic access and retry.');
        return;
      }
      setError('Could not capture voice. Check microphone permission.');
    };

    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setError('Could not start voice search.');
    }
  }, [listening, stop]);

  const toggle = useCallback(() => {
    if (listening) stop();
    else start();
  }, [listening, start, stop]);

  return {
    supported,
    listening,
    processing,
    error,
    clearError: () => setError(null),
    start,
    stop,
    toggle,
  };
}
