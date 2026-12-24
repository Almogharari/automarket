# AutoMarket — Project Checkpoint

Last updated: 2026-12-24
Repository: Almogharari/automarket
Default branch: main
Canonical editable source: workspace/
Current workspace version: v4.9.70

## Latest verified state
- Latest source commit: 76a67cc37bf014fb41dc0c6e40ecfe6455e6d4f1 (main).
- Workspace validation recorded in the current checkpoint: GitHub Actions #325 — 241 tests passed, 0 failed, 0 skipped; Docker Compose production-container build/startup, health and persistent SQLite/image storage checks passed; WebKit #83 passed.
- Latest automatic backup: GitHub Actions #331 — completed SUCCESS on 2026-12-24; all seven substantive job steps passed, including reconstruct/validate/package, production-container smoke test, persistence to main/workspace, permanent release publication and secondary artifact upload.
- Latest backup release: https://github.com/Almogharari/automarket/releases/tag/backup-331-76a67cc
- Release contains AutoMarket_v4_9_70_workspace.zip (4,432,809 bytes) and its .sha256 sidecar.
- The latest backup is based on source commit 76a67cc. Do not roll back to the older v4.9.69 checkpoint or earlier commits.

## Remaining before launch
1. Physical iPhone/Safari acceptance: forms, menus, photo upload, sign-in and cellular network behavior.
2. Public production deployment: choose hosting provider, domain, persistent volume and production secrets; no public deployment is confirmed.
3. External services: choose/connect payment, email and SMS providers; in-app notifications work independently.
4. After access and configuration are available, run production end-to-end smoke tests.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first; not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability. Seller declarations remain distinct from independently verified facts.

## Source and continuity
- GitHub repository Almogharari/automarket, branch main, directory workspace/ is the only editable source of truth.
- Latest successful release backup is the durable recovery archive; chat history is not authoritative.
- Every meaningful development batch must add regression tests, update checkpoint/report files, commit to GitHub and wait for successful Actions + release backup verification.
- Never stop while required checks are queued/running. Poll until terminal status; fix failures and rerun before reporting completion.
- User cannot install/use npm locally on the Windows machine; use GitHub Actions with Node.js 22+.
- Continue in large end-to-end batches, with concise Hebrew progress updates. Do not ask the user to upload ZIPs or repeat completed work.
