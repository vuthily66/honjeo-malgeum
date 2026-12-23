import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Bot, Cctv, MapPinned, Mic, MicOff, SendHorizontal, Square, Volume2, VolumeX, X } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import type { Recommendation } from '../lib/recommend';
import { answerQuestion, answerWithoutWeather, type AssistantAction, type AssistantReply } from '../lib/assistant';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { formatTextForSpeech } from '../i18n/speech';

/* ───────── 브라우저 음성 인식 (Web Speech API) 최소 타입 ───────── */

interface RecognitionResultLike {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
}
interface RecognitionEventLike {
  readonly resultIndex: number;
  readonly results: ArrayLike<RecognitionResultLike>;
}
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionCtor = new () => RecognitionLike;

function recognitionCtor(): RecognitionCtor | undefined {
  const scope = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

const hasSynthesis = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** 화면 언어(BCP-47)에 맞는 음성: 정확히 같은 지역 → 같은 언어 순 */
function pickVoice(bcp47: string): SpeechSynthesisVoice | null {
  const norm = (value: string) => value.replace('_', '-').toLowerCase();
  const target = norm(bcp47);
  const base = target.split('-')[0];
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((voice) => norm(voice.lang) === target) ??
    voices.find((voice) => norm(voice.lang).split('-')[0] === base) ??
    null
  );
}

/* ───────── 컴포넌트 ───────── */

type ChatMessage = { id: number; role: 'user'; text: string } | { id: number; role: 'bot'; reply: AssistantReply };

interface ChatAssistantProps {
  /** 열림 상태는 바깥(모바일 하단 ‘AI 가이드’ 탭·데스크톱 버튼)이 함께 씁니다 */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 날씨를 받지 못했으면 null (CCTV·예보 질문만 답함) */
  snapshot: WeatherSnapshot | null;
  currentId: RegionId;
  plan: Recommendation | null;
  spotWeather: (spotId: string) => DerivedWeather | null;
  onOpenCctv: (regionId: RegionId) => void;
  onShowSpots: (regionId: RegionId) => void;
  /** 🌙 밤 여행 모드면 ‘오늘 밤’ 질문을 맨 앞 추천 질문으로 */
  nightTrip?: boolean;
  /** 홈 검색창에서 보낸 질문 (id가 바뀔 때마다 한 번 묻습니다) */
  question?: { id: number; text: string } | null;
}

