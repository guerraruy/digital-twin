---
name: update-cv
description: Prepare an owner-requested portfolio CV or CV translation edit for private review with localized pages, A4 PDFs, and an exact candidate ID. Accepts English, Italian, and Brazilian Portuguese requests.
---

# Update the CV

Read the repository [instructions](../../../AGENTS.md), the [CV locale workflow](../../../README.md#cv-locale-bundles-and-editorial-review), and the [private CV review procedure](../../../README.md#private-cv-revision-review-m2-04).

1. Resolve the requested change against `content/cv.md`. Ask only for essential missing facts or ambiguous intent. Preserve stable IDs and untouched facts. Use only confirmed professional facts and approved contact channels. Keep personal telephone information out of all inputs and outputs.
2. Copy the canonical CV to an owner-only directory outside the checkout. Edit only the affected content. Prepare existing locale field-edit JSON for changed or new target text, including affected SEO fields. For a translation-only change, use just the affected locale's edit file. The private command uses the same offline synchronization as `translate:cv` and preserves unchanged reviewed fields. Let it compute hashes and draft state. Keep canonical inputs and generated bundles in the checkout untouched during review.
3. Run `npm run cv:review -- prepare` with the applicable `--cv`, repeated `--edits` and a short English `--summary`. Use `--manifest` only for an intended CV registration change. Pass `--reuse` with the previous private review directory when available. The command also checks the public PDF set and verifies matching bytes before reuse. Resolve any fallback fields and prepare a complete candidate before asking for approval.
4. Use `npm run cv:review -- status <review-directory>` to verify the candidate and PDFs, then `npm run cv:review -- open <review-directory>` to serve the actual loopback previews. Assemble one handoff with the candidate ID, readable diff, three local page links, three openable PDF paths, and translation and PDF impact. Keep the snapshot and receipt in owner-only storage.
5. For a publication-ready candidate, use the [publication assessment](../../../docs/hosted-mvp-release.md#routine-publication-m2-13) before requesting the owner's decision. Show the bounded workload, eligibility and cutover mode with the visual handoff. “I approve this revision. Publish it.” authorizes both decisions for that exact handoff. Continue through [publish-content](../publish-content/SKILL.md). For review-only requests, retain the exact editorial decision without assuming publication authority. Synthetic demonstrations leave both decisions empty.
