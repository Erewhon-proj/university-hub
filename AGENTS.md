# AGENTS.md

How this repository is organised and how work gets done in it. Contributors and AI agents follow the same rules, and every agent reads this file first.

## Project

University Hub is an open-source app that collects the public information of a university in one place: contacts, news, channels, subjects, exam dates and maps. It has a mobile app for Android and iOS, and a Python backend.

The app is generic. It knows no university by name: what is specific to a university comes from the index and from that university's backend.

Code, comments, commit messages, Pull Requests and documentation are in English. The interface is in Italian and English.

This project is developed with the help of AI agents, under the rules in this file. A person reviews every change and is responsible for it.

## Private context

Decisions, priorities and open questions are in a private document of the team, titled "Agent context", in the team's issue tracker. Agents working for a team member read it before planning a ticket. If it cannot be reached, they stop and ask.

Never copy its content into the repository, a commit, a Pull Request or a public issue. When a decision becomes a rule, write only the rule here.

## Repository map

Everything has one place. A change that needs a new top-level folder or a new kind of file updates this map in the same change.

| Path | Holds | State |
| --- | --- | --- |
| `LICENSE` | GPL-3.0 licence text | Present |
| `README.md` | What the project is and how to try it | Present |
| `backend/` | Python backend (FastAPI) | Present |
| `backend/openapi.json` | The API contract, generated | Present |
| `backend/alembic.ini` | Alembic settings for the command line, used to create migrations | Present |
| `backend/Dockerfile` | Docker image of the backend, built from the repository root | Present |
| `backend/catalogue/` | Services and channels catalogue, one JSON file per university, read and validated at start-up. A Telegram channel with `spottedBot` is a Spotted channel, whose posts the backend also reads | Present |
| `compose.yaml` | Starts the backend with Docker | Present |
| `.dockerignore` | What may enter the Docker build: an allow-list | Present |
| `index/` | One JSON file per university, and the generated `schema.json` | Present |
| `app/` | Expo app (React Native, TypeScript) | Present |
| `app/locales/` | Texts the phone shows outside the app, such as the iOS permission requests, one JSON file per language | Present |
| `app/plugins/` | Expo config plugins that change the native projects at build time, such as the Android manifest | Present |
| `e2e/` | End-to-end tests with Playwright | Present |
| `e2e/index/` | Invented index for the end-to-end tests, never real data | Present |
| `e2e/testData/` | Invented answers for data that the backend reads only from a live site | Present |
| `docs/` | Project report | Planned |
| `.github/workflows/` | Pipeline: `lint.yml`, `test.yml`, `e2e.yml` and `commits.yml` run on every Pull Request; `docker.yml` builds the backend image on Pull Requests that change it and publishes it to ghcr.io from `main` | Present |
| `.agents/skills/` | Workflow skills for agents | Present |
| `.agents/plans/` | Ticket, requirements and plan files. Local only, never committed | Local |

Inside `backend/src/hub_backend/`:

| Folder | Holds |
| --- | --- |
| `api/` | HTTP routes. They convert input and output and call one service, with no logic |
| `services/` | Application logic |
| `collectors/` | One module per external source: download and parsing |
| `repositories/` | Data access |
| `models/` | Pydantic models |
| `core/` | Settings and shared infrastructure |
| `migrations/` | Alembic migrations of the database, one file per change, never edited after they reach `main` |

## Commands

