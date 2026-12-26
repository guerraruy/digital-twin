import "server-only";
import { fold } from "./evidence-text";

// Direct symmetric angles only. Do not compare rates, samples, unlabelled
// numbers, different axes or competing bounds from different modes.
const axis = /\b(roll|rollio|rolagem|rolamento|pitch|beccheggio|arfagem)\b/u;
const angle =
  /±\s*(\d+(?:[.,]\d+)?)\s*(?:°|degrees?\b|graus?\b|gradi\b)(?!\s*(?:\/|per\b|por\b|al secondo\b))/u;
// Consume each pair once, in reading order. An angle between two
// axes in a list must never attach to both.
const pair = new RegExp(
  axis.source +
    /\s*(?:\(\s*)?(?:(?:to|at|is|of|a|de|di|em|ate|e|:|=)\s*)?/u.source +
    angle.source +
    "|" +
    angle.source +
    /\s*(?:(?:of|for|in|de|di|em|no|para|per)\s+)?/u.source +
    axis.source,
  "gu",
);

function bounds(text: string) {
  const values = new Map<string, Set<number>>();
  for (const [, before, afterValue, beforeValue, after] of fold(text).matchAll(
    pair,
  )) {
    const label = before ?? after;
    const key =
      label.startsWith("roll") || label.startsWith("rola") ? "roll" : "pitch";
    const set = values.get(key) ?? new Set<number>();
    set.add(Number((afterValue ?? beforeValue).replace(",", ".")));
    values.set(key, set);
  }
  return values;
}

export function contradictsAngleBound(
  statement: string,
  citedBodies: string[],
) {
  if (!statement.includes("±")) return false;
  const facts = bounds(citedBodies.join("; "));
  for (const [key, values] of bounds(statement)) {
    const expected = facts.get(key);
    if (
      expected?.size === 1 &&
      [...values].some((value) => !expected.has(value))
    )
      return true;
  }
  return false;
}
