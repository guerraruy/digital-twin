"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Locale } from "../../i18n/routing";
import Icon from "../Icon";
import ChatSuggestions from "./ChatSuggestions";
import TwinNetwork from "./TwinNetwork";
import type { ChatLabels, CitationTitles } from "./ChatPanel";

const ChatPanel = dynamic(() => import("./ChatPanel"));

export default function ChatEntry({
  locale,
  labels,
  citationTitles,
}: {
  locale: Locale;
  labels: ChatLabels;
  citationTitles: CitationTitles;
}) {
  const [question, setQuestion] = useState("");
  const [started, setStarted] = useState(false);
  const [open, setOpen] = useState(false);

  function openChat() {
    setStarted(true);
    setOpen(true);
  }

  return (
    <section
      id="chat"
      className="chat-section"
      data-open={open}
      aria-labelledby="chat-title"
      tabIndex={-1}
    >
      <div className="assistant-heading">
        <span className="assistant-mark">
          <Icon name="spark" />
        </span>
        <div>
          <p className="assistant-label">{labels.answer}</p>
          <h2 id="chat-title">{labels.assistantTitle}</h2>
        </div>
        {started && (
          <button
            type="button"
            className="chat-view-toggle"
            onClick={() => setOpen(!open)}
          >
            {open ? labels.backToNetwork : labels.resumeChat}
          </button>
        )}
      </div>
      <div className="chat-entry-body chat-network-view" hidden={open}>
        <div className="chat-idle-content">
          <TwinNetwork labels={labels} locale={locale} />
          <p id={open ? undefined : "chat-privacy"} className="chat-notice">
            {labels.notice}
          </p>
          <ChatSuggestions
            labels={labels}
            onChoose={(value) => {
              setQuestion(value);
              openChat();
            }}
          />
        </div>
        {!started && (
          <div className="chat-entry-actions">
            <button
              type="button"
              className="button-primary chat-open"
              onClick={openChat}
            >
              {labels.open}
              <Icon name="arrow" />
            </button>
            <p className="chat-availability">{labels.noScript}</p>
          </div>
        )}
      </div>
      {started && (
        <div className="chat-entry-body chat-conversation-view" hidden={!open}>
          <p id={open ? "chat-privacy" : undefined} className="chat-notice">
            {labels.notice}
          </p>
          <ChatPanel
            key={locale}
            locale={locale}
            labels={labels}
            question={question}
            setQuestion={setQuestion}
            visible={open}
            citationTitles={citationTitles}
          />
        </div>
      )}
    </section>
  );
}
