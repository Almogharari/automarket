# AutoMarket

Professional Israeli vehicle classifieds marketplace.

## Repository status

- Default branch `main` has the earlier project/recovery state.
- Branch `recovery/v4.9.49-verified` records the latest verified workspace recovery and test results.
- The complete v4.9.49 workspace ZIP is currently verified in the ChatGPT Library, not yet imported into this GitHub repository.
- Do not treat this repository as a complete v4.9.49 application backup until the source tree has been imported and read back.

## Verified workspace

- Version: `4.9.49`
- Archive: `AutoMarket_v4_9_49_workspace.zip`
- Size: `5,524,503 bytes`
- SHA-256: `e2093780a35740c28b038f5918a8ebc7f4450db620373b3f5c6991adc0085746`
- Validation: 192 tests passed; UI and continuity checks passed; doctor reported one expected warning because local `.env` is absent.

## Product direction

- Polished, Hebrew-first, RTL, mobile-first vehicle marketplace for Israel.
- Focus on listing, searching, filtering, and managing vehicle ads; this is not a CRM.
- Dealer tools remain simple.
- Distinguish seller-provided claims from independently verified facts.
- An advertised price is an asking price, not a confirmed transaction price.
- Do not score or judge a buyer's choice.
- Future phase: iOS and Android apps reusing the backend/API where practical.

See [PROJECT_CHECKPOINT.md](PROJECT_CHECKPOINT.md) and [CONTINUITY_PROTOCOL.md](CONTINUITY_PROTOCOL.md) before making changes.
