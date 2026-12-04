---
name: pickup-assisted
description: Wait for a handover from a retiring session, fill gaps from the retiring session and its thread, then ask the user about anything still unclear before continuing. For when the user is present. Run only when the user asks.
disable-model-invocation: true
---

# Pickup: assisted mode

- Mode: **assisted**
- Your session ID (the key): `${CLAUDE_SESSION_ID}`
- Plugin root: `${CLAUDE_PLUGIN_ROOT}`

Read `${CLAUDE_PLUGIN_ROOT}/shared/pickup.md` and follow Phase A now. Follow Phase B when the handover arrives.

## Gap-filling rules for assisted mode

- After reading the handover document, list the gaps that matter for the next steps. Fill them in the order given in "How to fill gaps": ask the retiring session, then search the thread, then revive the retiring session if it has closed.
- The retiring session never asks the user. You are the only one who does.
- **Only if gaps remain** that would change what you do, ask the user once with AskUserQuestion: up to four questions, each with concrete options and your recommendation first. Explain briefly what you found and why it is still open. If no gaps remain, do not ask; just start.
- Record the user's answers under "Decisions and why" in the handover document.
