import Icon from "../Icon";
import type { ChatLabels } from "./ChatPanel";

export default function ChatSuggestions({
  labels,
  onChoose,
}: {
  labels: ChatLabels;
  onChoose: (question: string) => void;
}) {
  return (
    <div className="chat-suggestions">
      <p>{labels.suggested}</p>
      <ul aria-label={labels.suggested}>
        {[
          labels.suggestionReact,
          labels.suggestionCourse,
          labels.suggestionEducation,
        ].map((question) => (
          <li key={question}>
            <button type="button" onClick={() => onChoose(question)}>
              <span>{question}</span>
              <Icon name="arrow" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