The backend needs [uv](https://docs.astral.sh/uv/), which also installs the right Python version. Run these from `backend/`.

| Task | Command |
| --- | --- |
| Install the dependencies | `uv sync --locked` |
| Run the server on port 8000 | `uv run uvicorn hub_backend.main:app --reload` |
| Format | `uv run ruff format` |
| Regenerate the API contract, then the API types of the app with `npm run api:generate` in `app/` | `uv run python -m hub_backend.export_openapi` |
| Regenerate the schema of the index | `uv run python -m hub_backend.export_index_schema` |
| Check the files of the index | `uv run python -m hub_backend.check_index` |
| Create a migration after a change to the tables | `uv run alembic revision --autogenerate -m "<what>"` |

With Docker, run these from the repository root instead. Docker is optional and not one of the checks.

| Task | Command |
| --- | --- |
| Build and start the backend on port 8000 | `docker compose up --build` |
| Stop it | `docker compose down` |

**The checks** of the backend, all required before a commit is proposed:

```bash
uv sync --locked
uv run ruff format --check
uv run ruff check
uv run mypy
uv run pytest --cov
```

The minimum coverage of the backend is `fail_under` in `backend/pyproject.toml`. The minimum of the app is `coverageThreshold` in the `jest` section of `app/package.json`, for lines and branches of the code in `app/src/`. Each is the only place where its threshold is set, so the same check runs locally and in the pipeline. When a check fails, fix the cause. Never lower a threshold, silence a rule or skip a test.

The app needs Node.js 22.13 or later (24 is used) and npm. Run these from `app/`.

| Task | Command |
| --- | --- |
| Install the dependencies | `npm ci` |
| Start the app | `npx expo start` |
| Format | `npm run format` |
| Check the formatting | `npm run format:check` |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Regenerate the API types from `backend/openapi.json` | `npm run api:generate` |
| Check that the API types are up to date | `npm run api:check` |
| Unit tests with coverage | `npm test -- --coverage` |
| Web export for the E2E tests (writes `app/dist/`) | `npx expo export --platform web` |
| Compile the Android, iOS and web bundles | `npx expo export --platform all` |
| Build an app to install on a phone (needs an Expo account; iOS also the Apple Developer Program) | `npx eas-cli@28.5.0 build --profile preview --platform android` (or `ios`) |
| Register an iPhone for the installable builds | `npx eas-cli@28.5.0 device:create` |

**The checks** of the app, all required before a commit is proposed:

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
npm run api:check
npm test -- --coverage
```

The app looks for the backend on `http://localhost:8000`. A build with the variable `EXPO_PUBLIC_BACKEND_ADDRESS` uses that address instead (for `eas-cli`, set it in `app/eas.json`), and an address written in the app wins over both.

The end-to-end tests need Node.js and uv. Run these from `e2e/`.

| Task | Command |
| --- | --- |
| Install the dependencies | `npm ci` |
| Download the browser, the first time and after an update of Playwright | `npx playwright install chromium` |
| Format | `npm run format` |
| Check the formatting | `npm run format:check` |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Run the scenarios on desktop, phone and tablet | `npm run e2e` |
| Open the report of the last run | `npx playwright show-report` |

`npm run e2e` starts two servers: the web export already in `app/dist/` on port 8082, and the backend on port 8000 with the index in `e2e/index/`. Both ports must be free. After a change to the app, export it again first, without `EXPO_PUBLIC_BACKEND_ADDRESS`.

**The checks** of the end-to-end tests, required before a commit is proposed when `e2e/`, a screen or a user flow changes:

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
(cd ../app && npm ci && npx expo export --platform web)
npm run e2e
```

Install tools per project, never globally.

## Architecture

- **Dependencies point inwards.** Routes use services. Services depend on protocols (`typing.Protocol`) for repositories, collectors and the clock. `main.py` chooses the real implementations, tests pass fakes.
- **One collector per source.** Parsing is a pure function from a page to Pydantic models. A page that yields no rows is an error, not an empty list.
- **One contract.** The data format is written once, as Pydantic models. `backend/openapi.json`, `index/schema.json` and the TypeScript types of the app are generated from them, committed, and never edited by hand.
- **Names.** snake_case in Python, camelCase in JSON. Every model of the API extends `ApiModel`, which converts between the two.
- **Paths** start with `/v1/`, except `/health`.
- **Database.** SQLite, created and migrated when the backend starts. Its file is `HUB_DATABASE_PATH`. Subjects, exam dates, news and Spotted posts are collected in background threads and served from the database; `HUB_COLLECT_COURSES=false`, `HUB_COLLECT_NEWS=false` and `HUB_COLLECT_SPOTTED=false` turn the collections off, as the tests do.
- **App.** Screens hold no logic: it lives in pure `.ts` modules. One module calls the network and one touches the local storage. Every library must work on Android, iOS and web. A library that runs only on some platforms is imported only by a file that the bundler replaces on the others: a file with a `.web.tsx` counterpart, as for `react-native-webview` on Android and iOS, or an `.android.ts` or `.ios.ts` file beside a plain one, as for `expo-intent-launcher` on Android. So no build loads a library its platform lacks.
- **Sample data is always marked "demo".** A backend that does not answer is an error shown to the user, never a silent switch to sample data. The services and the channels keep on the device the last answer of the backend; when it does not answer, that copy is shown, always with the icon of the unreachable backend at the top of the screen, whose message says when the copy was saved.

## Data and privacy

- Collect public information only. Contacts in the index are those published by the offices, never those of private people.
- Grades and selected subjects stay on the user's device and never reach the backend.
- Spotted posts keep only their number, time, text and a media mark, for 30 days, and are deleted when they leave the channel: never their pictures, views, reactions or names. A channel becomes a Spotted channel of the catalogue only after its authors agree that its posts are read.
- Respect the `robots.txt` of each source and the delay it asks for.
- No passwords, tokens, personal data or personal paths in the repository. Settings come from environment variables: with the `HUB_` prefix in the backend, and with the `EXPO_PUBLIC_` prefix, which Expo asks for, in the app. The values of the app end up inside it, where anyone can read them.

## Code style

- Readability before compactness: explicit names, short functions, small files, no duplicated code.
- Precise types on every parameter and return value. mypy and TypeScript run in strict mode.
- Comments explain what the code does and why, never its history.

## Tests

| Test | Where |
| --- | --- |
| Backend unit tests | `backend/tests/unit/` |
| HTTP API tests | `backend/tests/integration/` |
| Recorded pages | `backend/tests/fixtures/` |
| App unit tests (Jest) | Next to the module: `<module>.test.ts` or `<module>.test.tsx`. Never in `app/app/`, where every file is a route |
| End-to-end scenarios | `e2e/features/`, with Page Objects in `e2e/pages/` |

- Unit tests follow Arrange, Act, Assert, marked by comments, and are parametrized when cases differ only in data.
- No test reaches the internet. HTTP calls are mocked with respx.
- End-to-end tests are Gherkin scenarios run against the web export of the app. They find elements by role, label or text, as a user would, and never wait for a fixed time.
- End-to-end scenarios use the real backend on the invented index in `e2e/index/`. The tests never use live sites. Data that the backend reads only from a live site, such as the subjects, is answered by the test with invented data typed by the contract.

## Git

- One ticket is one branch and one Pull Request, from an up-to-date `main`. Branch name: `<type>/<ticket-id>-<slug>`, for example `feat/ere-12-exam-dates`.
- Commit messages follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).
- Every change reaches `main` through a Pull Request approved by another member of the team.
- **Agents never commit, push, open or merge a Pull Request unless the user asks for it in that moment.** They propose the branch name, the commit message and the Pull Request text.
- Before proposing a commit, read the whole diff and remove debug prints, commented-out code and personal notes.

## How agents work

The user asks in plain words. The agent then:

1. **Chooses** the lightest route below that fits the request.
2. **Proposes** it in two or three lines: the route, the skills it will use and, when the choice is close, the lighter or heavier alternative. This is the only question about skills.
3. **Runs** the route on a yes, without asking again before each skill. It stops only at the checkpoints (⏸) or when something blocks.
4. **Closes** by reporting the result of the checks and what was not verified.

| Route | When | Steps |
| --- | --- | --- |
| Answer | A question or an explanation | Answer, with no question about the route and no file changes |
| Trivial | A typo, a rename, a configuration value | Edit → checks → `conventional-commit` ⏸ |
| Small | One behaviour in one module, or a bug with a known cause | `fetch-ticket` if there is one → code and tests (`write-unit-test`) → checks → `fresh-eyes-review` → `conventional-commit` ⏸ |
| Feature | Several modules or parts, a new source, a change to the contract or the database | `fetch-ticket` → `refine-ticket` ⏸ → `create-implementation-plan` ⏸ → `execute-plan-tasks` ⏸ after each task → checks → `self-review` → `handover` → `conventional-commit` ⏸ |

At a checkpoint the agent stops and waits for the user: after the requirements, after the plan, after each task of a plan and before every commit. It also stops when a decision is open or a check fails twice for the same reason.

Optional steps, proposed when they help:

- `grill-me` when the idea is still unclear.
- `harden-artifact` on the requirements or the plan of a risky change, in a fresh session.
- `split-plan-tasks` when the plan does not fit one Pull Request.
- `write-e2e-test` when a user flow is added or changed.
- `prepare-prompt` when the work continues in a new session.

The skills are in `.agents/skills/<name>/SKILL.md`. Outside a route, ask before running one the user did not name.

## Definition of done

- The requirements are met and every branch of the new logic has a test.
- The checks pass locally.
- Generated files are up to date, with only the intended changes.
- Every review finding is fixed, or declined with a reason the user accepted.
- This file is updated if a rule, a command or a place changed.
