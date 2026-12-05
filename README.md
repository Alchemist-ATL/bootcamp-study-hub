# Bootcamp Study Hub

A study website for the Tech Bootcamp. Courses so far: Day 2 Project Management and Personal Effectiveness; Day 3 Bank Technology Landscape and Technology Governance, Risk & Compliance; Day 4 Software Lifecycle and Testing. Each course has:

- **Key points**: the few lines per module worth remembering, with a "mark as done" tracker (full notes are one tab away)
- **Flashcards both ways**: term first or meaning first, with New / Learning / Known piles, shuffle, and keyboard shortcuts (space, 1, 2, arrows)
- **Quiz builder**: pick how many questions (10, 20, 50, 70 or all), the sections, and whether to draw from all, untried or wrong ones. Questions are drawn at random and the options are shuffled
- **Two modes**: Practice (answer and explanation straight away) or Exam (question map, flags, results at the end)
- **Timer on or off** for any mode: a countdown per question (15 to 90 seconds) or a total time (exam pace of 36 seconds a question, or 5 to 90 minutes)
- **Resume**: an unfinished quiz or exam, including the time left, survives closing the tab
- **Mistakes list** that keeps every wrong answer until you get it right
- **Lecture slides**: the original decks as images, by chapter, with the slide text as lecture notes (`slides/<course-id>/`, `data/slides/<course-id>.json`)
- **Summary**: the complete written notes, with dotted key terms you can tap or hover for the meaning
- **Glossary** of key terms, plus **acronyms grouped by topic** (`acronymGroups` in `data/guide.json`)
- **Difficulty levels**: every question has `level` 1 (easy), 2 (medium) or 3 (hard). The quiz builder can filter by level or run **Adaptive**, which gets harder after two right in a row
- **Match game**: race the clock to pair terms with meanings
- **Worked examples** in two modes: "Try it first" (type your answer or pick an option, check it, or reveal the solution one step at a time) or "Show solutions" (everything open). Each has steps, the answer and why it matters. The full handout examples sit below. Plus a **cheat sheet**
- **Quiz review** after every quiz: your answer, the correct answer and the explanation, filtered by All, Wrong, Right or Unanswered, with a button to retry the ones you missed. Choose to see answers after each question or at the end, timed or untimed
- **Timetable** (Cohort 1, from `data/timetable.json`): every day with its course, topic, morning and afternoon sessions, facilitators and supervisor. Past days tick off and fade on their own (Lagos time), today is highlighted, and you can filter by course or facilitator

Plus a dashboard with a "next up" suggestion and a daily streak, a study plan that ticks itself off, exam tips and acronyms, search across everything, and dark mode. All progress is saved in your browser (localStorage key `utb-progress-v1`), so use the same browser and device to keep it.

It is a plain static site (HTML, CSS, JavaScript and JSON). No build step and no dependencies.

## Deploy to Vercel

1. Go to https://vercel.com/new and sign in with GitHub.
2. Import this repository.
3. Framework preset: **Other**. Leave the build command and output directory empty.
4. Click **Deploy**. Every push to `main` redeploys automatically.

## Run it on your computer

The site loads its data with `fetch`, so open it through a small local server rather than double-clicking `index.html`:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Add a new course

1. Copy `data/course-template.json` to `data/courses/<course-id>.json` and fill it in.
2. Add an entry for it in `data/courses.json` (same `id`, and `file` pointing at the new JSON).
3. Commit and push. Courses are grouped on the dashboard by their `day`.

### Content format

`keypoints` is a list of modules: `{"title": "Planning", "remember": "one-line takeaway", "points": ["...", "..."]}`. Keep it to six or so modules, in the same order as `sections`, so "Quiz me on this" opens the right section.

`notes`, `examples` and `cheatsheet` are lists of blocks. Use `**double asterisks**` for bold.

| Block | Shape |
| --- | --- |
| Heading | `{"type": "h1", "text": "Module 1"}` (`h1` makes a section; `h2`, `h3` are sub-headings) |
| Paragraph | `{"type": "p", "text": "..."}` |
| Bullet list | `{"type": "b", "items": ["...", "..."]}` |
| Numbered list | `{"type": "n", "items": ["...", "..."]}` |
| Table | `{"type": "table", "header": ["A", "B"], "rows": [["1", "2"]]}` |
| Callouts | `{"type": "key" \| "tip" \| "warn" \| "ex", "text": "..."}` |

Questions: `{"id": "unique-id", "section": "A", "q": "...", "answer": "correct option", "wrong": ["x", "y", "z"], "why": "short explanation"}`. Options are shuffled every time. `section` must match a key in `sections`. Keep question ids stable, because progress is stored by id.
