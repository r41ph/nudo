# Implementation Plan: Accessibility Constraints

> Spec: `docs/specs/quality-constraints-accessibility.md` (Draft)
> Map: `docs/specs/quality-constraints.md` (module `accessibility-constraints`)
> Tasks: `docs/specs/quality-constraints-accessibility.tasks.md`
> Followed by: `docs/specs/accessibility-remediation.md`

## Overview

One PR (`feat/accessibility-constraints`, worktree
`../accessibility-constraints`): the rule, the four gates with their
baselines, and the CI jobs. It fixes no existing violation; the baseline
records them for `accessibility-remediation`.

Order: tooling and the Storybook runner first (nothing can be measured
without them), then each gate seeded from its own first run, then the rule
(written once the gates and baseline files exist, so it can name them),
then CI.

## Architecture decisions

- **Seed each baseline from a run on this branch's base**, never by hand,
  and commit it with the gate that reads it. No fix lands in this PR, so
  the baseline matches `main` exactly.
- **Narrowest suppression each tool supports.** ESLint bulk suppressions
  count per file and rule. Stories turn off only their failing rule ids.
  E2E matches rule ids exactly per screen. Lighthouse turns off single
  audits per URL. None of them suppresses a whole story, page or category.
- **Test infrastructure isn't a violation.** `main-editor.stories.tsx`
  fails to import in the Vitest browser run; that is fixed here, because a
  story that can't load can't be baselined.
- **One tag set everywhere:** `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`,
  `wcag22aa`. Lighthouse runs its own audit list.

## Risks

| Risk                                                                                | Mitigation                                                                                          |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Vitest browser provider wants a newer Chromium than the arm64 cache has             | Settle it in Task 1 and write the fix into CLAUDE.md.                                               |
| ESLint bulk suppressions interact badly with lint-staged's precommit config         | Check that a commit touching a suppressed file passes pre-commit; adjust the suppressions location. |
| Lighthouse's `lighthouse:recommended` preset asserts beyond accessibility           | Collect the accessibility category only and assert its audits explicitly if the preset leaks.      |
| Axe results differ between local and CI Chromium (fonts, rendering → contrast)      | Seed the e2e and Storybook baselines from the CI run if they differ, and note it in the PR.         |
| CI workflow changes can't be merged through the GitHub API (no `workflow` scope)    | Merge in the GitHub UI.                                                                             |

## Verification checkpoints

- After each gate task: the gate passes on the branch, and fails on a
  temporary new violation of its kind.
- End: each CI job has gone red on a deliberate violation and green on its
  revert, and every success criterion in the spec is ticked.

## Baseline

The measured findings are in `docs/specs/accessibility-remediation.plan.md`.
This PR replaces them with the seeded baseline files.
