import { useCallback, useEffect, useRef, useState } from 'react';
import { INDIAN_SPEECH_LANGUAGES } from '../constants';
import type { SpeechLocale } from '../types';
import { getLocaleMessages, findEnglishSpeechMatch } from '../utils/i18n';
import {
  convertHinglishToDevanagari,
  hasIndicScript,
  transliterateIndicToLatin,
} from '../utils/indianTransliterate';

const LANG_STORAGE_KEY = 'arthavoice_lang_v1';

function loadSavedSpeechLocale(): SpeechLocale {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && INDIAN_SPEECH_LANGUAGES.some((item) => item.code === saved)) {
      return saved as SpeechLocale;
    }
  } catch {
    // ignore storage access issues
  }
  return 'hi-IN';
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface SpeechSegment {
  id: string;
  text: string;
}

export interface UseVoiceEngineOptions {
  onFinalTranscript: (transcript: string, avgAmbientRms: number, alternatives?: string[]) => void;
  onLowClarity?: () => void;
}

const DEFAULT_BARS = new Array<number>(20).fill(0.12);

function isMobileBrowser(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  );
}

function isAndroidBrowser(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
}

function splitSpeechIntoChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const rawSentences = cleaned.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  let buf = '';
  for (const s of rawSentences) {
    if (!buf) {
      buf = s;
    } else if (buf.length + 1 + s.length <= 150) {
      buf = `${buf} ${s}`;
    } else {
      chunks.push(buf);
      buf = s;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function useVoiceEngine({ onFinalTranscript, onLowClarity }: UseVoiceEngineOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [waveformBars, setWaveformBars] = useState<number[]>(DEFAULT_BARS);
  const [micError, setMicError] = useState<string | null>(null);
  const [noiseLevel, setNoiseLevel] = useState<'quiet' | 'moderate' | 'loud'>('quiet');
  const [recognitionLang, setRecognitionLangState] = useState<SpeechLocale>(() => loadSavedSpeechLocale());
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isAssistantMuted, setIsAssistantMuted] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>(() =>
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis.getVoices()
      : [],
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      setAvailableVoices(window.speechSynthesis.getVoices());
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, []);

  const setRecognitionLang = useCallback((lang: SpeechLocale) => {
    lastLangOverrideRef.current = undefined;
    setRecognitionLangState(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, []);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const rmsSamplesRef = useRef<number[]>([]);
  const gotFinalRef = useRef(false);
  const manualStopRef = useRef(false);
  const latestTranscriptRef = useRef('');
  const sequenceCancelledRef = useRef(false);
  const isMicMutedRef = useRef(false);
  const isAssistantMutedRef = useRef(false);
  const pendingAutoplaySpeechRef = useRef<string | null>(null);
  const lastLangOverrideRef = useRef<SpeechLocale | undefined>(undefined);
  const startDelayTimerRef = useRef<number | null>(null);
  const speakDelayTimerRef = useRef<number | null>(null);
  const listenAfterTimerRef = useRef<number | null>(null);
  const speakSafetyTimerRef = useRef<number | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakSeqRef = useRef(0);
  const listenLaunchSeqRef = useRef(0);

  const onFinalRef = useRef(onFinalTranscript);
  const onLowClarityRef = useRef(onLowClarity);
  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
    onLowClarityRef.current = onLowClarity;
    isMicMutedRef.current = isMicMuted;
    isAssistantMutedRef.current = isAssistantMuted;
  }, [onFinalTranscript, onLowClarity, isMicMuted, isAssistantMuted]);

  const speechSupported = typeof window !== 'undefined' && getSpeechRecognitionCtor() !== null;
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopAudioMonitor = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setWaveformBars(DEFAULT_BARS);
  }, []);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    listenLaunchSeqRef.current += 1;
    if (startDelayTimerRef.current !== null) {
      window.clearTimeout(startDelayTimerRef.current);
      startDelayTimerRef.current = null;
    }
    if (recognitionRef.current) {
      const prev = recognitionRef.current;
      recognitionRef.current = null;
      try {
        prev.stop();
      } catch {
        // ignore if already stopped
      }
    }
    stopAudioMonitor();
    setIsListening(false);
  }, [stopAudioMonitor]);

  const stopSpeaking = useCallback(() => {
    sequenceCancelledRef.current = true;
    speakSeqRef.current += 1;
    if (speakDelayTimerRef.current !== null) {
      window.clearTimeout(speakDelayTimerRef.current);
      speakDelayTimerRef.current = null;
    }
    if (listenAfterTimerRef.current !== null) {
      window.clearTimeout(listenAfterTimerRef.current);
      listenAfterTimerRef.current = null;
    }
    if (speakSafetyTimerRef.current !== null) {
      window.clearTimeout(speakSafetyTimerRef.current);
      speakSafetyTimerRef.current = null;
    }
    activeUtteranceRef.current = null;
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [ttsSupported]);

  const startFallbackWaveform = useCallback(() => {
    let phase = 0;
    const tick = () => {
      phase += 0.25;
      const bars = Array.from({ length: 20 }, (_, i) =>
        0.18 + 0.35 * Math.abs(Math.sin(phase + i * 0.45)),
      );
      setWaveformBars(bars);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startAudioMonitor = useCallback(async () => {
    // On mobile phones (Android/iOS), opening a concurrent getUserMedia stream locks
    // the hardware microphone exclusively and prevents SpeechRecognition from capturing audio.
    if (isMobileBrowser() || !navigator.mediaDevices?.getUserMedia) {
      startFallbackWaveform();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);
      rmsSamplesRef.current = [];

      const update = () => {
        if (!audioCtxRef.current) return;
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        rmsSamplesRef.current.push(rms);
        if (rmsSamplesRef.current.length > 120) {
          rmsSamplesRef.current.shift();
        }

        if (rms > 0.22) setNoiseLevel('loud');
        else if (rms > 0.08) setNoiseLevel('moderate');
        else setNoiseLevel('quiet');

        const bars: number[] = [];
        const step = Math.max(1, Math.floor(freqData.length / 20));
        for (let i = 0; i < 20; i++) {
          const val = freqData[Math.min(freqData.length - 1, i * step)] / 255;
          bars.push(Math.max(0.12, Math.min(1, val * 1.35)));
        }
        setWaveformBars(bars);
        rafRef.current = requestAnimationFrame(update);
      };

      rafRef.current = requestAnimationFrame(update);
    } catch {
      startFallbackWaveform();
    }
  }, [startFallbackWaveform]);

  const startListening = useCallback((langOverride?: SpeechLocale) => {
    if (isMicMutedRef.current) {
      return;
    }
    lastLangOverrideRef.current = langOverride;
    pendingAutoplaySpeechRef.current = null;
    setMicError(null);

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        'Live voice mic is unavailable in this browser. Open in Google Chrome / Safari (not an in-app browser) or use the text box below.',
      );
      return;
    }

    if (startDelayTimerRef.current !== null) {
      window.clearTimeout(startDelayTimerRef.current);
      startDelayTimerRef.current = null;
    }

    const wasSpeaking = Boolean(
      ttsSupported && (window.speechSynthesis.speaking || window.speechSynthesis.pending),
    );
    stopSpeaking();

    const hadPrevRecognition = Boolean(recognitionRef.current);
    if (recognitionRef.current) {
      const prev = recognitionRef.current;
      recognitionRef.current = null;
      try {
        prev.abort();
      } catch {
        // ignore
      }
    }

    gotFinalRef.current = false;
    manualStopRef.current = false;
    latestTranscriptRef.current = '';
    setInterimTranscript('');

    const launchSeq = ++listenLaunchSeqRef.current;
    const primaryLang = langOverride ?? recognitionLang;
    const mobile = isMobileBrowser();
    const android = isAndroidBrowser();

    const beginRecognition = (
      activeLang: SpeechLocale,
      allowLangFallback: boolean,
      allowAudioRetry: boolean,
    ) => {
      if (isMicMutedRef.current || listenLaunchSeqRef.current !== launchSeq) {
        return;
      }

      const startedAt = Date.now();
      const recognition = new Ctor();
      recognition.lang = activeLang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 5;

      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return;
        let fullCombined = '';
        let hasFinal = false;
        const altPool: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const text = (res[0]?.transcript ?? '').trim();
          if (text) {
            if (!fullCombined) {
              fullCombined = text;
            } else if (text.toLowerCase().startsWith(fullCombined.toLowerCase())) {
              // Android Chrome often emits overlapping cumulative segments across event.results
              fullCombined = text;
            } else if (!fullCombined.toLowerCase().endsWith(text.toLowerCase())) {
              fullCombined = `${fullCombined} ${text}`;
            }
          }
          if (i >= event.resultIndex && res.isFinal) {
            hasFinal = true;
            for (let a = 0; a < res.length; a++) {
              const altText = (res[a]?.transcript ?? '').trim();
              if (altText && !altPool.includes(altText)) {
                altPool.push(altText);
              }
            }
          }
        }

        const trimmed = fullCombined.trim();
        if (trimmed) {
          latestTranscriptRef.current = trimmed;
          setInterimTranscript(trimmed);
        }

        if (hasFinal && trimmed) {
          gotFinalRef.current = true;
          recognitionRef.current = null;
          const samples = rmsSamplesRef.current;
          const avgRms = samples.length > 0 ? samples.reduce((a, b) => a + b, 0) / samples.length : 0.05;
          stopAudioMonitor();
          setIsListening(false);
          onFinalRef.current(trimmed, avgRms, altPool.length > 0 ? altPool : [trimmed]);
        }
      };

      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition) return;
        const pending = latestTranscriptRef.current.trim();
        if (!gotFinalRef.current && pending) {
          gotFinalRef.current = true;
          recognitionRef.current = null;
          stopAudioMonitor();
          setIsListening(false);
          onFinalRef.current(pending, 0.05, [pending]);
          return;
        }

        // Only auto-fallback when a regional pack (e.g. gu-IN/ta-IN) isn't supported;
        // never silently swap hi-IN <-> en-IN so the user's selected language stays predictable.
        if (
          allowLangFallback &&
          event.error === 'language-not-supported' &&
          activeLang !== 'hi-IN' &&
          activeLang !== 'en-IN'
        ) {
          const fallbackLang: SpeechLocale = 'hi-IN';
          recognitionRef.current = null;
          startDelayTimerRef.current = window.setTimeout(() => {
            startDelayTimerRef.current = null;
            beginRecognition(fallbackLang, false, allowAudioRetry);
          }, 120);
          return;
        }

        // Android AudioManager often needs a brief release window right after TTS stops before opening mic.
        if (
          allowAudioRetry &&
          mobile &&
          !manualStopRef.current &&
          (event.error === 'audio-capture' || event.error === 'aborted')
        ) {
          recognitionRef.current = null;
          startDelayTimerRef.current = window.setTimeout(() => {
            startDelayTimerRef.current = null;
            beginRecognition(activeLang, allowLangFallback, false);
          }, 220);
          return;
        }

        gotFinalRef.current = true; // prevent onend from double-firing onLowClarity
        recognitionRef.current = null;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicError(
            'Microphone permission denied. Enable Microphone in phone browser site settings, or open in Chrome/Safari.',
          );
        } else if (event.error === 'network') {
          setMicError('Phone voice recognition needs active internet connection. Check your network and try again.');
        } else if (event.error === 'language-not-supported') {
          setMicError('Selected voice language is not supported on this phone mic. Switch Mic Language to Hindi or English.');
        } else if (event.error === 'no-speech' || event.error === 'audio-capture') {
          onLowClarityRef.current?.();
        } else if (event.error !== 'aborted') {
          setMicError(`Voice capture paused (${event.error}). Tap Mic to try again or type below.`);
        }
        stopAudioMonitor();
        setIsListening(false);
      };

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        if (!gotFinalRef.current && !manualStopRef.current && !isMicMutedRef.current) {
          const pending = latestTranscriptRef.current.trim();
          if (pending) {
            // Android Chrome often ends SpeechRecognition before flipping isFinal=true; commit captured text cleanly.
            gotFinalRef.current = true;
            stopAudioMonitor();
            setIsListening(false);
            onFinalRef.current(pending, 0.05);
            return;
          }
          // If mobile closed immediately (<500ms) right after TTS cancel/start race, silently retry once.
          if (mobile && allowAudioRetry && Date.now() - startedAt < 500) {
            startDelayTimerRef.current = window.setTimeout(() => {
              startDelayTimerRef.current = null;
              beginRecognition(activeLang, allowLangFallback, false);
            }, 240);
            return;
          }
          stopAudioMonitor();
          setIsListening(false);
          onLowClarityRef.current?.();
          return;
        }
        stopAudioMonitor();
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);

      try {
        // Start recognition before optional audio monitoring so mobile mic hardware is never double-locked.
        recognition.start();
        void startAudioMonitor();
      } catch {
        recognitionRef.current = null;
        stopAudioMonitor();
        setIsListening(false);
        setMicError('Could not start microphone. Allow mic access or tap Mic again.');
      }
    };

    // Wait briefly on Android when TTS or an earlier recognizer was torn down (iOS Safari starts synchronously inside the tap).
    if (android && (wasSpeaking || hadPrevRecognition)) {
      setIsListening(true);
      startDelayTimerRef.current = window.setTimeout(() => {
        startDelayTimerRef.current = null;
        beginRecognition(primaryLang, true, true);
      }, 180);
      return;
    }

    beginRecognition(primaryLang, true, true);
  }, [recognitionLang, startAudioMonitor, stopAudioMonitor, stopSpeaking, ttsSupported]);

  const getMatchedNativeVoice = useCallback(
    (voices: SpeechSynthesisVoice[], langOverride?: SpeechLocale): SpeechSynthesisVoice | null => {
      if (!voices.length) return null;
      const preferredCode = (langOverride ?? recognitionLang).toLowerCase();
      const preferredPrefix = preferredCode.split('-')[0];
      const exactMatches = voices.filter((v) => v.lang.toLowerCase() === preferredCode);
      const prefixMatches = voices.filter((v) => v.lang.toLowerCase().startsWith(preferredPrefix));
      const pool = exactMatches.length > 0 ? exactMatches : prefixMatches;
      if (pool.length === 0) return null;
      return (
        pool.find((v) => /google|natural|swara|neerja|heera/i.test(v.name)) ||
        pool[0]
      );
    },
    [recognitionLang],
  );

  const matchedNativeVoice = getMatchedNativeVoice(availableVoices);
  const hasNativeVoice = Boolean(matchedNativeVoice);
  const nativeVoiceName = matchedNativeVoice?.name ?? null;

  const prepareUtterance = useCallback(
    (rawText: string, langOverride?: SpeechLocale): SpeechSynthesisUtterance => {
      const targetLang = langOverride ?? recognitionLang;
      const voices = ttsSupported ? window.speechSynthesis.getVoices() : [];
      const activeList = voices.length > 0 ? voices : availableVoices;
      const nativeVoice = getMatchedNativeVoice(activeList, targetLang);

      if (nativeVoice) {
        // For hi-IN native Hindi voice (e.g. Google हिन्दी), convert any Latin/Hinglish tokens
        // (even in mixed Devanagari+Hinglish sentences like "शॉपिंग, 2000 rupaye") into Devanagari
        // so it never spells `R-U-P-A-Y-E` or `B-O-L-E-I-N` letter-by-letter.
        // For en-IN native English voice, sanitize any stray Hinglish words into clean English.
        const cleaned = rawText.replace(/\bcashflow\b/gi, 'cash flow');
        const speechText =
          targetLang === 'hi-IN'
            ? convertHinglishToDevanagari(cleaned)
            : targetLang === 'en-IN'
              ? findEnglishSpeechMatch(cleaned)
              : cleaned;
        const utt = new SpeechSynthesisUtterance(speechText);
        utt.voice = nativeVoice;
        utt.lang = nativeVoice.lang;
        return utt;
      }

      // If no native voice matches the selected language (e.g. Windows PC with only Microsoft David en-US),
      // check whether ANY Indian voice (`hi-IN` or `en-IN`) is available; otherwise speak clean English!
      const indianFallback =
        activeList.find((v) => v.lang.toLowerCase() === 'en-in') ||
        activeList.find((v) => v.lang.toLowerCase() === 'hi-in') ||
        activeList.find((v) => v.lang.toLowerCase().startsWith('hi'));

      const englishVoice =
        indianFallback ||
        activeList.find((v) => v.lang.toLowerCase().startsWith('en')) ||
        activeList[0] ||
        null;

      let spokenText: string;
      if (!indianFallback || !englishVoice || englishVoice.lang.toLowerCase().startsWith('en')) {
        // Pure English / non-Indian OS voice: avoid letter-by-letter Hinglish spelling (e.g. K-H-A-R-C-H)
        // except keep regional phonetic pronunciation only when an Indian `hi-IN` voice is speaking non-hi locale.
        spokenText = findEnglishSpeechMatch(rawText);
      } else if (hasIndicScript(rawText)) {
        spokenText = transliterateIndicToLatin(rawText);
      } else {
        spokenText = convertHinglishToDevanagari(rawText.replace(/\bcashflow\b/gi, 'cash flow'));
      }

      const utt = new SpeechSynthesisUtterance(spokenText);
      if (englishVoice) {
        utt.voice = englishVoice;
        utt.lang = englishVoice.lang;
      } else {
        utt.lang = getLocaleMessages(targetLang) ? 'en-IN' : 'en-US';
      }
      return utt;
    },
    [availableVoices, getMatchedNativeVoice, recognitionLang, ttsSupported],
  );

  const speak = useCallback(
    (
      text: string,
      options?: {
        listenAfter?: boolean;
        listenLang?: SpeechLocale;
        ttsLang?: SpeechLocale;
        onDone?: () => void;
      },
    ) => {
      if (isAssistantMutedRef.current) {
        options?.onDone?.();
        return;
      }
      if (!ttsSupported || !text.trim()) {
        options?.onDone?.();
        if (options?.listenAfter && speechSupported && !isMicMutedRef.current) {
          startListening(options.listenLang ?? lastLangOverrideRef.current);
        }
        return;
      }

      // Pause recognition while TTS speaks to avoid echo
      listenLaunchSeqRef.current += 1;
      pendingAutoplaySpeechRef.current = null;
      if (startDelayTimerRef.current !== null) {
        window.clearTimeout(startDelayTimerRef.current);
        startDelayTimerRef.current = null;
      }
      if (speakDelayTimerRef.current !== null) {
        window.clearTimeout(speakDelayTimerRef.current);
        speakDelayTimerRef.current = null;
      }
      if (listenAfterTimerRef.current !== null) {
        window.clearTimeout(listenAfterTimerRef.current);
        listenAfterTimerRef.current = null;
      }
      if (speakSafetyTimerRef.current !== null) {
        window.clearTimeout(speakSafetyTimerRef.current);
        speakSafetyTimerRef.current = null;
      }
      if (recognitionRef.current) {
        const prev = recognitionRef.current;
        recognitionRef.current = null;
        manualStopRef.current = true;
        try {
          prev.abort();
        } catch {
          // ignore
        }
        stopAudioMonitor();
        setIsListening(false);
      }

      const wasTtsActive = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      const mySpeakSeq = ++speakSeqRef.current;
      sequenceCancelledRef.current = false;
      activeUtteranceRef.current = null;
      window.speechSynthesis.cancel();

      const speakNow = () => {
        if (
          sequenceCancelledRef.current ||
          isAssistantMutedRef.current ||
          speakSeqRef.current !== mySpeakSeq
        ) {
          return;
        }

        const chunks = splitSpeechIntoChunks(text);
        if (chunks.length === 0) {
          options?.onDone?.();
          return;
        }

        setIsSpeaking(true);
        let settled = false;
        const finishAll = () => {
          if (settled || speakSeqRef.current !== mySpeakSeq) return;
          settled = true;
          activeUtteranceRef.current = null;
          if (speakSafetyTimerRef.current !== null) {
            window.clearTimeout(speakSafetyTimerRef.current);
            speakSafetyTimerRef.current = null;
          }
          setIsSpeaking(false);
          options?.onDone?.();
          if (
            options?.listenAfter &&
            !sequenceCancelledRef.current &&
            !isAssistantMutedRef.current &&
            !isMicMutedRef.current &&
            speechSupported
          ) {
            listenAfterTimerRef.current = window.setTimeout(() => {
              listenAfterTimerRef.current = null;
              if (
                speakSeqRef.current === mySpeakSeq &&
                !isMicMutedRef.current &&
                !isAssistantMutedRef.current
              ) {
                startListening(options.listenLang ?? lastLangOverrideRef.current);
              }
            }, isMobileBrowser() ? 260 : 160);
          }
        };

        let chunkIdx = 0;
        const speakNextChunk = () => {
          if (
            settled ||
            sequenceCancelledRef.current ||
            isAssistantMutedRef.current ||
            speakSeqRef.current !== mySpeakSeq
          ) {
            return;
          }
          if (chunkIdx >= chunks.length) {
            pendingAutoplaySpeechRef.current = null;
            finishAll();
            return;
          }

          const chunkText = chunks[chunkIdx];
          const utterance = prepareUtterance(chunkText, options?.ttsLang);
          utterance.rate = 0.98;
          utterance.pitch = 1.0;
          // Retain utterance reference so mobile V8 GC cannot drop onend mid-speech
          activeUtteranceRef.current = utterance;

          let chunkSettled = false;
          const advanceChunk = () => {
            if (chunkSettled || speakSeqRef.current !== mySpeakSeq) return;
            chunkSettled = true;
            if (speakSafetyTimerRef.current !== null) {
              window.clearTimeout(speakSafetyTimerRef.current);
              speakSafetyTimerRef.current = null;
            }
            chunkIdx += 1;
            speakNextChunk();
          };

          utterance.onend = () => {
            pendingAutoplaySpeechRef.current = null;
            advanceChunk();
          };
          utterance.onerror = (ev) => {
            if (ev.error === 'not-allowed' && !isAssistantMutedRef.current) {
              pendingAutoplaySpeechRef.current = text;
            }
            if (chunkIdx === chunks.length - 1 || ev.error === 'not-allowed') {
              finishAll();
            } else {
              advanceChunk();
            }
          };

          window.speechSynthesis.speak(utterance);

          // Hard watchdog per chunk so hung mobile TTS never blocks isSpeaking or listenAfter
          const estimatedMs = Math.min(14000, Math.max(2500, chunkText.length * 85));
          speakSafetyTimerRef.current = window.setTimeout(() => {
            if (!chunkSettled && speakSeqRef.current === mySpeakSeq) {
              advanceChunk();
            }
          }, estimatedMs + 2500);
        };

        speakNextChunk();
      };

      const launchSpeak = () => {
        if (isAndroidBrowser() && wasTtsActive) {
          // Android TextToSpeech drops queued speak() if called synchronously on the same frame as cancel()
          speakDelayTimerRef.current = window.setTimeout(() => {
            speakDelayTimerRef.current = null;
            speakNow();
          }, 75);
        } else {
          speakNow();
        }
      };

      // Chrome often returns [] from getVoices() right after page load until `voiceschanged` fires
      if (window.speechSynthesis.getVoices().length === 0) {
        let fired = false;
        const runOnce = () => {
          if (fired) return;
          fired = true;
          window.speechSynthesis.removeEventListener?.('voiceschanged', runOnce);
          launchSpeak();
        };
        window.speechSynthesis.addEventListener?.('voiceschanged', runOnce);
        window.setTimeout(runOnce, 600);
        return;
      }

      launchSpeak();
    },
    [prepareUtterance, speechSupported, startListening, stopAudioMonitor, ttsSupported],
  );

  const speakSequence = useCallback(
    (
      segments: SpeechSegment[],
      onSegmentActive: (segmentId: string | null) => void,
      onComplete?: () => void,
    ) => {
      if (!segments.length || isAssistantMutedRef.current) {
        onSegmentActive(null);
        onComplete?.();
        return;
      }

      stopSpeaking();
      sequenceCancelledRef.current = false;

      if (!ttsSupported) {
        // Visual step-through fallback when SpeechSynthesis is unavailable
        let idx = 0;
        setIsSpeaking(true);
        const step = () => {
          if (sequenceCancelledRef.current || idx >= segments.length) {
            setIsSpeaking(false);
            onSegmentActive(null);
            onComplete?.();
            return;
          }
          onSegmentActive(segments[idx].id);
          idx++;
          window.setTimeout(step, 1600);
        };
        step();
        return;
      }

      let index = 0;
      setIsSpeaking(true);

      const speakNext = () => {
        if (sequenceCancelledRef.current || index >= segments.length) {
          activeUtteranceRef.current = null;
          setIsSpeaking(false);
          onSegmentActive(null);
          onComplete?.();
          return;
        }
        const seg = segments[index];
        onSegmentActive(seg.id);

        const utt = prepareUtterance(seg.text);
        utt.rate = 0.98;
        activeUtteranceRef.current = utt;

        let advanced = false;
        const advance = () => {
          if (advanced) return;
          advanced = true;
          if (speakSafetyTimerRef.current !== null) {
            window.clearTimeout(speakSafetyTimerRef.current);
            speakSafetyTimerRef.current = null;
          }
          index++;
          speakNext();
        };

        utt.onend = advance;
        utt.onerror = advance;
        window.speechSynthesis.speak(utt);

        const estMs = Math.min(14000, Math.max(2500, seg.text.length * 85));
        speakSafetyTimerRef.current = window.setTimeout(() => {
          if (!advanced) advance();
        }, estMs + 2500);
      };

      speakNext();
    },
    [prepareUtterance, stopSpeaking, ttsSupported],
  );

  const toggleMicMute = useCallback(() => {
    setIsMicMuted((prev) => {
      const next = !prev;
      isMicMutedRef.current = next;
      if (next) {
        stopListening();
      }
      return next;
    });
  }, [stopListening]);

  const toggleAssistantMute = useCallback(() => {
    setIsAssistantMuted((prev) => {
      const next = !prev;
      isAssistantMutedRef.current = next;
      if (next) {
        pendingAutoplaySpeechRef.current = null;
        stopSpeaking();
      }
      return next;
    });
  }, [stopSpeaking]);

  // Retry blocked autoplay greeting on first user interaction unless muted
  useEffect(() => {
    const resumeAutoplayGreeting = (ev: Event) => {
      const pending = pendingAutoplaySpeechRef.current;
      if (!pending || isAssistantMutedRef.current) return;
      const target = ev.target as HTMLElement | null;
      if (
        target?.closest('button, input, select, textarea, a, [data-mute-assistant="true"], [data-mic-control="true"]')
      ) {
        pendingAutoplaySpeechRef.current = null;
        return;
      }
      pendingAutoplaySpeechRef.current = null;
      speak(pending);
    };

    window.addEventListener('pointerdown', resumeAutoplayGreeting, { passive: true });
    window.addEventListener('keydown', resumeAutoplayGreeting, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', resumeAutoplayGreeting);
      window.removeEventListener('keydown', resumeAutoplayGreeting);
    };
  }, [speak]);

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    speechSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    isMicMuted,
    isAssistantMuted,
    toggleMicMute,
    toggleAssistantMute,
    interimTranscript,
    waveformBars,
    micError,
    noiseLevel,
    recognitionLang,
    hasNativeVoice,
    nativeVoiceName,
    setRecognitionLang,
    startListening,
    stopListening,
    speak,
    speakSequence,
    stopSpeaking,
  };
}
