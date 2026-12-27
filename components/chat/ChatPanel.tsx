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
  recentConversation,
} from "../../lib/chat/client";
import Icon from "../Icon";
import ChatSuggestions from "./ChatSuggestions";
import type en from "../../messages/en-US.json";

export type ChatLabels = Omit<
  typeof en.Chat,
  "privacyProvidersOpenAI" | "networkLlmDetailOpenAI"
>;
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
  const [citationError, setCitationError] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const active = useRef<AbortController | null>(null);
  const navigation = useRef<AbortController | null>(null);
  const busy = state === "processing";
  const hasHistory = turns.length > 0;
  const canSend = !busy && question.trim() !== "" && question.length <= 800;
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
  }, [turns, visible]);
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
    setCitationError(false);
    if (!canSend) {
      setState("invalid");
      input.current?.focus();
      return;
    }
    const controller = new AbortController();
    active.current = controller; // Synchronous lock also prevents same-tick submissions.
    setState("processing");
    input.current?.focus();
    // Drop whole exchanges to fit the request. The transcript stays in memory.
    const conversation = recentConversation(turns, message);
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
      if (active.current === controller) active.current = null;
    }
  }
  function cancel() {
    const controller = active.current;
    if (!controller) return;
    active.current = null;
    controller.abort();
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
  // A failed source link must not interrupt an in-flight question.
  const showCitationError = citationError && !busy;
  const status =
    state === "idle" || (state === "complete" && showCitationError)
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
                <details className="chat-references">
                  <summary>
                    <Icon name="document" />
                    {turn.response.citations.length}{" "}
                    {turn.response.citations.length === 1
                      ? labels.source
                      : labels.sources}
                    <Icon name="chevron" />
                  </summary>
                  <ol className="chat-sources">
                    {turn.response.citations.map((citation, i) => {
                      const section = citationTitles?.[citation.href];
                      return (
                        <li key={i}>
                          <a href={citation.href} onClick={followCitation}>
                            <span className="chat-source-title">
                              {citation.sourceType === "cv"
                                ? labels.networkCv
                                : citation.title}
                            </span>
                            {section && (
                              <>
                                {" — "}
                                <span lang={section.lang}>{section.title}</span>
                              </>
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
                </details>
              ) : null}
            </div>
          </article>
        ))}
      </div>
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
            onChange={(event) => {
              setQuestion(event.target.value);
              if (!busy) setState("idle");
            }}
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
            disabled={!canSend}
            aria-label={labels.send}
            title={labels.send}
          >
            <Icon name="send" />
          </button>
        </div>
      </form>
      {/* Keep announcements and cancellation outside the busy form. */}
      <div className="chat-composer-meta">
        <p id="chat-help" className={busy ? "sr-only" : "chat-help"}>
          {labels.help}
        </p>
        <span aria-hidden="true" className="chat-counter" hidden={busy}>
          {question.length} / 800
        </span>
        <p
          data-processing={busy ? "true" : undefined}
          id="chat-status"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={
            state === "error" || state === "invalid" || showCitationError
              ? "chat-error"
              : state === "complete" || state === "idle"
                ? "sr-only"
                : "chat-guidance"
          }
        >
          {status}
          {showCitationError && (
            <span className="block">{labels.citationUnavailable}</span>
          )}
        </p>
        {busy ? (
          <button
            ref={cancelButton}
            type="button"
            className="chat-cancel"
            onClick={cancel}
          >
            {labels.cancel}
          </button>
        ) : null}
      </div>
      <p id="chat-notice" className="chat-notice">
        {labels.notice} <a href="#chat-privacy">{labels.privacyLink}</a>
      </p>
    </div>
  );
}
