<p align="center">
  <img src="docs/images/hero.svg" alt="session-handover: hand a long Claude Code session's work to a fresh one, without compacting it away" width="100%">
</p>

A Claude Code plugin for the moment a session has gone on too long. Instead of compacting, you start a fresh session and hand the work across. The old session writes down what matters, saves lasting facts to project memory and messages the new session. The new one picks up from there and can still ask the old one questions.

> **Status: early (0.1.0).** Each part has been tried on its own, but a full handover between two live sessions has not yet been tested end to end. If something breaks, please [open an issue](https://github.com/chanukawijeratna-ai/session-handover/issues) with what you ran and what happened.

**Contents:** [Why not compact](#why-not-compact) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Pickup modes](#pickup-modes) · [Filling gaps](#how-the-new-session-fills-gaps) · [Setup](#check-your-setup) · [Install](#install) · [Tips](#tips) · [Files](#what-it-writes) · [Limits](#limits) · [FAQ](#faq) · [License](#license)

## Why not compact

Compaction squeezes the conversation into a summary that Claude writes for itself. You don't choose what survives, and small decisions ("we ruled out Redis because…") are the first to go.

| | `/compact` | session-handover |
| --- | --- | --- |
| **What carries over** | A summary Claude writes for itself | A handover document, memory updates and the full old thread |
| **Lost details** | Gone | Still reachable: the new session can ask the old one or search its thread |
| **Lasting facts** | Stay in the summary only | Saved to project memory for every future session |
| **When it happens** | When the context fills up | When you decide, at a point you agree with Claude |
| **Context afterwards** | Still carries the summary | Clean |

## Quick start

**1. Open a new session** in the same project folder and start a pickup mode. It shows a key and waits.

<p align="center">
  <img src="docs/images/ui-pickup.svg" alt="The new session shows its key, the retire command to paste, and a setup check" width="100%">
</p>

**2. In the old session, run the line it gave you.** The old session asks when to hand over and names its real work in the options, so you know exactly where it will stop.

<p align="center">
  <img src="docs/images/ui-retire.svg" alt="The old session asks when to hand over: at the next checkpoint, now, when the task is done, or at a clock time" width="100%">
</p>

**3. Leave it.** At the agreed moment the old session hands over, the new session confirms and carries on. You don't need to stay.

## How it works

<p align="center">
  <img src="docs/images/flow.svg" alt="Sequence of a handover between you, the retiring session and the pickup session" width="100%">
</p>

1. **You start the pickup session.** It shows its key (its session ID) and checks that a message from another session can reach it.
2. **You run retire in the old session** with that key. The old session finds the new one and checks that both sessions work in the same folder.
3. **You agree on timing together:** now, at the next checkpoint, when the current task is done, at a clock time, or anything else you suggest. From here on, nobody asks you anything.
4. **At that moment, the old session wraps up.** It finishes the agreed piece, saves lasting facts to auto-memory and writes `.claude/handovers/<date>-<id>.md`.
5. **It sends one message** to the new session. The message names the handover document, the next action and where the old transcript lives.
6. **The new session replies "received".** If no reply comes, the old session tells you and gives you the document's path, so you can paste it in by hand.
7. **The old session becomes a consultant.** It does no more project work and answers the new session's questions. It never asks you anything.

## Pickup modes

<p align="center">
  <img src="docs/images/modes.svg" alt="Pickup modes: quick reads no thread and never asks, auto reads the thread and never asks, assisted reads the thread and asks only if gaps remain" width="100%">
</p>

| Command | Reads the old thread | Asks you | Pick it when |
| --- | --- | --- | --- |
| `/session-handover:pickup-quick` | No | No | The work is simple and the handover document covers it. It starts at once. |
| `/session-handover:pickup-auto` | Yes | **Never** | You are leaving. It fills gaps itself, takes the safe choice when unsure and logs every choice for you. |
| `/session-handover:pickup-assisted` | Yes | Only if gaps remain | You are at the keyboard. It asks once, four questions at most, and skips asking if nothing is unclear. |

No mode deletes data, force-pushes, publishes or sends anything off your machine without you. Each one leaves those actions as open items.

## How the new session fills gaps

<p align="center">
  <img src="docs/images/gap-ladder.svg" alt="Gap filling order: handover and memory, ask the old session, search the old thread, revive the old session, then ask you" width="100%">
</p>

The new session starts with the cheapest source and climbs only when a gap still matters:

1. **The handover document and memory.** Every mode reads these, and quick mode stops here.
2. **Ask the old session**, if it is still open. Its context is already loaded, so the answer costs little.
3. **Search the old thread** with `scripts/thread.js`. The script prints your messages, Claude's replies, your answers to questions and anything you typed while Claude worked. It leaves out tool output.
4. **Revive the old session** if it has closed and the question needs its judgement ("why did we pick X?"). The new session runs a headless, read-only copy of the old conversation from its folder. The old transcript stays untouched, but the copy reloads the whole context, so the new session puts every question into one call.
5. **Ask you.** Assisted mode only, once.

## Check your setup

The handover travels as a message between two running sessions. Check these points before you leave a handover to run unattended.

- [ ] **Claude Code 2.1.234 or later on Windows**, or 2.1.224 or later on macOS, Linux and WSL2. Run `claude --version`.
- [ ] **Both sessions in the same project folder.** Auto-memory and transcripts live per folder.
- [ ] **Messages can get through** (see below).
- [ ] **Permission modes fit your plan** (see below).
- [ ] **Auto-memory is on.** If `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` is set, lasting facts go into the handover document only.
- [ ] **Both sessions stay open and the machine stays awake** until the new session confirms.

### Messages getting through

<p align="center">
  <img src="docs/images/delivery.svg" alt="Delivered when both sessions use the same kind of permission mode, held for approval otherwise, unless crossSessionInbound is set to accept" width="100%">
</p>

By default, Claude Code holds a message from another session for your approval when the two sessions run in different kinds of permission mode. The approval dialog closes after five minutes and drops the message. You have two ways to avoid that:

- **Run both sessions in the same kind of mode.** Both in bypass permissions, or both in a prompting mode (default, acceptEdits or auto).
- **Or accept local messages** in your user settings, `~/.claude/settings.json`:

  ```json
  { "crossSessionInbound": "accept" }
  ```

  Use user settings, not project settings: the documentation only promises that project settings can make delivery stricter. A message from another session can't approve a permission or run a slash command, so accepting is safe here.

The pickup skills read this setting and warn you. They never change it.

### Permission modes

A session that hits a permission prompt waits until someone answers it.

| You plan to | The new session needs | The old session needs |
| --- | --- | --- |
| Stay at the keyboard | Any mode | Any mode |
| Leave after starting `pickup-auto` | **Auto** or **bypass permissions** | Any mode |
| Leave before the old session hands over ("at the next checkpoint", "at 2am") | **Auto** or **bypass permissions** | **Auto** or **bypass permissions** |

`pickup-auto` only works unattended in auto or bypass-permissions mode. In any other mode, its first permission prompt stalls it until you come back.

## Install

```sh
claude plugin marketplace add chanukawijeratna-ai/session-handover
claude plugin install session-handover@session-handover
```

This installs it for your user, so every project gets the four commands. Sessions that are already open pick it up after `/reload-plugins`.

**Update** after a new version comes out:

```sh
claude plugin marketplace update session-handover
claude plugin update session-handover@session-handover
```

**Try a local copy** without installing:

```sh
claude --plugin-dir path/to/session-handover
```

**Remove** it with `claude plugin uninstall session-handover@session-handover`.

## Tips

- **Retire when the session starts to slip,** not at a fixed size. Watch for it forgetting earlier decisions, repeating work or having compacted once or twice already.
- **Pick the mode by where you will be.** Assisted if you're around, auto if you're leaving, quick when the document clearly covers the work.
- **After an auto pickup, read "Decisions made after pickup"** in the handover document. Each choice made without you sits there with its reason.
- **Keep the old session open for a while.** Asking it costs little. Reviving it after you close it costs a full reload.
- **Name sessions with `/rename`** when you run several at once, so you can tell them apart in `/peers`.

## What it writes

| Where | What |
| --- | --- |
| `.claude/handovers/<YYYY-MM-DD-HHMM>-<id>.md` | The handover document. Retire adds `.claude/handovers/` to `.gitignore` in git repositories. |
| `~/.claude/projects/<project>/memory/` | Lasting facts for every future session: your preferences, decisions and their reasons, gotchas. |

Nothing else. The plugin never changes your settings.

### Inside the handover document

| Section | What it holds |
| --- | --- |
| Goal | What you want in the end, and why |
| State right now | Done, in progress, not started, test results |
| Next action | The exact first step for the new session |
| Decisions and why | Every choice made so far, including your corrections |
| Tried and ruled out | Dead ends, so nobody retries them |
| Gotchas | Traps in the code, tools or environment |
| Running processes | Servers, windows and jobs the old session started, with PIDs |
| Files that matter | Key paths |
| Memory files updated | Which memory files the new session must re-read |
| Limits | Actions you denied. A handover never grants permissions. |
| Open questions | What the old session didn't know |
| Decisions made after pickup | Filled in by the new session as it works |

## Limits

- **Transcript format.** Claude Code keeps transcripts in an internal format that changes between versions. `thread.js` skips anything it doesn't recognise, but a future version could hide content from it.
- **Transcript lifetime.** Claude Code deletes transcripts after 30 days by default (`cleanupPeriodDays`).
- **Finding the new session.** Retire looks the key up in `~/.claude/sessions/`, which is also internal to Claude Code.
- **Reviving costs tokens.** A revive reloads the old session's whole context, and it only works from the old session's folder.
- **Clock-time retires** use a scheduled job that lives inside the old session. If you close that session, the job goes with it.

## FAQ

**Can Claude retire or pick up on its own?**
No. All four commands are manual only, so Claude can't start one by itself.

**What if I close the old session too early?**
The new session can still search its thread and revive it for questions, as long as the transcript exists.

**Does the new session get my permissions?**
No. Each session keeps its own permission settings. The handover lists actions you denied, and the new session treats them as off-limits.

**Can I hand over to a session in another folder?**
Retire warns you and asks first. Memory, transcripts and reviving all work per folder, so the same folder works best.

## Project layout

```
.claude-plugin/       plugin.json and marketplace.json
skills/retire/        retire skill and the handover template
skills/pickup-*/      the three pickup modes
shared/pickup.md      steps the pickup modes share
scripts/thread.js     prints a readable thread from a transcript
docs/images/          README images and build.js, which draws them
docs/decisions/       design decisions
```

## Development

```sh
node --test scripts/          # transcript reader tests
claude plugin validate .      # manifest checks
node docs/images/build.js     # redraw the README images
```

The images are hand-written SVG with a light grain texture and gentle motion. They stand still for anyone whose system asks for reduced motion. Design decisions are recorded in [docs/decisions](docs/decisions/).

## License

[MIT](LICENSE)
