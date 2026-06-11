# Group 8 — Search, Filtering & Reports — Automated Test Suite

Automated test suite for the **Library Management System** (FHB MCCE DevOps –
Testing). This repository covers **Group 8: Search, Filtering & Reports** — the
read-only query and aggregation endpoints plus their Search and Reports UI.

| | |
|---|---|
| **System Under Test** | [horvathkevin/FHB-MCCE-Library-Management-System-Student](https://github.com/horvathkevin/FHB-MCCE-Library-Management-System-Student) |
| **API / integration tests** | Jest + Supertest — `tests/api/` (34 cases) |
| **UI / E2E tests** | Playwright — `tests/e2e/` (8 cases) |
| **CI/CD** | GitHub Actions — `.github/workflows/ci.yml` |
| **Reports** | JUnit XML (`reports/junit/`) + Playwright HTML (`reports/playwright-html/`) |

The full testing approach, test plan and architecture are documented in the
**Test Strategy** document, which is submitted separately to the course platform
(per the assignment's submission requirements).

---

## 1. Prerequisites

- **Node.js 18 or newer** (developed and verified on Node 20+). `npm` ships with Node.
- **git** (used to fetch the System Under Test).
- That's all — the SUT uses an in-memory SQLite (`sql.js`); no database server,
  Python or Docker is required.

## 2. Install dependencies

```bash
npm install                 # installs the test-suite dependencies
npm run sut:clone           # clones the SUT into ./sut and installs it
npx playwright install chromium   # one-time: the browser used by the E2E tests
```

`./sut` is git-ignored — it is the System Under Test, fetched on demand.

## 3. Start the System Under Test

The database is reset to a known, seeded state and the server is started in one step:

```bash
npm run sut:start           # runs `npm run seed` then `npm start` → http://localhost:3000
```

Leave this running in its own terminal. The UI is at <http://localhost:3000>,
Swagger at <http://localhost:3000/api-docs>.

> **Re-seed before every test session.** `npm run sut:start` always re-seeds
> first, so each session begins from the documented 61 books / 55 members /
> 55 loans / 55 reservations baseline.

## 4. Run the full test suite

With the SUT already running (step 3), in a second terminal:

```bash
npm run test:all            # Jest API/integration tests, then Playwright E2E
```

Or run everything **including** seeding and starting/stopping the SUT
automatically — this is exactly what CI runs:

```bash
npm run test:ci             # seed + start SUT in background, run all tests, stop SUT
```

By default the suite targets `http://localhost:3000`. Point it elsewhere with:

```bash
BASE_URL=http://my-host:3000 npm run test:all
```

## 5. Run a single test or a group of tests

**API (Jest):**

```bash
npm run test:api -- tests/api/search-books.test.js     # one file
npm run test:api -- -t "TC-G8-006"                      # one test by name
npm run test:api -- tests/api/reports-stats.test.js     # one group (describe block)
```

**UI / E2E (Playwright):**

```bash
npm run test:e2e -- tests/e2e/search.spec.js            # one file
npm run test:e2e -- -g "E2E-G8-05"                       # one test by title
npm run test:e2e -- --headed                             # watch it run in a browser
```

## 6. Read the test report

- **Console:** both runners print a pass/fail line per test.
- **JUnit XML:** written to `reports/junit/api-results.xml` and
  `reports/junit/e2e-results.xml` (consumed by CI to render a results summary).
- **Playwright HTML report:** open the rich, browsable report locally with:

  ```bash
  npx playwright show-report reports/playwright-html
  ```

- **In CI:** every run uploads a `test-reports` artifact (JUnit + Playwright
  HTML) and renders a results table on the run summary. The pipeline fails if
  any test fails.

---

## Repository layout

```
.
├─ tests/
│  ├─ api/                 # Jest + Supertest — functional API, business-rule,
│  │                       #   negative and integration tests
│  ├─ e2e/                 # Playwright — Search tab, Reports tab, DataTable
│  └─ helpers/             # shared HTTP client + fixture factory
├─ scripts/setup-sut.mjs   # clones & installs the SUT into ./sut
├─ .github/workflows/ci.yml
├─ jest.config.js
└─ playwright.config.js
```

> The **Test Strategy** document (with the test plan and architecture/pipeline
> diagram) is submitted separately to the course platform and is not kept in
> this repository.

## Test ID convention

- `TC-G8-0xx` — API / integration test cases (Jest).
- `E2E-G8-0x` — UI / end-to-end test cases (Playwright).

Each id maps to a row in the test plan in the separately-submitted Test Strategy
document.
