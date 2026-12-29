# Spec: Starter beats become Setup, Confrontation, Resolution

> Status: Implemented (PR #94 — https://github.com/r41ph/nudo/pull/94)
> Branch: `feat/plot-beat-names`
> Depends on: `docs/specs/plot.md` (§7.2), `docs/specs/internationalisation.md` (Starter content)
> Small enough for one PR, so the tasks are in this file.

## 1. Objective

**Start plot** creates three beats: Beginning, Middle, End. Change them to **Setup, Confrontation, Resolution**.

Why: Nudo is named after the _nudo_, the confrontation in a three-act story. The marketing site and its docs use these names, and "Confrontation" tells a writer more about what belongs in the column than "Middle" does.

## 2. Behaviour

- In English, new plots start with "Main plot" and the beats Setup, Confrontation, Resolution, in that order.
- Spanish doesn't change: it already uses Planteamiento, Nudo, Desenlace.
- **Existing plots don't change.** Never rename a beat a writer already has, even one still called "Middle".
- `start_plot` doesn't change, so there is no migration.

## 3. Repository facts

| Question | Answer from the repo (at `000d254`) |
| --- | --- |
| Where the names live | `starter.beats` in `apps/web/src/locales/en-GB.json`. The web app sends them to `start_plot`, which takes them as an argument since migration `030` |
| Tests on the names | `apps/web/src/features/plot/hooks/use-plot-mutations.test.ts`, `e2e/fixtures/plot.ts`, `e2e/tests/plot.spec.ts` |
| Docs on the names | `docs/specs/plot.md`, the decisions table and §7.2 |

The keys stay `beginning`, `middle` and `end`: they describe the position, which holds in every language.

Other web tests and `plot.integration.test.ts` use Beginning/Middle/End as their own sample data. They don't depend on the language file, so **leave them**.

## 4. Tasks

### Task 1: Names

- [x] Change the `en-GB` case in `use-plot-mutations.test.ts` to expect the new names. Run it and see it fail.
- [x] Change the three values in `en-GB.json`.

**Verify:** `pnpm test:web use-plot-mutations locales`

### Task 2: E2E and docs

- [x] Update the names in `e2e/fixtures/plot.ts` (comment and assertion).
- [x] In `e2e/tests/plot.spec.ts`, update the header assertions and `Show Middle` → `Show Confrontation`.
- [x] Update `docs/specs/plot.md`.

**Verify:** `CI=1 pnpm test:e2e plot`

### Task 3: Release

- [ ] Ask Ralph before pushing. Merging to `main` releases it.
- [ ] After release, start a plot in a new project in production and check the names.

## 5. Success criteria

- [x] A new plot in English shows Setup, Confrontation, Resolution.
- [x] No existing beat was renamed: the change has no SQL.
