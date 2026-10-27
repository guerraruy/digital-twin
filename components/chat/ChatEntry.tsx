"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Locale } from "../../i18n/routing";
import type { ChatLabels } from "./ChatPanel";

const ChatPanel = dynamic(() => import("./ChatPanel"));

export default function ChatEntry({
  locale,
  labels,
}: {
  locale: Locale;
  labels: ChatLabels;
}) {
  const [opened, setOpened] = useState(false);
  return (
    <section
      id="chat"
      className="content-section chat-section"
      aria-labelledby="chat-title"
    >
      <h2 id="chat-title">{labels.title}</h2>
      <p className="chat-notice">{labels.notice}</p>
      {opened ? (
        <ChatPanel key={locale} locale={locale} labels={labels} />
      ) : (
        <button
          type="button"
          className="button-primary"
          onClick={() => setOpened(true)}
        >
          {labels.open}
        </button>
      )}
      <p className="chat-guidance">{labels.noScript}</p>
    </section>
  );
}
