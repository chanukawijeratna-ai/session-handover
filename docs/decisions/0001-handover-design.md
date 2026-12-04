# 1. Handover design

Date: 2026-12-04. Status: accepted.

## Context

Long Claude Code sessions degrade, and compaction can drop details that matter. We want a clean new session that continues the work without losing important context, including when the user is away for hours.

## Decision

- **Key.** The pickup session shows its session ID (`${CLAUDE_SESSION_ID}`) as the key. Retire resolves that ID to a session name through `~/.claude/sessions/*.json` and sends with SendMessage by name. Names are the documented address; IDs are unique, while names can clash or change.
- **Retiring session stays open as a consultant.** It answers the pickup session's questions, does no project work and never asks the user anything, in any mode. Asking a live session is cheaper and more accurate than reading its transcript.
- **Gap-filling order.** Ask the live session first, then search the transcript with `scripts/thread.js`, then revive a closed session headless with `claude -p --resume <id> --fork-session --no-session-persistence --tools Read,Grep,Glob`.
- **Timing is agreed with the user.** The options are now, the next checkpoint, when the current task is done, or a clock time through a one-shot CronCreate job. The user may propose their own timing.
- **Where things go.** Lasting facts go to auto-memory only, not CLAUDE.md. Task state goes to `.claude/handovers/`, which is gitignored.
- **All skills are manual only** (`disable-model-invocation: true`), so Claude never retires or picks up on its own.
- **No PreCompact hook.** The user decides when to retire, which may well be after a few compactions.

## Alternatives considered

- **Compaction.** Lossy, and the user cannot choose what survives.
- **Transcript reading only.** The format is internal and unstable, and it cannot answer "why" as well as the session that made the choice.
- **Addressing by session name as the key.** Shorter, but not unique and not stable.
- **Changing settings automatically so messages are accepted.** Rejected; the README explains the setup and the pickup skills only warn.

## Consequences

- Delivery depends on both sessions' permission modes or on `crossSessionInbound`. This is a setup step the user must get right before leaving.
- Reviving only works from the retiring session's folder (tested: from another folder `--resume` reports "No conversation found").
- `thread.js` and the session lookup depend on internal file formats and may need updates as Claude Code changes.
