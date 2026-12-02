"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
  type FormEvent,
  type MouseEvent,
} from "react";
import type { Locale } from "../../i18n/routing";
import type { ChatResponse } from "../../lib/rag/answer-schema";
import {
  consumeChatStream,
  formatAnswerCitations,
} from "../../lib/chat/client";
import Icon from "../Icon";
import ChatSuggestions from "./ChatSuggestions";
import type en from "../../messages/en-US.json";

export type ChatLabels = typeof en.Chat;
export type CitationTitles = Readonly<
  Record<string, { title: string; lang: Locale }>
>;
type Turn = { question: string; response: ChatResponse };
type State =
  "idle" | "processing" | "complete" | "cancelled" | "error" | "invalid";

export default function ChatPanel({
  locale,
  labels,
  question,
  setQuestion,
  visible,
  citationTitles,
}: {
  locale: Locale;
  labels: ChatLabels;
  question: string;
  setQuestion: Dispatch<SetStateAction<string>>;
  visible: boolean;
  citationTitles?: CitationTitles;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [state, setState] = useState<State>("idle");
  const [pending, setPending] = useState("");
  const [citationError, setCitationError] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const active = useRef<AbortController | null>(null);
  const navigation = useRef<AbortController | null>(null);
  const busy = state === "processing";
  const hasHistory = turns.length > 0 || pending !== "";
  useEffect(() => {
    const history = transcript.current;
    const latest = history?.lastElementChild;
    if (
      visible &&
      history &&
      latest instanceof HTMLElement &&
      !history.contains(document.activeElement)
    )
      history.scrollTop = latest.offsetTop;
  }, [turns, pending, visible]);
  useEffect(() => {
    if (visible) input.current?.focus();
  }, [visible]);
  useEffect(() => {
    return () => {
      active.current?.abort();
      active.current = null;
      navigation.current?.abort();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current) return;
    const message = question.trim();
    if (!message || question.length > 800) {
      setState("invalid");
      input.current?.focus();
      return;
    }
    const controller = new AbortController();
    active.current = controller; // Synchronous lock also prevents same-tick submissions.
    setState("processing");
    setPending(message);
    input.current?.focus();
    // Keep only whole, short exchanges within the existing 800-char/message,
    // 12-message and 16 KiB request bounds. Never persist visitor text.
    const conversation = turns.slice(-2).flatMap((turn) =>
      turn.response.answer.length <= 800
        ? [
            { role: "user" as const, text: turn.question },
            { role: "assistant" as const, text: turn.response.answer },
          ]
        : [],
    );
    let body = JSON.stringify({ message, locale, conversation });
    while (
      new TextEncoder().encode(body).length > 16384 &&
      conversation.length
    ) {
      conversation.splice(0, 2);
      body = JSON.stringify({ message, locale, conversation });
    }
    try {
      const result = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body,
        signal: controller.signal,
        cache: "no-store",
        redirect: "error",
      });
      const response = await consumeChatStream(
        result,
        locale,
        controller.signal,
        () => {
          if (active.current === controller) setState("processing");
        },
      );
      if (active.current !== controller || controller.signal.aborted) return;
      if (document.activeElement === cancelButton.current)
        input.current?.focus();
      setTurns((previous) => [
        ...previous.slice(-5),
        { question: message, response },
      ]);
      setQuestion((draft) => (draft === question ? "" : draft));
      setState("complete");
    } catch {
      if (active.current !== controller || controller.signal.aborted) return;
      if (document.activeElement === cancelButton.current)
        input.current?.focus();
      setState("error");
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending("");
      }
    }
  }
  function cancel() {
    const controller = active.current;
    if (!controller) return;
    active.current = null;
    controller.abort();
    setPending("");
    setState("cancelled");
    input.current?.focus();
  }
  async function followCitation(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    const href = event.currentTarget.getAttribute("href")!;
    navigation.current?.abort();
    const controller = new AbortController();
    navigation.current = controller;
    setCitationError(false);
    try {
      const url = new URL(href, location.origin);
      const response = await fetch(url.pathname, {
        signal: controller.signal,
        cache: "no-store",
        redirect: "error",
      });
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("text/html")
      )
        throw Error();
      const document = new DOMParser().parseFromString(
        await response.text(),
        "text/html",
      );
      if (url.hash && !document.getElementById(url.hash.slice(1)))
        throw Error();
      if (!controller.signal.aborted) location.assign(href);
    } catch {
      if (!controller.signal.aborted) setCitationError(true);
    }
  }
  const status =
    state === "error" || state === "invalid"
      ? labels[state]
      : state === "idle"
        ? ""
        : labels[state];
  return (
    <div className="chat-panel">
      {!turns.length && !busy && !question && (
        <ChatSuggestions
          labels={labels}
          onChoose={(value) => {
            setQuestion(value);
            setState("idle");
            input.current?.focus();
          }}
        />
      )}
      <div
        ref={transcript}
        className="chat-transcript"
        role={hasHistory ? "region" : undefined}
        aria-label={hasHistory ? labels.conversation : undefined}
        tabIndex={hasHistory ? 0 : undefined}
        onKeyDown={(event) => {
          const history = event.currentTarget;
          if (
            event.target !== history ||
            history.scrollHeight <= history.clientHeight ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            (event.key !== "Home" && event.key !== "End")
          )
            return;
          event.preventDefault();
          history.scrollTop = event.key === "Home" ? 0 : history.scrollHeight;
        }}
      >
        {turns.map((turn) => (
          <article className="chat-turn" key={turn.response.requestId}>
            <div className="chat-question-bubble">
              <h3 className="sr-only">{labels.question}</h3>
              <p className="chat-text">{turn.question}</p>
            </div>
            <div className="chat-answer-bubble">
              <h3 className="sr-only">{labels.answer}</h3>
              <p className="chat-text">
                {formatAnswerCitations(turn.response)}
              </p>
              {turn.response.citations.length ? (
                <>
                  <h4>{labels.sources}</h4>
                  <ol className="chat-sources">
                    {turn.response.citations.map((citation, i) => {
                      const section = citationTitles?.[citation.href];
                      return (
                        <li key={i}>
                          <a href={citation.href} onClick={followCitation}>
                            <span className="chat-source-title">
                              {citation.title}
                            </span>
                            {section && (
                              <span
                                className="chat-source-section"
                                lang={section.lang}
                              >
                                {section.title}
                              </span>
                            )}
                          </a>
                          <details className="chat-excerpt">
                            <summary>
                              {labels.sourceExcerpt}
                              <Icon name="chevron" />
                            </summary>
                            <p className="chat-source-language">
                              {labels.sourceLanguage}:{" "}
                              {labels[citation.sourceLocale]}
                            </p>
                            <blockquote lang={citation.sourceLocale}>
                              {citation.excerpt}
                            </blockquote>
                          </details>
                        </li>
                      );
                    })}
                  </ol>
                </>
              ) : (
                <p className="chat-guidance">{labels.noAnswer}</p>
              )}
            </div>
          </article>
        ))}
        {pending ? (
          <p className="chat-question-bubble chat-text">
            <span className="sr-only">{labels.question}: </span>
            {pending}
          </p>
        ) : null}
      </div>
      {citationError ? (
        <p role="status" className="chat-error">
          {labels.citationUnavailable}
        </p>
      ) : null}
      <form
        onSubmit={submit}
        aria-label={labels.title}
        aria-busy={busy}
        noValidate
      >
        <label className="sr-only" htmlFor="chat-question">
          {labels.question}
        </label>
        <div className="chat-composer">
          <textarea
            id="chat-question"
            ref={input}
            value={question}
            maxLength={800}
            rows={2}
            placeholder={labels.placeholder}
            readOnly={busy}
            aria-invalid={state === "invalid"}
            aria-describedby={`chat-notice chat-help${state === "invalid" ? " chat-status" : ""}`}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing &&
                event.keyCode !== 229
              ) {
                event.preventDefault();
                if (!active.current) event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <button
            type="submit"
            className="button-primary chat-send"
            disabled={busy}
            aria-label={labels.send}
            title={labels.send}
          >
            <Icon name="send" />
          </button>
        </div>
        <div className="chat-composer-meta">
          <p id="chat-help" className="chat-help">
            {labels.help}
          </p>
          <span aria-hidden="true" className="chat-counter">
            {question.length} / 800
          </span>
        </div>
        <p id="chat-notice" className="chat-notice">
          {labels.notice} <a href="#chat-privacy">{labels.privacyLink}</a>
        </p>
        {busy ? (
          <button
            ref={cancelButton}
            type="button"
            className="button-secondary chat-cancel"
            onClick={cancel}
          >
            {labels.cancel}
          </button>
        ) : null}
      </form>
      <p
        data-processing={busy ? "true" : undefined}
        id="chat-status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={
          state === "error" || state === "invalid"
            ? "chat-error"
            : state === "complete"
              ? "sr-only"
              : "chat-guidance"
        }
      >
        {status}
      </p>
    </div>
  );
}
