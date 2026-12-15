# Import the verified v4.9.49 workspace into GitHub

This is a one-time handoff for the complete source tree. The connected GitHub actions available in this workspace can create text files and Git objects, but cannot transfer a local ZIP/file directly. Therefore the binary archive and full source tree have not been pushed by the assistant.

## Verified source

- Archive: `AutoMarket_v4_9_49_workspace.zip`
- SHA-256: `e2093780a35740c28b038f5918a8ebc7f4450db620373b3f5c6991adc0085746`
- Embedded Git commit: `dd1e1ac` (`Record v4.9.49 validation and backup status`)
- Tracked source files: 48 (plus the ignored backup manifest)
- Full validation: 192 tests passed; 0 failed; UI and continuity checks passed.

## Push the workspace as a separate branch

After downloading the ZIP from the ChatGPT Library and extracting it, open a terminal in the extracted `AutoMarket_v4_9_49` folder and run:

```bash
git remote add origin https://github.com/Almogharari/automarket.git
git fetch origin recovery/v4.9.49-verified
git push -u origin HEAD:workspace/v4.9.49
```

If `origin` already exists, skip the first command. GitHub will ask you to authenticate if needed. This creates a separate source branch and preserves both the existing `main` and recovery branch; it does not force-push or overwrite either.

Then verify on GitHub that `workspace/v4.9.49` contains `server.mjs`, `public/index.html`, `package.json`, `test/`, and `scripts/`. Run `npm ci` if a lockfile is present, otherwise `npm install`, then `npm run validate`.

Do not merge into `main` until the branch has been read back and validated.
