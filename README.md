# Bootcamp Study Hub

A study website for the Union Tech Bootcamp. Each course has:

- **Summary notes** with a "mark as read" tracker
- **Flip flashcards** with Known / Still learning piles and shuffle
- **Practice questions** by section, with instant feedback and explanations
- **Timed mock exams** (100, 50 or 25 questions) with a question map, flags and a full review
- **Mistakes list** that keeps every wrong answer until you get it right
- **Worked examples** and a **cheat sheet**

Plus a dashboard with progress rings and a daily streak, a study plan that ticks itself off, exam tips and acronyms, search across everything, and dark mode. Progress is saved in your browser (localStorage).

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
