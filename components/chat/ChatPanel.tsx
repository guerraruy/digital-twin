"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import type { Locale } from "../../i18n/routing";
import type { ChatResponse } from "../../lib/rag/answer-schema";
import {
  consumeChatStream,
  formatAnswerCitations,
} from "../../lib/chat/client";
import type en from "../../messages/en-US.json";

export type ChatLabels = typeof en.Chat;
type Turn = { question: string; response: ChatResponse };
type State =
  "idle" | "processing" | "complete" | "cancelled" | "error" | "invalid";

export default function ChatPanel({
  locale,
  labels,
}: {
  locale: Locale;
  labels: ChatLabels;
}) {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [state, setState] = useState<State>("idle");
  const [pending, setPending] = useState("");
  const [citationError, setCitationError] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const active = useRef<AbortController | null>(null);
  const navigation = useRef<AbortController | null>(null);
  const busy = state === "processing";
  useEffect(() => {
    // Opening is an explicit visitor action. Later completion never moves focus.
    input.current?.focus();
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
      setQuestion("");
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
      <p className="chat-guidance">{labels.guidance}</p>
      {turns.length === 0 ? <p className="chat-empty">{labels.empty}</p> : null}
      <div className="chat-transcript" aria-label={labels.conversation}>
        {turns.map((turn, index) => (
          <article className="chat-turn" key={turn.response.requestId}>
            <h3>
              {labels.question} {index + 1}
            </h3>
            <p className="chat-text">{turn.question}</p>
            <h3>{labels.answer}</h3>
            <p className="chat-text">{formatAnswerCitations(turn.response)}</p>
            {turn.response.citations.length ? (
              <>
                <h4>{labels.sources}</h4>
                <ol className="chat-sources">
                  {turn.response.citations.map((citation, i) => (
                    <li key={i}>
                      <a href={citation.href} onClick={followCitation}>
                        {citation.title} —{" "}
                        {citation.moduleId ?? citation.sectionId}
                      </a>
                      <p className="chat-source-language">
                        {labels.sourceLanguage}: {labels[citation.sourceLocale]}
                      </p>
                      <blockquote lang={citation.sourceLocale}>
                        {citation.excerpt}
                      </blockquote>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="chat-guidance">{labels.noAnswer}</p>
            )}
          </article>
        ))}
      </div>
      {citationError ? (
        <p role="status" className="chat-error">
          {labels.citationUnavailable}
        </p>
      ) : null}
      {pending ? (
        <p className="chat-text">
          {labels.question}: {pending}
        </p>
      ) : null}
      <form
        onSubmit={submit}
        aria-label={labels.title}
        aria-busy={busy}
        noValidate
      >
        <label htmlFor="chat-question">{labels.question}</label>
        <p id="chat-help" className="chat-guidance">
          {labels.help}
        </p>
        <textarea
          id="chat-question"
          ref={input}
          value={question}
          maxLength={800}
          rows={4}
          readOnly={busy}
          aria-invalid={state === "invalid"}
          aria-describedby={`chat-help${state === "invalid" ? " chat-status" : ""}`}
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
        <div className="chat-actions">
          <button type="submit" className="button-primary" disabled={busy}>
            {labels.send}
          </button>
          {busy ? (
            <button
              ref={cancelButton}
              type="button"
              className="button-secondary"
              onClick={cancel}
            >
              {labels.cancel}
            </button>
          ) : null}
        </div>
      </form>
      <p
        id="chat-status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={
          state === "error" || state === "invalid"
            ? "chat-error"
            : "chat-guidance"
        }
      >
        {status}
      </p>
    </div>
  );
}
