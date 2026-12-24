# AutoMarket — Project Checkpoint

Last updated: 2026-12-24
Repository: Almogharari/automarket
Default branch: main
Canonical editable source: workspace/
Application version: v4.9.70

## Latest verified state
- Continuity handoff commit: 09af6f9d40903cbadc8aa66c6dec885d00ddf3ac.
- GitHub Actions #334: SUCCESS; all seven substantive steps passed, including reconstruct/validate/package, production-container smoke test, persisting the workspace, publishing a permanent release and secondary artifact upload.
- Latest verified backup release: https://github.com/Almogharari/automarket/releases/tag/backup-334-09af6f9
- Release contains AutoMarket_v4_9_70_workspace.zip and its .sha256 sidecar.
- Latest full application test report: Actions #325 — 241 passed, 0 failed, 0 skipped; WebKit #83 passed.
- Continuity protocol, recovery checklist and new-chat handoff are committed in the repository.

## Remaining before launch
1. Physical iPhone/Safari acceptance: forms, menus, photo upload, sign-in and cellular network behavior.
2. Public production deployment: choose hosting provider, domain, persistent volume and production secrets; no public deployment is confirmed.
3. External services: choose/connect payment, email and SMS providers; in-app notifications work independently.
4. Configure off-site encrypted customer-data backups and test restore after selecting hosting/object storage.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first; not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability. Seller declarations remain distinct from independently verified facts.

## Source and continuity
- GitHub repository Almogharari/automarket, branch main, directory workspace/ is the only editable source of truth.
- At every new chat, read CONTINUITY_PROTOCOL.md, this checkpoint, CHAT_HANDOFF.md and workspace checkpoint/report files; verify latest Actions and release before editing.
- Every meaningful development batch must add regression tests, update checkpoint/report files, commit to GitHub and wait for successful Actions + backup verification.
- Never stop while required checks are queued/running. Do not claim tests passed without terminal success.
- User cannot install/use npm locally on Windows; use GitHub Actions with Node.js 22+.
- Continue in large end-to-end batches, concise Hebrew updates. Never ask the user to upload ZIPs or repeat completed work.
