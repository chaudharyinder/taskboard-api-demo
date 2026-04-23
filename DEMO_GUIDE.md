# Demo 1 — Live Setup Guide

This repo is purpose-built for the slide 23 demo: rename `fetchUser` → `fetchProfile`
across the codebase and open a PR. Follow these steps exactly.

---

## Before the talk (do the night before)

### 1. Push this repo to GitHub
```bash
# Create a new PRIVATE repo on github.com called "taskboard-api"
# Then from inside this folder:
git remote add origin https://github.com/YOUR_USERNAME/taskboard-api.git
git push -u origin main
```

### 2. Connect the GitHub connector in Claude Desktop
Claude Desktop → Customize → Connectors → GitHub → Connect  
Sign in with the same GitHub account you used above.  
Verify it can see your repos (ask Claude: "list my recent GitHub repos").

### 3. Pair Dispatch and test it
Send a test message from your phone:  
*"What files are in the taskboard-api repo?"*  
You should get back a list. If not, check the pairing before the day.

### 4. Commit the clean state
```bash
git status   # should be clean
git log --oneline   # should show 6 commits
```
This is your safety net. If the demo goes wrong, `git reset --hard HEAD` undoes everything.

---

## On stage — the exact sequence

**What to say before you send the prompt:**
> "I've got a Node.js API here — TaskBoard, an internal project management tool.
> The team decided to rename `fetchUser` to `fetchProfile` everywhere — more descriptive,
> but it's spread across 11 files and 56 call sites. I'll just send this from my phone..."

**The prompt to send from your phone:**
```
Rename all calls to fetchUser() to fetchProfile() across the taskboard-api repo
and open a pull request with a clear description.
```

**What happens next (talk through each step as it appears in the thread):**
1. Claude Code enters **plan mode** — scans the repo, lists the 11 files it found `fetchUser` in
2. You **approve from your phone** (tap the approval button in the Dispatch thread)
3. Claude enters **code mode** — applies edits file by file
4. It pushes a branch named something like `refactor/rename-fetchuser-to-fetchprofile`
5. It opens a PR on GitHub with a generated description
6. You get a **push notification**: "PR ready for review"
7. Open the GitHub link on your phone and scroll the diff — every instance renamed

**The safety-net line to say on stage:**
> "I committed before I ran this, so if anything goes wrong, one `git reset` and
> we're back. That's the Git-as-safety-net pattern — commit, dispatch, review the diff."

---

## If something goes wrong

| Problem | Fix |
|---|---|
| Claude Code doesn't start | Make sure the terminal with `claude` is open — Dispatch only routes to Claude Code if a session is already active |
| PR never opens | Check that the GitHub connector has write access to repos, not just read |
| Rename misses some files | Claude Code's sandbox only touches files inside the working directory — make sure you opened Claude Code inside the `taskboard-api` folder |
| Push notification never arrives | Claude Code v2.1.110+ required; check `/config` → Push when Claude decides |

## Reset for a second run
```bash
git checkout main
git reset --hard HEAD
git branch -D refactor/rename-fetchuser-to-fetchprofile 2>/dev/null
# Then on GitHub, close and delete the PR
```
