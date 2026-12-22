# Common Reach

## Automatic delivery

The owner has authorized Codex to commit and push completed changes to
`neromike/Common-Reach` without asking again for each task. Apply this
workflow to implementation tasks unless the user gives different instructions.
Questions, reviews without edits and tasks with no changes need no commit.

1. Check the branch, remote and working tree before editing. Keep unrelated
   changes and existing staged work out of the task commit.
2. Run `npm run verify` from the repository root after the final edits. It
   builds the game and runs the full Playwright suite on the local build.
   Leave `SITE_URL` unset. If Playwright's Chromium is missing, set
   `CHROMIUM_PATH` to an installed Chrome or Chromium executable.
3. Fix failures and rerun verification. If verification remains blocked,
   preserve the edits and report the blocker without committing or pushing.
4. Stage only the task's files or hunks, including relevant tests and docs.
   Inspect the staged diff and run `git diff --cached --check`. Exclude
   secrets, generated builds, dependencies and test output. Commit with a
   concise message describing the completed change.
5. On the default branch, run `git push origin main`. If the user chose a
   feature branch, push that branch to the same name on origin instead.
   Never force-push, publish unrelated local commits or overwrite remote
   work. If the remote diverged, preserve the commit and report the conflict.
6. Verify the remote branch contains the commit. For `main`, check the
   GitHub Actions Pages run for that revision. Report the commit hash,
   checks, push and deployment status, including any unverified steps.

The Pages workflow builds and tests pushes to `main` before publishing
`dist/`. See [README.md](README.md) for setup and [docs/simulation.md](docs/simulation.md)
for the game architecture.
