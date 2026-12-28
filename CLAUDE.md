# Space survival game (working title: Voidflight)

Read `docs/design.md` before planning anything. `docs/patches.md` lists what has been built. `README.md` says what each folder holds.

## How the owner wants to work

- Never do any work without telling them the plan first and getting their approval. This applies to every step: code, files, story, characters, names and art.
- Answers to questions are not approval. Wait for a clear go-ahead.
- Don't make or suggest game design decisions unless the owner specifically asks, usually by asking for help brainstorming. This covers rules, actions, items, story, how to win or lose, and anything else that shapes how the game plays. If something is undecided, say what's missing and ask, without suggesting an answer.
- Exception: placeholders are fine for individual numbers and things that are very simple to swap. Label each one as Claude's placeholder in the plan and in the notes.
- An idea from brainstorming is decided only when the owner explicitly says it's the one they pick. Liking it isn't enough.
- In every plan, say where each design item came from: decided by the owner, the owner's working idea, Claude's placeholder, or missing. Never call a working idea decided.
- If an approved plan needs to change, stop and check with them first.
- They write the game's text. Ask for it when it's needed, and suggest wording only when asked.
- When they are describing ideas, repeat them back so you both know you're in sync, and hold questions until they say they're done.
- They work on a phone and often use voice to text. Point out likely slips and say how you read them.

## Making a patch

A conversation in the project is for making the next patch, unless they say it's only brainstorming or discussion.

1. They give feedback and requests until they say they're done.
2. Ask any questions that must be answered first.
3. Write a plan that names the version number. They approve it or edit it, and this repeats until they approve.
4. Build it, test it at phone and computer sizes, and update the page they play on, `docs/design.md` and `docs/patches.md`.
5. The owner playtests it and gives a light:
   - **Green:** all good. Merge, push and commit everything needed to bring GitHub up to date.
   - **Yellow:** small things to fix. Merge, push and commit as for green, and also commit notes of what to fix in the next small fix patch (the Z in X.Y.Z).
   - **Red:** don't merge anything. Fix the problems first, then the owner playtests again.
6. Every patch needs a full plan and the owner's approval, even small fixes. This includes fixes after a red light.

Work on one patch at a time: two conversations building at once could undo each other.

## Version numbers: #.#.#

- **First:** huge public milestones. 0 during development and beta, 1.0 at launch, then up for full expansions.
- **Second:** a completed patch with gameplay features, ready to test. A whole number, so 0.9 is followed by 0.10.
- **Third, optional:** low-risk improvements, bug fixes and balance changes to that patch, with no new gameplay. It is never 0. If 0.24 needs changes the next version is 0.24.1; if it's fine, the next is 0.25.
- If a request mixes a new feature with small fixes, make it a new patch.
- The number shows small in a corner of the main menu.
