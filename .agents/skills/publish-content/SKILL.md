---
name: publish-content
description: Coordinate an exact reviewed portfolio CV, course or project release after one bounded owner approval. Also supports protected rehearsal and explicit withdrawal. Accepts English, Italian, and Brazilian Portuguese requests.
---

# Publish reviewed content

Read the repository [instructions](../../../AGENTS.md) and [routine publication runbook](../../../docs/hosted-mvp-release.md#routine-publication-m2-13).

1. Recover the private review directory and exact candidate ID. Before asking for approval, run the read-only `publish-content.py review` procedure using permitted existing access. Present its corpus estimate, maximum requests, tokens and cost, chat continuity, verified PDF identities, and any mandatory operator action alongside the actual preview links. Report a blocked readiness check before asking for publication authority.
2. Accept “I approve this revision. Publish it.” when it unambiguously refers to that displayed handoff. Record the actual message reference in both private decision entries with the handoff digest as documented. A material change requires renewed review.
3. Use the owner-local `publish-content.py publish` command within the authorized execution capability. It coordinates guarded admission, protected PR checks and merge, staging, Actions promotion of the exact eligible deployment, and public verification under the same approval. Use the same command after interruption. Keep the writer owner-local and the Vercel token in protected Actions. Report the exact blocker if credential custody or a failed cutover requires an operator.
4. Report the verified candidate, corpus, PR, revision, staging run, deployment, actual usage if known, and recovery archive. Follow the [operator fallback](../../../docs/hosted-mvp-release.md#routine-coordinated-publishing-m2-10) for a protected rehearsal or uncertain outcome requiring an operator. Use the [urgent withdrawal procedure](../../../docs/hosted-mvp-release.md#owner-operated-urgent-withdrawal) for explicit withdrawal.

This Skill carries no approval, credential or hosted execution authority.

When multiple content edits belong in one release, combine their exact private reviews with `select-publication.ts combine` and present the combined ID. If an intentional embedding-space change is needed, include it in that review with `--allow-fingerprint-transition` so its old and new fingerprints and full workload are bound to the same decision.
