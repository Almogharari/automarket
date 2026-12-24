# AutoMarket — new chat handoff

Continue the existing AutoMarket project. Do not restart, rebuild completed features, or rely on chat history alone.

1. Open and read the current files from GitHub main:
   - CONTINUITY_PROTOCOL.md
   - PROJECT_CHECKPOINT.md
   - CHAT_HANDOFF.md
   - workspace/PROJECT_CHECKPOINT.md
   - workspace/CHANGELOG.md
   - workspace/TEST_REPORT.md
2. Verify the latest main commit, latest GitHub Actions run and every job/step, and latest GitHub Release. Confirm the release contains both ZIP and SHA-256 sidecar.
3. Compare the source commit, workspace version, test report and backup. Resolve any mismatch before changing code.
4. Continue from the latest verified state, using large end-to-end batches. Add regression tests and update checkpoint/report files.
5. Wait for all checks to finish. Fix failures and rerun. Never claim a running check passed.
6. Commit to GitHub. Verify the new successful backup release before reporting completion.
7. The user cannot install npm on their Windows machine; run validation in GitHub Actions with Node.js 22+.
8. Keep explanations short and report only verified results. Preserve AutoMarket's scope as a simple Israeli vehicle marketplace, not a CRM.

Current verified handoff (2026-12-24): workspace v4.9.70; latest source commit 76a67cc37bf014fb41dc0c6e40ecfe6455e6d4f1; validation recorded as 241 passed / 0 failed / 0 skipped (Actions #325); latest backup Actions #331 SUCCESS; release backup-331-76a67cc:
https://github.com/Almogharari/automarket/releases/tag/backup-331-76a67cc

Important: ChatGPT may still show its platform maximum-length notice; that limit cannot be disabled from a conversation. The durable GitHub handoff is designed so a new chat can resume without losing project state.
