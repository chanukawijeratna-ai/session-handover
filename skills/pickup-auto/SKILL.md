---
name: pickup-auto
description: Wait for a handover from a retiring session, fill gaps from the retiring session and its thread, then continue without asking the user anything. For when the user is away. Run only when the user asks.
disable-model-invocation: true
---

# Pickup: auto mode

- Mode: **auto**
- Your session ID (the key): `${CLAUDE_SESSION_ID}`
- Plugin root: `${CLAUDE_PLUGIN_ROOT}`

Read `${CLAUDE_PLUGIN_ROOT}/shared/pickup.md` and follow Phase A now. Follow Phase B when the handover arrives.

The user may be away for hours. Nobody will answer a question, so never ask one.

## Gap-filling rules for auto mode

- After reading the handover document, list the gaps that matter for the next steps. Fill them in the order given in "How to fill gaps": ask the retiring session, then search the thread, then revive the retiring session if it has closed.
- **Never ask the user.** Do not use AskUserQuestion, and do not end a turn on a question. Remind the retiring session not to ask its user either.
- For a real decision that is still open after that, take the safe, reversible choice, record it with its reason under "Decisions made after pickup", and keep working. If an answer from the retiring session arrives later and changes things, adjust and record that too.
- Never do anything destructive or irreversible without the user, such as deleting data, force-pushing, publishing or sending messages outside this machine. Leave those as open items for the user.
