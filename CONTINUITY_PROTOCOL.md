# AutoMarket — continuity and recovery protocol

## Single source of truth
- Public GitHub repository `Almogharari/automarket`, branch `main`, and `workspace/` are canonical.
- The latest successful GitHub Release backup is the durable recovery archive. It must include both ZIP and SHA-256 sidecar.
- Chat history and temporary runtime files are never authoritative.
- Root `PROJECT_CHECKPOINT.md` is the fast handoff; `workspace/PROJECT_CHECKPOINT.md`, `CHANGELOG.md`, `TEST_REPORT.md`, package version, server version, preview and tests describe the actual source.

## Cost and provisioning constraint
- Continue coding, testing and source backups through GitHub Actions without paid services when requested.
- Never create paid accounts, provision hosting/object storage, deploy publicly or incur charges without the user's explicit approval.
- GitHub Releases back up source only, not live customer records or uploaded photos.

## Mandatory development batch
1. Read this protocol, both checkpoints, current workspace source and relevant tests before editing.
2. Make changes inside `workspace/` unless changing repository automation or root handoff documentation.
3. Add regression tests for changed behavior.
4. Run `npm run validate` with Node.js 22+ in GitHub Actions. User's Windows machine must not be required to install npm.
5. Update `CHANGELOG.md`, `PROJECT_CHECKPOINT.md`, `TEST_REPORT.md` and version metadata when appropriate.
6. Commit source and documentation to `main`.
7. Wait for every required GitHub Actions check to reach a terminal state. If pending, poll; if failed, inspect logs, fix and rerun. Never report success based on a queued/running job.
8. Verify the newest release ZIP and SHA-256 sidecar exist and match the successful run before reporting backup complete.
9. Only then give the user a short status update.

## New-chat recovery / handoff
At the start of EVERY new chat:
1. Read root `CONTINUITY_PROTOCOL.md` and `PROJECT_CHECKPOINT.md` from GitHub main.
2. Read `workspace/PROJECT_CHECKPOINT.md`, `CHANGELOG.md`, `TEST_REPORT.md` and package version from the current main branch.
3. Inspect the latest commit, latest successful Actions runs (including all jobs/steps), and latest GitHub Release with both backup assets.
4. Compare source commit, checkpoint, validation run and release; if they differ, resolve the mismatch before editing.
5. Treat any newer unverified commit as pending work, not as a verified release.
6. Continue from the newest verified workspace. Never rebuild or repeat completed features.
7. Do not ask the user to upload archives; use GitHub directly.

## ChatGPT conversation length safeguard
- ChatGPT may impose a hard maximum conversation length. No assistant can disable or guarantee prevention of that platform limit.
- Therefore, do not use chat history as the project's working memory.
- After EACH meaningful development batch, commit a durable handoff update to root `PROJECT_CHECKPOINT.md` and update `workspace/PROJECT_CHECKPOINT.md` plus `TEST_REPORT.md` as applicable.
- Keep root checkpoint concise and immediately actionable: current version, verified commit, test result, latest successful backup/release, exact remaining work and next action.
- Before a chat becomes long, finish the current batch, wait for checks and backup to finish, then update and commit the handoff. Do not leave an undocumented half-finished state.
- If the platform displays the maximum-length notice, start a new chat and paste the short handoff prompt from `CHAT_HANDOFF.md`. The new chat must verify GitHub live before continuing.
- Do not promise that the UI warning will never appear; guarantee instead that project state is recoverable and work is not lost or restarted.

## Backup naming
The workspace package version determines the archive name: `AutoMarket_v<version_with_underscores>_workspace.zip`. Use unique run-based release tags. Never overwrite an earlier release.

## Product constraints
AutoMarket is a focused Israeli vehicle classifieds marketplace, not a CRM. Preserve package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability; seller claims remain distinct from independently verified facts.

## Honest limitations
Backups preserve committed source; they do not prove physical-device acceptance or public deployment. Secrets and local `.env` files are excluded. Never claim unverified features or tests.
