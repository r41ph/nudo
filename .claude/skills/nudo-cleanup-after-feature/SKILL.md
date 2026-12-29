---
name: nudo-cleanup-after-feature
description: Clean up after a merged feature - remove its worktree, branches (local and remote), Docker containers and volumes, move its Nextcloud Deck cards to DONE, then update local main, dependencies and databases. Use when the user says a feature's PR is merged, a feature is finished, or asks to clean up branches or worktrees or get ready for the next feature. Always shows a table and waits for approval before changing anything.
argument-hint: '[branch-or-PR-number]'
---

# Cleanup after a feature

Feature to clean up (branch or PR number): $ARGUMENTS

If that is blank, use the feature from the conversation. If it's still unclear,
list the worktrees and branches whose PR is merged and ask which one.

Run every command from the main checkout, not the feature's worktree: a session
sitting in a removed worktree loses its working directory.

## 1. Inspect (change nothing)

Only `git fetch --prune` and read-only commands are allowed here.

- **PR:** `gh pr view <branch-or-number> --json number,title,body,state,headRefName,headRefOid`
  must say `MERGED`.
- **Unsaved work:** the worktree's `git status --short` must be empty, and the
  local branch tip must equal the PR's `headRefOid`. Don't use
  `git branch --merged`: PRs are squash-merged, so it never lists them. Also
  check `git stash list` for stashes made on the branch.
- **Main checkout:** must be on `main`, clean, and not ahead of `origin/main`.
- **Git leftovers:** the worktree, local branch, remote branch, and any backup
  tags made for the feature.
- **Docker leftovers:** the compose project is normally the worktree's folder
  name in lowercase. Confirm it with
  `docker ps -a --filter label=com.docker.compose.project=<project>` and the
  same filter on `docker volume ls`. Include stopped containers, and volumes
  that no longer have a container.
- **Processes and databases:** dev servers or Storybook running from the
  worktree, and temporary databases created for the feature.
- **Updates:** how far `main` is behind `origin/main`, whether the lockfile
  changes, and which migrations on `origin/main` are missing from the
  `pgmigrations` table in `nudo` and in `nudo_test`.
- **Deck cards:** on the `—nudo.` board in Nextcloud Deck, use the cards named
  in the PR, the spec or the memory notes, then open cards whose title matches
  the feature. Read a card's description before calling it finished. If part of
  its work is still open, leave it where it is and report it as a follow-up. If
  Nextcloud can't be reached, say so under the table and carry on without it.

## 2. Show the table and wait

If a check fails (PR not merged, unsaved work, main checkout not clean, a
database with migrations that aren't on `main`), say what is wrong in a line or
two instead of showing the table. Remove nothing and ask how to proceed.

Otherwise send only this, with real values:

> **Cleanup: `plot-export`** (PR #95, merged ✅, no unsaved work ✅)
>
> |     | What                                  | Action                                 |
> | --- | ------------------------------------- | -------------------------------------- |
> | 🗑️  | Worktree `nudo-worktrees/plot-export` | Remove                                 |
> | 🗑️  | Local branch `plot-export`            | Delete                                 |
> | 🗑️  | Remote branch `plot-export`           | Delete                                 |
> | 🗑️  | Container `plot-export-postgres-1`    | Stop and remove                        |
> | 🗑️  | Volume `plot-export_pgdata`           | Delete, **including its data**         |
> | 🔄  | Local `main`                          | Update, 3 commits behind               |
> | 🔄  | Dependencies                          | Install                                |
> | 🔄  | Databases `nudo` and `nudo_test`      | Run 1 new migration: `031_plot-export` |
> | 📋  | Deck card 230 "Export the plot"       | Move from DOING to DONE                |
>
> Go ahead with this cleanup?

- One row per real change; leave out rows with nothing to do. Tags, processes
  and temporary databases get a row when they exist.
- One row per Deck card. If the match is a guess, add "(possible match)" after
  its title.
- Then stop. Continue only after the user approves this table. "The PR is
  merged" is a reason to show it, not approval. If they exclude a row, skip it.

## 3. Clean up

Do only what the approved table lists, in this order. If something new turns
up, ask before removing it.

1. Stop the feature's processes by exact PID. `pkill -f` patterns also match the
   calling shell. Drop its temporary databases.
2. `docker compose -p <project> down -v`. **Never run this for the project
   `nudo`**: it would delete the main development database.
3. `git worktree remove <path>`. If it refuses, find out why; don't add
   `--force`.
4. `git branch -D <branch>` (`-d` refuses squash-merged branches), and
   `git tag -d <tag>` for backup tags.
5. `gh api -X DELETE repos/{owner}/{repo}/git/refs/heads/<branch>`, then
   `git fetch --prune`. `git push --delete` fails on the pre-push hook; don't
   work around it with `--no-verify`.
6. `git pull --ff-only` on `main`.
7. `pnpm install --frozen-lockfile`, then `pnpm typecheck`. An install over an
   older `node_modules` can leave a package out. If the typecheck can't find a
   package, delete every workspace's `node_modules`, install again and recheck.
   Report any other type error instead of fixing it.
8. `pnpm docker:up` if Postgres isn't running, then `pnpm db:migrate` (`nudo`)
   and `pnpm test:db:setup` (`nudo_test`). Local databases only: production
   migrates itself on deploy.
9. Move the approved Deck cards to the top of the DONE stack with
   `deck_reorder_card` (`order: 0`). Look the stack ids up on the board.

## 4. Verify and report

Check that the removed items are gone, `main` matches `origin/main` with a clean
working tree, both databases have the latest migration, the Deck cards are in
DONE, and CI on `main` passed.

Report in one or two lines: the result, anything that failed or was skipped, and
follow-ups still open for the feature (post-deploy checks, Deck cards). Update
the feature's memory note if it has one.
