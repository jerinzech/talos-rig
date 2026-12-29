# Review

What a reviewer checks before a task counts as done (D-113). The auditor agent goes first and writes a report; the owner decides.

## How to review

1. Read the task file and the requirements it names.
2. Read the diff. Do not read the whole repository unless the diff sends you there.
3. Run the commands in `AGENTS.md` (build, test, lint). Do not trust a report that says they pass.
4. Walk the checklist. Every "no" is a finding.
5. Write the report in the form at the end. Do not fix things yourself unless the task says the auditor may.

## Checklist

### Scope
- [ ] The change does what the task asks and nothing else.
- [ ] Every requirement the task names passes its "Accepted when" check, and the report says how each was checked.
- [ ] Nothing contradicts `DECISIONS.md`. Where a default from `OPEN-QUESTIONS.md` was used, it is easy to change.
- [ ] No project fact was invented. Unknowns were added to `OPEN-QUESTIONS.md`.

### Correctness
- [ ] Build, tests and lint pass on a clean checkout.
- [ ] New behaviour has tests; a bug fix has a test that fails without the fix.
- [ ] Errors are handled and shown in words a user can act on. No silent failure.
- [ ] No blocking call on the interface thread.

### Privacy and security
- [ ] No keys, tokens or credentials in code, tests, fixtures, logs or documents.
- [ ] Logs contain no terminal content, prompts, commands or file contents.
- [ ] No new network call beyond those allowed by R-PRIV-02.
- [ ] Nothing a harness sends can create an approval rule or read a key.

### Interface tasks only
- [ ] Layout, states and wording match `design/` (and the approved design step, where the task had one).
- [ ] Values come from the shared tokens; no colour, size or font is written by hand.
- [ ] Everything works from the keyboard; focus is visible; order is logical.
- [ ] Roles and names are correct; a screen-reader walkthrough was done and is described.
- [ ] Contrast holds in light, dark and increased contrast.
- [ ] Reduced motion, larger text and a +30% longer pseudo-locale do not break the layout.
- [ ] Every state the screen can be in was looked at: first run, empty, loading, partial, error, offline, permission denied, success.
- [ ] Every drag has a keyboard or menu equivalent. Destructive actions confirm or offer Undo, and are never the default button.
- [ ] With the performance data set loaded the screen stays smooth.

### Housekeeping
- [ ] The task file's state and report are filled in.
- [ ] Documents that the change makes wrong were updated in the same change.
- [ ] Commits contain only this task's files.

## Report form

```
Task: T-nnn  <title>
Reviewer: <agent or person>
Verdict: accept | changes needed | reject

Checked:
- R-XXX-nn: pass | fail — how it was checked
- ...

Findings (most serious first):
1. <file:line> — what is wrong — what would fix it
2. ...

Commands run:
- <command> → <result>

Not checked, and why:
- ...
```

A verdict of "accept" with an empty "Not checked" section means the reviewer checked everything on the list.
