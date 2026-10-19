import type { CvContent } from "../../lib/cv/schema";
import Markdown from "./Markdown";

export function Skills({ cv }: { cv: CvContent }) {
  return (
    <div className="skill-grid">
      {cv.skills.map((skill) => (
        <div id={skill.id} className="skill-group" key={skill.id}>
          <h3>{skill.title}</h3>
          <Markdown text={skill.markdown} />
        </div>
      ))}
    </div>
  );
}

export function Education({ cv }: { cv: CvContent }) {
  return (
    <div className="education-list">
      {cv.sections
        .filter((section) => section.id.startsWith("education-"))
        .map((section) => (
          <div id={section.id} key={section.id}>
            <h3>{section.title}</h3>
            <Markdown text={section.markdown} />
          </div>
        ))}
    </div>
  );
}
