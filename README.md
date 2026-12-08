# smartVdev Backend Academy

Open **index.html** in a modern browser to start. The academy uses local HTML,
CSS, and vanilla JavaScript. No Python runtime, dependency installation, or
backend is required. FastAPI, Python, and SQL examples are teaching snippets.

- **Learning Roadmap** organizes 88 individual lessons across six levels.
- **API Playground** simulates HTTP requests against an employee collection.
  Use the presets to try CRUD, validation, authentication, and rate limiting.
- **Missions** include lifecycle ordering, a request repair, and an assessment.
- **Project Simulation** walks through listing, creating, and updating employees.
- **My Progress** tracks XP, lesson completion, badges, and the best score.

The API lab accepts relative local paths. Use `/employees` or `/employees/{id}`,
with optional `/private` or `/limited` prefixes. The private route accepts
`Authorization: Bearer academy-demo` as a demonstration credential. The
limited route accepts three requests every 15 seconds. The lab never sends an
HTTP request. The displayed time includes the lifecycle animation.

Progress and demo records use browser localStorage. Browser handling of
localStorage for `file:` URLs can vary. If progress does not persist across
pages in your browser, serve the folder through any static HTTP host and open
it from that origin.

## Source layout

- `index.html` provides the dashboard and practice views.
- `topics/` contains the individual lesson pages.
- `assets/curriculum.js` contains the lessons and reference links.
- `assets/app.js` handles navigation, quizzes, missions, and progress.
- `assets/simulator.js` implements the employee API and lifecycle trace.
- `assets/styles.css` defines the shared responsive layout.
