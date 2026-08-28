"use client";

import * as React from "react";
import {
  Check,
  Copy,
  MessageSquareText,
  Mic,
  RotateCcw,
  Send,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
};

interface SpeechResultLike {
  isFinal: boolean;
  0?: { transcript: string };
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechResultLike>;
}

interface SpeechRecognitionErrorLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const SUGGESTED_PROMPTS = [
  "لخّص لي مؤشرات المخاطر الحالية",
  "ما الحالات التي تحتاج مراجعة؟",
  "ما وضع التنبيهات الحرجة؟",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "assistant-welcome",
  role: "assistant",
  content:
    "مرحبًا، أنا مساعد التحقيق. أستطيع تلخيص مؤشرات لوحة التحكم ومساعدتك في تحديد الحالات التي تحتاج انتباهًا أولًا.",
};

function joinTranscript(...parts: string[]) {
  return parts.map((part) => part.trim()).filter(Boolean).join(" ");
}

export function AiInvestigationAssistant({
  criticalAlerts,
  openInvestigations,
  flaggedForReview,
  highRiskClaims,
  className,
}: {
  criticalAlerts: number;
  openInvestigations: number;
  flaggedForReview: number;
  highRiskClaims: number;
  className?: string;
}) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = React.useState("");
  const [isResponding, setIsResponding] = React.useState(false);
  const [isListening, setIsListening] = React.useState(false);
  const [dictationSupported, setDictationSupported] = React.useState(false);
  const [dictationError, setDictationError] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);
  const responseTimerRef = React.useRef<number | null>(null);
  const threadRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setDictationSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.abort();
      if (responseTimerRef.current) window.clearTimeout(responseTimerRef.current);
    };
  }, []);

  React.useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isResponding]);

  const createResponse = React.useCallback(
    (question: string) => {
      if (question.includes("تنبيه") || question.includes("حرج")) {
        return `يوجد حاليًا ${criticalAlerts} تنبيهات حرجة. ابدأ بالتنبيهات الأعلى مستوى، ثم راجع ارتباطها بالمطالبات والتحقيقات المفتوحة قبل اتخاذ أي إجراء.`;
      }
      if (question.includes("مراجعة") || question.includes("حالات")) {
        return `هناك ${flaggedForReview} حالات بانتظار المراجعة، و${highRiskClaims} مطالبات ظاهرة ضمن قائمة المخاطر المرتفعة. أنصح بفرزها حسب درجة المخاطر وحداثة آخر تنبيه.`;
      }
      return `تُظهر اللوحة ${openInvestigations} تحقيقًا مفتوحًا، و${criticalAlerts} تنبيهات حرجة، و${flaggedForReview} حالات بانتظار المراجعة. الأولوية الحالية هي ربط التنبيهات الحرجة بالمطالبات عالية المخاطر قبل توسيع نطاق التحقيق.`;
    },
    [criticalAlerts, flaggedForReview, highRiskClaims, openInvestigations],
  );

  const sendMessage = React.useCallback(
    (text: string) => {
      const cleanText = text.trim();
      if (!cleanText || isResponding) return;

      recognitionRef.current?.stop();
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: cleanText,
      };
      setMessages((current) => [...current, userMessage]);
      setInput("");
      setDictationError(null);
      setIsResponding(true);

      responseTimerRef.current = window.setTimeout(() => {
        setMessages((current) => [
          ...current,
          {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            content: createResponse(cleanText),
          },
        ]);
        setIsResponding(false);
      }, 650);
    },
    [createResponse, isResponding],
  );

  const toggleDictation = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;

    setDictationError(null);
    const recognition = new Recognition();
    const inputBeforeDictation = input;
    recognition.lang = "ar-SA";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalTranscript = "";
      let interimTranscript = "";
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript ?? "";
        if (result?.isFinal) finalTranscript += transcript;
        else interimTranscript += transcript;
      }
      setInput(joinTranscript(inputBeforeDictation, finalTranscript, interimTranscript));
    };
    recognition.onerror = (event) => {
      setDictationError(
        event.error === "not-allowed"
          ? "يلزم السماح باستخدام الميكروفون لتفعيل الإملاء الصوتي."
          : "تعذّر تحويل الصوت إلى نص. حاول مرة أخرى.",
      );
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const copyMessage = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
  const lastAssistantMessage = [...messages].reverse().find((message) => message.role === "assistant");

  const regenerateLastResponse = () => {
    if (!lastUserMessage || !lastAssistantMessage || isResponding) return;
    setMessages((current) => current.filter((message) => message.id !== lastAssistantMessage.id));
    setIsResponding(true);
    responseTimerRef.current = window.setTimeout(() => {
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: createResponse(lastUserMessage.content),
        },
      ]);
      setIsResponding(false);
    }, 650);
  };

  return (
    <Card className={cn("flex w-full flex-1 flex-col overflow-hidden", className)}>
      <CardHeader className="border-b border-border pb-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-md border border-primary/20 bg-primary/10 text-primary">
            <MessageSquareText className="size-[1.125rem]" />
          </span>
          <div className="grid gap-1">
            <CardTitle className="text-base">مساعد التحقيق بالذكاء الاصطناعي</CardTitle>
            <CardDescription>اسأل عن مؤشرات المخاطر والتنبيهات والتحقيقات المفتوحة</CardDescription>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground sm:mt-0">
          <span className="size-1.5 rounded-full bg-success" aria-hidden />
          وضع المعاينة
        </div>
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 p-0">
        <section className="flex min-h-[30rem] w-full flex-1 flex-col bg-muted/15" aria-label="محادثة مساعد التحقيق">
          <div
            ref={threadRef}
            className="scrollbar-thin flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-6 sm:px-8 lg:px-10"
            aria-live="polite"
          >
            {messages.map((message) => (
              <article
                key={message.id}
                className={cn(
                  "flex w-full max-w-3xl gap-3",
                  message.role === "user" ? "me-auto" : "ms-auto flex-row-reverse",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-8 shrink-0 place-items-center rounded-md text-xs font-semibold",
                    message.role === "assistant"
                      ? "border border-primary/20 bg-primary/10 text-primary"
                      : "border border-border-strong bg-muted text-foreground",
                  )}
                  aria-hidden
                >
                  {message.role === "assistant" ? <MessageSquareText className="size-4" /> : "أنت"}
                </span>
                <div className={cn("min-w-0", message.role === "user" && "flex flex-col items-end")}>
                  <div
                    className={cn(
                      "text-sm leading-7",
                      message.role === "user"
                        ? "rounded-xl rounded-se-sm border border-border-strong bg-muted px-4 py-2.5 text-foreground"
                        : "py-1 text-foreground",
                    )}
                  >
                    {message.content}
                  </div>
                  {message.role === "assistant" && (
                    <div className="mt-1 flex items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="size-7 text-muted-foreground"
                        aria-label="نسخ الرد"
                        onClick={() => void copyMessage(message)}
                      >
                        {copiedId === message.id ? <Check /> : <Copy />}
                      </Button>
                      {message.id !== INITIAL_MESSAGE.id && message.id === lastAssistantMessage?.id && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="size-7 text-muted-foreground"
                          aria-label="إعادة توليد الرد"
                          onClick={regenerateLastResponse}
                          disabled={isResponding}
                        >
                          <RotateCcw />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}

            {isResponding && (
              <div className="ms-auto flex flex-row-reverse items-center gap-3 text-sm text-muted-foreground">
                <span className="grid size-8 place-items-center rounded-md border border-primary/20 bg-primary/10 text-primary">
                  <MessageSquareText className="size-4" />
                </span>
                <span className="flex gap-1" aria-label="المساعد يكتب">
                  <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground" />
                  <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:150ms]" />
                  <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:300ms]" />
                </span>
              </div>
            )}
          </div>

          {messages.length === 1 && (
            <div className="flex flex-wrap gap-2 px-4 pb-4 sm:px-8 lg:px-10">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="rounded-md border border-border-strong bg-surface px-3 py-2 text-start text-xs text-muted-foreground shadow-xs transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => sendMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form
            className="mx-4 mb-4 rounded-xl border border-border-strong bg-surface p-2 shadow-sm sm:mx-8 sm:mb-6 lg:mx-10"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage(input);
            }}
          >
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder="اكتب سؤالك عن المطالبات أو التنبيهات…"
              aria-label="رسالة إلى مساعد التحقيق"
              className="min-h-16 resize-none border-0 bg-transparent px-2 py-1.5 shadow-none focus-visible:ring-0"
              disabled={isResponding}
            />
            <div className="flex items-end justify-between gap-3 pt-1">
              <div className="flex min-w-0 items-center gap-2">
                <Button
                  type="button"
                  variant={isListening ? "destructive" : "ghost"}
                  size="icon-sm"
                  className={cn(isListening && "animate-pulse")}
                  onClick={toggleDictation}
                  disabled={!dictationSupported || isResponding}
                  aria-label={isListening ? "إيقاف الإملاء الصوتي" : "بدء الإملاء الصوتي"}
                  title={dictationSupported ? "إملاء صوتي" : "الإملاء الصوتي غير مدعوم في هذا المتصفح"}
                >
                  {isListening ? <Square /> : <Mic />}
                </Button>
                <span className="truncate text-xs text-muted-foreground">
                  {isListening ? "أستمع الآن…" : dictationError ?? "يمكنك الكتابة أو الإملاء صوتيًا"}
                </span>
              </div>
              <Button
                type="submit"
                size="icon-sm"
                className="rounded-full"
                disabled={!input.trim() || isResponding}
                aria-label="إرسال الرسالة"
              >
                <Send />
              </Button>
            </div>
          </form>

          <p className="px-4 pb-4 text-center text-2xs text-muted-foreground sm:px-7">
            المخرجات مساعدة تحليلية أولية ولا تُعدّ استنتاجًا تحقيقياً أو قرارًا نهائيًا.
          </p>
        </section>
      </CardContent>
    </Card>
  );
}
