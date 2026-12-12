# AGENTS.md

## Agent skills

### Issue tracker

Issues are tracked in this repo's GitHub Issues (`umble/research-web-game-dev`), via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context for now: one `CONTEXT.md` and `docs/adr/` at the repo root, both created lazily. This repo is planned to become a monorepo. When it does, switch to multi-context: a root `CONTEXT-MAP.md` that points to one `CONTEXT.md` per package. See `docs/agents/domain.md`.
