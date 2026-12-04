---
name: pickup-quick
description: Wait for a handover from a retiring session, then continue its work at once from the handover document alone. Reads no thread and asks no questions. Run only when the user asks.
disable-model-invocation: true
---

# Pickup: quick mode

- Mode: **quick**
- Your session ID (the key): `${CLAUDE_SESSION_ID}`
- Plugin root: `${CLAUDE_PLUGIN_ROOT}`

Read `${CLAUDE_PLUGIN_ROOT}/shared/pickup.md` and follow Phase A now. Follow Phase B when the handover arrives.

## Gap-filling rules for quick mode

- Work from the handover document and memory only. Do not search the thread, do not ask the retiring session, and do not ask the user.
- Where something is unclear, take the safe, reversible choice and record it under "Decisions made after pickup".
- Never do anything destructive or irreversible without the user, such as deleting data, force-pushing, publishing or sending messages outside this machine. Leave those as open items for the user.