export function ChatAssistant({
  open,
  onOpenChange: setOpen,
  snapshot,
  currentId,
  plan,
  spotWeather,
  onOpenCctv,
  onShowSpots,
  nightTrip = false,
  question = null,
}: ChatAssistantProps) {
  const { t, lang, bcp47, place } = useI18n();
  const panelId = useId();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const canListen = typeof window !== 'undefined' && recognitionCtor() !== undefined;
  const canSpeak = hasSynthesis();

  // 음성 목록은 비동기로 채워지므로 미리 한 번 불러 둡니다
  useEffect(() => {
    if (!canSpeak) return;
    window.speechSynthesis.getVoices();
    const warm = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener('voiceschanged', warm);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', warm);
  }, [canSpeak]);

  const stopSpeaking = useCallback(() => {
    if (hasSynthesis()) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
  }, []);

  // 언어를 바꾸면 진행 중인 듣기·읽기를 멈춥니다 (다음 동작부터 새 언어로)
  useEffect(() => {
    stopListening();
    stopSpeaking();
    setNotice(null);
  }, [lang, stopListening, stopSpeaking]);

  // 닫거나 화면을 떠날 때 정리
  useEffect(() => {
    if (open) return;
    stopListening();
    stopSpeaking();
  }, [open, stopListening, stopSpeaking]);
  useEffect(() => () => {
    recognitionRef.current?.abort();
    if (hasSynthesis()) window.speechSynthesis.cancel();
  }, []);

  // 새 메시지가 오면 맨 아래로
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, open]);

  // 데스크톱에서 열면 바로 입력할 수 있게 (휴대폰은 키보드가 대화를 가려서 자동 포커스 안 함)
  useEffect(() => {
    if (open && window.matchMedia('(min-width: 768px) and (pointer: fine)').matches) inputRef.current?.focus();
  }, [open]);

  // ESC로 닫기
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]')) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const speak = (text: string) => {
    if (!voiceOn || !canSpeak) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(formatTextForSpeech(text, lang));
    utterance.lang = bcp47;
    const voice = pickVoice(bcp47);
    if (voice) utterance.voice = voice;
    else if (synth.getVoices().length > 0) setNotice(t.chat.noVoice);
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    synth.speak(utterance);
  };

  const runAction = (action: AssistantAction) => {
    if (action.kind === 'cctv') {
      onOpenCctv(action.regionId);
      return;
    }
    onShowSpots(action.regionId);
    // 좁은 화면에서는 패널이 관광지 목록을 가리므로 닫아 줍니다
    if (window.matchMedia('(max-width: 767px)').matches) setOpen(false);
  };

  const ask = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const now = new Date();
    const answer =
      snapshot && plan
        ? answerQuestion(text, { snapshot, currentId, plan, spotWeather: (id) => spotWeather(id)!, now })
        : answerWithoutWeather(text, currentId, now);
    const userId = nextId.current++;
    const botId = nextId.current++;
    const waiting = answer instanceof Promise;
    const reply: AssistantReply = waiting ? { render: (m) => m.chat.answers.forecast.loading, actions: [] } : answer;
    setMessages((list) => [...list, { id: userId, role: 'user', text }, { id: botId, role: 'bot', reply }]);
    setInput('');
    setNotice(null);
    if (waiting) {
      void answer.then((done) => {
        setMessages((list) => list.map((message) => (message.id === botId ? { id: botId, role: 'bot', reply: done } : message)));
        speak(done.render(t, place));
      });
      return;
    }
    speak(reply.render(t, place));
    if (reply.autoAction) {
      const action = reply.autoAction;
      window.setTimeout(() => runAction(action), 450);
    }
  };

  // 홈 검색창 질문: 최신 ask 함수로 한 번만 보냄
  const askRef = useRef(ask);
  useEffect(() => {
    askRef.current = ask;
  });
  const questionId = question?.id;
  const questionText = question?.text;
  useEffect(() => {
    if (questionId !== undefined && questionText) askRef.current(questionText);
  }, [questionId, questionText]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    ask(input);
  };

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const Ctor = recognitionCtor();
    if (!Ctor) {
      setNotice(t.chat.noMic);
      return;
    }
    stopSpeaking(); // 스피커 소리가 마이크로 다시 들어가지 않게
    const recognition = new Ctor();
    recognition.lang = bcp47;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    let finalText = '';
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      setInput((finalText + interim).trim());
    };
    recognition.onerror = (event) => {
      if (event.error === 'aborted') return;
      setNotice(event.error === 'not-allowed' || event.error === 'service-not-allowed' ? t.chat.micDenied : t.chat.micError);
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      if (finalText.trim()) ask(finalText);
    };
    recognitionRef.current = recognition;
    setNotice(null);
    setInput('');
    try {
      recognition.start();
      setListening(true);
    } catch {
      setNotice(t.chat.micError);
    }
  };

  const quickPrompts = nightTrip
    ? [t.chat.quick.night, t.chat.quick.sunny, t.chat.quick.cctv]
    : [t.chat.quick.sunny, t.chat.quick.night, t.chat.quick.coastWind, t.chat.quick.cctv];

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-controls={panelId}
          aria-label={t.chat.open}
          title={t.chat.open}
          className="fixed bottom-6 right-6 z-40 m-0! hidden max-w-[calc(100vw-3rem)] items-center gap-2 rounded-full bg-sky-600 py-3 pl-3.5 pr-4 text-sm font-bold text-white shadow-lg shadow-sky-900/20 transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 md:inline-flex"
        >
          <Bot aria-hidden className="size-5 shrink-0" />
          <span aria-hidden className="truncate">{t.chat.open}</span>
        </button>
      )}

      {open && (
        <section
          id={panelId}
          aria-label={t.chat.title}
          className="fixed inset-x-0 bottom-[calc(var(--nav-h)+var(--safe-bottom))] m-0! top-[max(0.5rem,var(--safe-top))] z-40 flex flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-slate-200 motion-safe:animate-modal-in md:inset-x-auto md:top-auto md:bottom-6 md:right-6 md:h-[min(640px,calc(100dvh-3rem))] md:w-[400px] md:rounded-3xl"
        >
          <header className="flex items-start gap-3 border-b border-slate-100 px-4 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-700">
              <Bot aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-extrabold leading-tight text-slate-900">{t.chat.title}</h2>
              <p className="text-xs text-slate-500">{t.chat.subtitle}</p>
            </div>
            {speaking && (
              <IconButton label={t.chat.stopSpeaking} onClick={stopSpeaking}>
                <Square aria-hidden className="size-4 fill-current" />
              </IconButton>
            )}
            {canSpeak && (
              <IconButton
                label={voiceOn ? t.chat.voiceOn : t.chat.voiceOff}
                pressed={voiceOn}
                onClick={() => {
                  if (voiceOn) stopSpeaking();
                  setVoiceOn((value) => !value);
                }}
              >
                {voiceOn ? <Volume2 aria-hidden className="size-4" /> : <VolumeX aria-hidden className="size-4" />}
              </IconButton>
            )}
            <IconButton label={t.common.close} onClick={() => setOpen(false)}>
              <X aria-hidden className="size-4" />
            </IconButton>
          </header>

          <ol ref={logRef} aria-live="polite" className="min-h-40 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            <BotBubble text={t.chat.greeting} label={t.chat.bot} />
            {messages.map((message) =>
              message.role === 'user' ? (
                <li key={message.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-sky-600 px-3.5 py-2 text-sm text-white [overflow-wrap:anywhere]">
                    <span className="sr-only">{t.chat.you}: </span>
                    {message.text}
                  </p>
                </li>
              ) : (
                <BotBubble key={message.id} text={message.reply.render(t, place)} label={t.chat.bot}>
                  {message.reply.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {message.reply.actions.map((action) => {
                        const name = place.regionName(action.regionId);
                        const Icon = action.kind === 'cctv' ? Cctv : MapPinned;
                        return (
                          <button
                            key={`${action.kind}-${action.regionId}`}
                            type="button"
                            onClick={() => runAction(action)}
                            className="inline-flex max-w-full items-center gap-1 rounded-full bg-white px-2.5 py-1 text-left text-xs font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
                          >
                            <Icon aria-hidden className={cn('size-3.5 shrink-0', action.kind === 'cctv' ? 'text-rose-500' : 'text-sky-600')} />
                            <span className="[overflow-wrap:anywhere]">
                              {action.kind === 'cctv' ? t.chat.actions.openCctv(name) : t.chat.actions.showSpots(name)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </BotBubble>
              ),
            )}
          </ol>

          <div className="border-t border-slate-100 px-4 pb-4 pt-3">
            <div className="scrollbar-none -mx-1 mb-2.5 flex gap-1.5 overflow-x-auto px-1">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => ask(prompt)}
                  className="shrink-0 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 ring-1 ring-sky-100 transition hover:bg-sky-100"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {(listening || notice) && (
              <p
                role="status"
                className={cn(
                  'mb-2 flex items-center gap-1.5 text-xs font-semibold [overflow-wrap:anywhere]',
                  listening ? 'text-rose-600' : 'text-amber-700',
                )}
              >
                {listening && <span aria-hidden className="size-2 shrink-0 rounded-full bg-rose-500 motion-safe:animate-pulse" />}
                {listening ? t.chat.listening : notice}
              </p>
            )}

            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleListening}
                disabled={!canListen}
                aria-pressed={listening}
                aria-label={listening ? t.chat.micStop : t.chat.micStart}
                title={canListen ? (listening ? t.chat.micStop : t.chat.micStart) : t.chat.noMic}
                className={cn(
                  'grid size-10 shrink-0 place-items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed disabled:opacity-40',
                  listening ? 'bg-rose-500 text-white motion-safe:animate-pulse' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                )}
              >
                {canListen ? <Mic aria-hidden className="size-5" /> : <MicOff aria-hidden className="size-5" />}
              </button>
              <label className="sr-only" htmlFor={`${panelId}-input`}>
                {t.chat.placeholder}
              </label>
              <input
                ref={inputRef}
                id={`${panelId}-input`}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={t.chat.placeholder}
                autoComplete="off"
                enterKeyHint="send"
                className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-sky-500 focus-visible:outline-2 focus-visible:outline-sky-200"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label={t.chat.send}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-sky-600 text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-40"
              >
                <SendHorizontal aria-hidden className="size-5" />
              </button>
            </form>
          </div>
        </section>
      )}
    </>
  );
}

function BotBubble({ text, label, children }: { text: string; label: string; children?: ReactNode }) {
  return (
    <li className="flex">
      <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-slate-100 px-3.5 py-2 text-sm leading-relaxed text-slate-800">
        <span className="sr-only">{label}: </span>
        <p className="whitespace-pre-line [overflow-wrap:anywhere]">{text}</p>
        {children}
      </div>
    </li>
  );
}

function IconButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className="grid size-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
    >
      {children}
    </button>
  );
}
