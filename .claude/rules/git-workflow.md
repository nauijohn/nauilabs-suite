# Git workflow

These rules apply to every change in this repository, made by a person or by an agent.

## 1. Always work in a worktree under `.worktrees/`

- Never edit, commit or run feature work in the main checkout. Each piece of work gets its own worktree.
- Worktrees live in `.worktrees/<branch-name-with-dashes>`. The folder is gitignored.
- One worktree per branch; remove it once its PR is merged.

## 2. Always branch from `dev`

- Every new branch starts from the latest **remote** `dev`, never from `main` or from another feature branch.
- Branch names: `feat/…`, `fix/…`, `refactor/…`, `chore/…`, `docs/…`, `test/…`.

```sh
git fetch origin
git worktree add .worktrees/feat-email-verification -b feat/email-verification origin/dev
cd .worktrees/feat-email-verification
bun install            # each worktree has its own node_modules
```

## 3. Always open a PR into `dev`, assigned to the owner

- Base branch: `dev`. Assignee: `@nauijohn`. Never push straight to `dev` or `main`.

```sh
git push -u origin feat/email-verification
gh pr create --base dev --assignee nauijohn --title "feat: …" --body "…"
```

- Before opening it, run `bun nx test @nauilabs/backend` (and typecheck) for the affected projects, and state the results in the PR body.
  Say plainly if any test fails.

## 4. Releases: `dev` → `main`

- `main` only changes through a PR from `dev`. It is also assigned to `@nauijohn`.

## 5. Clean up after merge

```sh
git worktree remove .worktrees/feat-email-verification
git branch -d feat/email-verification
```

## Never

- Force-push to `dev` or `main`.
- Merge a PR without the owner asking for it.
- Commit secrets: `.env`, `data/`, credentials.
