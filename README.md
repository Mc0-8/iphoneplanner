# Planner

A calm planner and to-do app for iPhone. It's a web app that you add to your home screen, and it works offline. All data stays on your phone.

This build covers **all four phases** of the plan.

- **Phase 1:** tasks, lists, inbox, light and dark themes, offline support, backup and restore.
- **Phase 2:** the scheduler (spreads tasks and study evenly, splits big tasks, daily limit, fixed commitments, days off), the study planner (weekly hours per subject, exam boost, streak), the Today list with a moving "now" line, the end-of-day check-in, and a Week calendar you can swipe through 5 weeks.

- **Phase 3:** hold and drag blocks to reorder them or move them to another day (they get pinned), a long-press menu (edit, pin/unpin, move to tomorrow, delete or skip), "Re-spread" for a week, swipe left to delete a task, and a zoomed day view from the Week tab.
- **Phase 4:** notes with topics and Q:/A: flashcards, spaced-repetition reviews (1, 3, 7, 14, 30 days) planned as 15-minute blocks, focus mode with a timer and optional Pomodoro, planned vs actual time, habits, grades with a "what do I need" calculator, stats, search, repeating tasks, and a Sunday summary of the week ahead.
- **0.6:** "Due by" vs "On the day" dates (gym, practice: exactly that day, optional set time), steps inside a task, quick add by typing ("essay fri 2h #school !"), "I have some time" suggestions (⚡ on Today), add blocks or a week to Calendar (.ics with alerts), "Busy until…" and drag-to-resize in the zoomed day, pausing study (per subject or all), holiday date ranges, and a number on the app icon.
- **0.6.1:** backup reminders on Today (weekly by default, Settings → Backup reminder) and a safer restore that checks the file and shows what's in it before replacing anything.
- **0.7:** formatted notes (bold, italic, highlight, headings, lists, checklists you can tick, tappable web links) with a formatting bar and a View preview, links from a note to a task (the task shows its linked notes), and a flashcard editor with a question and answer box per card. Notes are still saved as plain text with Q:/A: lines, so old notes and backups keep working.
- **0.8:** deadlines and exams go into the Calendar export as all-day events with a reminder (that day, 1 or 2 days, or a week before), an "won't fit" warning when a task needs more time than is free before its deadline (banner on Today, tag on the task, heads-up on save), fill-in-the-blank flashcards (`C: The capital of France is {Paris}`), and a quiz mode (type the answer or multiple choice) whose score suggests the review rating.
- **0.9:** a fresh look: rounded cards with soft shadows, each subject's colour washed across its timetable blocks, exams, notes and topics, a frosted tab bar with the current tab highlighted, pill-shaped buttons and chips, settings and edit sheets grouped into cards, and a deeper dark mode.
- **0.10:** a bit of life: screens fade in when you switch tabs, buttons and tabs spring when tapped, the tick circle pops when you finish something, and confetti for big moments (an exam ticked off, a review session done, or everything planned for today finished). Phones set to "Reduce motion" get none of it.
- **0.10.1:** the red "now" line on Today no longer runs into the last block or the text below it once everything planned for the day is over (e.g. after 21:00).
- **0.12.0:** the app fits itself to whatever screen it's on, and adjusts when you resize the window or turn the device. Computers and sideways iPads get a sidebar and two columns, upright iPads a wider layout, sideways iPhones put the tabs on the left, and small iPhones get tighter spacing. With a mouse, arrows move between weeks.
- **0.11.2:** fixes from a full check of the code. The app warns you when something couldn't be saved and lets you try again. Renaming a topic keeps its review progress, and undoing a delete brings back finished work. Ticking a review opens it, 5-minute tasks no longer tick themselves off, the quiz is strict about numbers and maths signs, long tasks are split when no gap is big enough, reopened and repeating tasks get the right time, and an update only arrives when you tap Update.
- **0.11.1:** layout fixes from a full check of every screen: short blocks in the day view no longer cut their time in half, the current-time pill in the day view sits in the hour column instead of covering block times, study hours ("0 min of 2 h") no longer break over two lines, and the calendar reminder buttons no longer squash "That day".
- **0.11.0:** flashcards are now big cards that flip over when you tap them. Mark each one "Got it" or "Missed it" (or swipe right or left). Cards move between three boxes: right moves a card up, wrong sends it back to box 1, and a week without seeing it drops it one box. Box 1 cards come first. Start from a topic's "Flashcards" button or "Flip through cards" in a review.
- **0.10.2:** the day view (Week → Open day) now always runs to 00:00, so the "now" line no longer slides under the text late in the evening, and available hours can end at 00:00 to allow planning up to midnight.

## How the planner works

- Plans 5 weeks ahead. Things already planned **stay put** unless they have to move; new work goes into free space on the least busy day.
- **Due by** tasks (homework) are finished **the day before they're due** where possible (Settings → "Finish tasks the day before they're due").
- **On the day** tasks (gym, practice, appointments) are planned on exactly that day, never earlier. With a time set, they sit at that time. A missed repeating one moves on to its next day.
- Paused subjects get no study sessions until they're back on; when a pause ends mid-week, only a fair share of that week's hours is planned.
- Reviews go on their due day; overdue tasks are planned as soon as possible.
- **Re-spread** (Week tab) rebalances one week from scratch.

## Put it on your iPhone

1. Push this folder to a **public** GitHub repository.
2. On GitHub, open **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, then pick the `main` branch and the `/ (root)` folder, and save.
3. After a minute or so, the app is live at `https://<your-username>.github.io/<repo-name>/`.
4. Open that link in **Safari** on your iPhone, tap **Share**, then **Add to Home Screen**.

When a change is pushed to GitHub, the app downloads it in the background and shows **"A new version is ready — Update"**. You can also use **Settings → Check for updates**. Your data is kept.

## Run it on your Mac

```sh
cd planner
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

| Path | What it does |
| --- | --- |
| `index.html` | App shell |
| `manifest.json` | Home-screen name, icon and colours |
| `sw.js` | Offline cache. Add any new file to `FILES` and bump `CACHE`. |
| `css/app.css` | Styles and design tokens |
| `css/screens.css` | Layouts for each screen size |
| `js/app.js` | Tab bar, screen switching, add button |
| `js/store.js` | App data and saving; re-plans after every change |
| `js/scheduler.js` | The scheduling rules (pure function, no UI) |
| `js/block-ui.js` | Rows for the timed day list, the now line, long-press menu, drag to reorder |
| `js/drag.js` | Long-press and drag handling (touch and mouse) |
| `js/screens/notes.js`, `review.js`, `quiz.js` | Notes tab, note editor and card editor, topics, the review flow, quiz mode |
| `js/notes-format.js` | Note formatting, task links and splitting a note into text and flashcards |
| `js/screens/focus.js` | Focus mode and timer |
| `js/screens/habits.js`, `stats.js` | Habits, stats and grades |
| `js/screens/search.js` | Search across notes and tasks |
| `js/db.js` | IndexedDB storage |
| `js/task-ui.js` | Task rows and the add/edit sheet |
| `test/` | Automatic checks: `node --test` |
| `js/screens/` | One file per screen or sheet |
| `fonts/`, `icons/` | Bricolage Grotesque, IBM Plex Sans (SIL OFL), app icons |
| `js/icons.js` | Phosphor Icons (MIT) |
