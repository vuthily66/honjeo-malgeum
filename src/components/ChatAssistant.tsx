import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Bot, Cctv, Keyboard, MapPinned, Mic, MicOff, SendHorizontal, Square, Volume2, VolumeX, X } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import type { Recommendation } from '../lib/recommend';
import { TOPIC_IDS, answerNearby, answerTopic, type TopicId } from '../lib/chatTopics';
import { isNightAt } from '../lib/weatherLogic';
import { useBooking } from '../hooks/useBooking';
import { ChatPlaceCard } from './ChatPlaceCard';
import { answerQuestion, answerWithoutWeather, type AssistantAction, type AssistantReply } from '../lib/assistant';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { formatTextForSpeech } from '../i18n/speech';
import { askAi, type ChatTurn } from '../services/aiChat';
import { conditionLabel } from '../i18n/labels';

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

const TOPIC_EMOJI: Record<TopicId, string> = { sunny: '☀️', walk: '🍃', rain: '☔', info: '🅿️' };

type ChatMessage = { id: number; role: 'user'; text: string | { topic: TopicId } } | { id: number; role: 'bot'; reply: AssistantReply };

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
  question = null,
}: ChatAssistantProps) {
  const { t, lang, bcp47, place } = useI18n();
  const panelId = useId();
  const booking = useBooking();
  const [input, setInput] = useState('');
  /** 자유 입력창은 접어 두고, 누른 사람에게만 펼침 */
  const [typing, setTyping] = useState(false);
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

  // 새 답이 오면 방금 한 질문이 맨 위에 오게 (카드가 길어도 답의 첫 줄부터 읽게)
  useEffect(() => {
    const log = logRef.current;
    const asked = log?.querySelectorAll<HTMLElement>('[data-asked]');
    const last = asked?.[asked.length - 1];
    if (log && last) log.scrollTop = last.offsetTop - log.offsetTop - 12;
  }, [messages, open]);

  // 입력창을 펼친 사람은 바로 쓸 수 있게
  useEffect(() => {
    if (typing) inputRef.current?.focus();
  }, [typing]);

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

  /** AI에게 함께 보내는 지금 날씨 */
  const liveWeather = () =>
    snapshot
      ? Object.entries(snapshot.regions)
          .map(([id, w]) => `${place.regionName(id as RegionId)}: ${Math.round(w.temp)}°C, ${conditionLabel(w, t)}, wind ${w.windSpeed}m/s, rain chance ${w.pop}%`)
          .join('\n')
      : '';

  /** ai: 직접 쓰거나 말한 질문은 AI가 답함. 못 받으면 앱의 날씨 답변 */
  const ask = (raw: string, ai = true) => {
    const text = raw.trim();
    if (!text) return;
    const now = new Date();
    const answer =
      snapshot && plan
        ? answerQuestion(text, { snapshot, currentId, plan, spotWeather: (id) => spotWeather(id)!, now })
        : answerWithoutWeather(text, currentId, now);
    const userId = nextId.current++;
    const botId = nextId.current++;
    // 화면을 바로 움직이는 말(“CCTV 보여 줘”)은 앱이 처리
    const useAi = ai && !(!(answer instanceof Promise) && answer.autoAction);
    const waiting = useAi || answer instanceof Promise;
    const reply: AssistantReply = waiting
      ? { render: (m) => (useAi ? m.chat.ai.thinking : m.chat.answers.forecast.loading), actions: [] }
      : (answer as AssistantReply);
    const history: ChatTurn[] = messages
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.role === 'bot' ? m.reply.render(t, place) : typeof m.text === 'string' ? m.text : t.chat.topics.labels[m.text.topic] }));
    setMessages((list) => [...list, { id: userId, role: 'user', text }, { id: botId, role: 'bot', reply }]);
    setInput('');
    setNotice(null);
    const show = (done: AssistantReply) => {
      setMessages((list) => list.map((message) => (message.id === botId ? { id: botId, role: 'bot', reply: done } : message)));
      speak(done.render(t, place));
    };
    if (useAi) {
      void Promise.all([askAi(lang, liveWeather(), [...history, { role: 'user', text }]), answer]).then(([result, ruled]) => {
        if ('text' in result) return show({ render: () => result.text, actions: ruled.suggest ? [] : ruled.actions });
        const why = result.failure;
        show({ ...ruled, render: (m, p) => `${m.chat.ai[why]}\n\n${ruled.render(m, p)}` });
      });
      return;
    }
    if (answer instanceof Promise) {
      void answer.then(show);
      return;
    }
    speak(reply.render(t, place));
    if (reply.autoAction) {
      const action = reply.autoAction;
      window.setTimeout(() => runAction(action), 450);
    }
  };

  const askTopic = (topic: TopicId) => {
    const now = new Date();
    const context = snapshot && plan ? { snapshot, currentId, plan, spotWeather: (id: string) => spotWeather(id)!, now } : null;
    const reply: AssistantReply =
      topic === 'info'
        ? answerNearby({ currentId, now, position: booking?.userLocation?.position ?? null, weather: context })
        : context
          ? answerTopic(topic, context)
          : { render: (m) => m.data.chatUnavailable, actions: [] };
    const userId = nextId.current++;
    const botId = nextId.current++;
    setMessages((list) => [...list, { id: userId, role: 'user', text: { topic } }, { id: botId, role: 'bot', reply }]);
    setNotice(null);
    speak(reply.render(t, place));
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

  const quickPrompts = [t.chat.quick.night, t.chat.quick.coastWind, t.chat.quick.cctv];
  const nightNow = isNightAt(new Date());
  const chipClass =
    'min-h-11 rounded-full bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-800 ring-1 ring-sky-100 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500';

  /** 큰 선택지 4개 (처음 화면과, 답하지 못했을 때) */
  const topicGrid = (
    <div className="grid grid-cols-2 gap-2">
      {TOPIC_IDS.map((topic) => (
        <button
          key={topic}
          type="button"
          onClick={() => askTopic(topic)}
          className="flex min-h-20 flex-col items-start gap-1 rounded-2xl bg-sky-50 p-3 text-left text-sm font-extrabold leading-snug text-slate-900 ring-1 ring-sky-200 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          <span aria-hidden className="text-xl leading-none">
            {TOPIC_EMOJI[topic]}
          </span>
          <span className="[overflow-wrap:anywhere]">{t.chat.topics.labels[topic]}</span>
        </button>
      ))}
    </div>
  );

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
          className="fixed bottom-[calc(var(--nav-h)+var(--safe-bottom)+0.75rem)] right-4 z-40 m-0! inline-flex size-14 items-center justify-center gap-2 rounded-full bg-sky-600 md:bottom-6 md:right-6 md:size-auto md:max-w-[calc(100vw-3rem)] md:py-3 md:pl-3.5 md:pr-4 text-sm font-bold text-white shadow-lg shadow-sky-900/20 transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          <Bot aria-hidden className="size-7 shrink-0 md:size-5" />
          <span aria-hidden className="hidden truncate md:inline">{t.chat.open}</span>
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
            {messages.length === 0 && (
              <li className="space-y-2">
                {topicGrid}
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.map((prompt) => (
                    <button key={prompt} type="button" onClick={() => ask(prompt, false)} className={cn(chipClass, 'max-w-full text-left')}>
                      {prompt}
                    </button>
                  ))}
                </div>
              </li>
            )}
            {messages.map((message) =>
              message.role === 'user' ? (
                <li key={message.id} data-asked className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-sky-600 px-3.5 py-2 text-sm text-white [overflow-wrap:anywhere]">
                    <span className="sr-only">{t.chat.you}: </span>
                    {typeof message.text === 'string' ? message.text : `${TOPIC_EMOJI[message.text.topic]} ${t.chat.topics.labels[message.text.topic]}`}
                  </p>
                </li>
              ) : (
                <BotBubble key={message.id} text={message.reply.render(t, place)} label={t.chat.bot} wide={Boolean(message.reply.cards?.length)}>
                  {message.reply.cards && message.reply.cards.length > 0 && (
                    <>
                      <ul className="mt-2 space-y-2">
                        {message.reply.cards.map((card) => (
                          <ChatPlaceCard key={`${card.kind}-${card.id}`} card={card} night={nightNow} />
                        ))}
                      </ul>
                      <p className="mt-2 text-xs leading-snug text-slate-600">{t.chat.topics.check}</p>
                    </>
                  )}
                  {message.reply.link && (
                    <a
                      href={message.reply.link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#FEE500] px-4 py-2 text-center text-xs font-bold leading-tight text-[#191919] transition hover:bg-[#F5DC00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                    >
                      <span aria-hidden>🗺️</span>
                      {t.chat.topics.links[message.reply.link.kind](place.regionName(message.reply.link.regionId))}
                    </a>
                  )}
                  {message.reply.suggest && <div className="mt-2">{topicGrid}</div>}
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
            {/* 답을 본 뒤에도 다른 선택지를 바로 고를 수 있게 */}
            {messages.length > 0 && (
              <div className="scrollbar-none -mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 py-0.5">
                {TOPIC_IDS.map((topic) => (
                  <button key={topic} type="button" onClick={() => askTopic(topic)} className={cn(chipClass, 'shrink-0')}>
                    <span aria-hidden>{TOPIC_EMOJI[topic]}</span> {t.chat.topics.labels[topic]}
                  </button>
                ))}
                {quickPrompts.map((prompt) => (
                  <button key={prompt} type="button" onClick={() => ask(prompt, false)} className={cn(chipClass, 'shrink-0')}>
                    {prompt}
                  </button>
                ))}
              </div>
            )}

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

            {!typing && (
              <button
                type="button"
                onClick={() => setTyping(true)}
                className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full text-sm font-bold text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
              >
                <Keyboard aria-hidden className="size-4 shrink-0" />
                {t.chat.topics.type}
              </button>
            )}
            {typing && (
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
            )}
            {typing && <p className="mt-2 text-center text-2xs leading-snug text-slate-500">{t.chat.ai.note}</p>}
          </div>
        </section>
      )}
    </>
  );
}

function BotBubble({ text, label, wide = false, children }: { text: string; label: string; /** 장소 카드가 있으면 폭을 다 씀 */ wide?: boolean; children?: ReactNode }) {
  return (
    <li className="flex">
      <div className={cn('rounded-2xl rounded-bl-md bg-slate-100 py-2 text-sm leading-relaxed text-slate-800', wide ? 'w-full px-2.5' : 'max-w-[90%] px-3.5')}>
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
