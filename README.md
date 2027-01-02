# University Hub

University Hub is an open-source app that collects the public information of a university in
one place: contacts, news, channels, subjects, exam dates and maps.

The app is generic and knows no university by name. What is specific to a university comes from
a shared index and from that university's own backend.

It is a course project for Software Quality and Project Development (UNICT, 2026/27).

## Status

Work in progress:

| Part                                               | State                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backend/` Python backend (FastAPI)                | Serves the universities of the index, the subjects and the exam dates of the DMI degree courses, the news of the University of Catania and of its DMI and DIEEI departments, the catalogue of services and channels of each department, and the posts of the Spotted channel of the DMI                                                                                                                                                                                                                                                                                                                                                                          |
| `app/` mobile app (Expo, React Native, TypeScript) | Choice of university, department and degree course, contacts of the offices, subjects chosen from the catalogue of the degree course or of another one, or written by hand, their grades with the weighted average, the next exams of the chosen subjects, the news of the department with search, filters and saved news, light and dark themes. Services and Channels and links from the catalogue of the department, with an in-app browser on Android and iOS and a bottom bar the user can customise. The posts of the Spotted channels of the department, as cards or stories, with a button that opens the channel's bot. The page of Maps is still empty |
| `index/` universities index                        | Catania and Torino, see [how to add one](index/README.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `e2e/` end-to-end tests (Playwright)               | Choice of university, contacts, subjects, grades, next exams and tab bar, on desktop, phone and tablet                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

The app will run on Android and iOS. The interface will be in Italian and English.

## Try the backend

You need [uv](https://docs.astral.sh/uv/), which also installs the right Python version.

```bash
cd backend
uv sync --locked
uv run uvicorn hub_backend.main:app --reload
```

The server listens on <http://localhost:8000>:

| Address                                                 | Answer                                                                                                          |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| <http://localhost:8000/health>                          | `{"status": "ok"}`                                                                                              |
| <http://localhost:8000/v1/universities>                 | Every university, with its essential data                                                                       |
| <http://localhost:8000/v1/universities/unict>           | One university, with departments, courses and contacts                                                          |
| <http://localhost:8000/v1/degree-courses/l-31/subjects> | The subjects of a degree course of the DMI                                                                      |
| <http://localhost:8000/v1/degree-courses/l-31/exams>    | The exam dates of a degree course of the DMI, all together under each subject                                   |
| <http://localhost:8000/v1/departments/dmi/news>         | The news of a department of Catania and of the university, newest first                                         |
| <http://localhost:8000/v1/departments/dmi/services>     | The services of the community for the DMI and the whole university; `?category=study` keeps one category        |
| <http://localhost:8000/v1/departments/dmi/channels>     | The channels and links of the DMI and of the whole university, also with `?category=`                           |
| <http://localhost:8000/v1/departments/dmi/spotted>      | The Spotted channels of the DMI and of the whole university, with their posts of the last 30 days, newest first |
| <http://localhost:8000/docs>                            | Interactive documentation of the API                                                                            |

The backend reads the index once, when it starts: restart it after a change to a file. If a file
is not valid, the backend does not start and lists every problem. To read the index from another
folder, set the environment variable `HUB_INDEX_FOLDER`. The catalogue of services and channels in
`backend/catalogue/` is read in the same way, from `HUB_CATALOGUE_FOLDER` when it is set.

The subjects and the exams are read from the site of the department in the background, and kept in
an SQLite database, so an answer never waits for the site. The first collection starts with the
backend and takes a few minutes, because the site asks for a delay of 10 seconds between two pages:
until the data of a course arrive, the backend answers with the status 503. Each course is read
again after a day. If the site does not answer, the earlier data stay, `collectedAt` says when they
were read, and the backend tries again within an hour.

The news are collected in the background, every 15 minutes, and kept in the same database, so an
answer never waits for a site. The first collection starts with the backend and takes a few minutes,
because the sites ask for a delay of 10 seconds between two pages: until it ends, some news are
missing. A collection counts only if it read at least one site: `collectedAt` in the answer says when
the last one ended. A backend that restarts, as `--reload` does at every change, waits for the next
collection instead of reading the sites again, unless no site could be read the last time.

The posts of the Spotted channels are read in the same way, every 15 minutes, from the public page
of each channel on Telegram. A Spotted channel is a Telegram channel of the catalogue that gives
`spottedBot`, the bot that receives the posts to publish. Only the posts of the last 30 days are
kept, with no pictures: older posts are deleted at each collection and when the backend starts, and
a post removed from its channel disappears at the next collection. These
environment variables change the defaults:

| Variable                       | Default       | Meaning                                                                         |
| ------------------------------ | ------------- | ------------------------------------------------------------------------------- |
| `HUB_DATABASE_PATH`            | `hub.sqlite3` | The file of the database, created when the backend starts                       |
| `HUB_COURSES_REFRESH_INTERVAL` | `P1D`         | The age at which the subjects and the exams of a course are read again          |
| `HUB_COLLECT_COURSES`          | `true`        | `false` serves the stored subjects and exams and reads no site, as the tests do |
| `HUB_NEWS_REFRESH_INTERVAL`    | `PT15M`       | The time between two collections, for example `PT1H`                            |
| `HUB_COLLECT_NEWS`             | `true`        | `false` serves the stored news and reads no site, as the tests do               |
| `HUB_SPOTTED_REFRESH_INTERVAL` | `PT15M`       | The time between two collections of the Spotted posts                           |
| `HUB_COLLECT_SPOTTED`          | `true`        | `false` serves the stored posts and reads no channel, as the tests do           |

## Try the backend with Docker

You need Docker with Compose. From the root of the repository:

```bash
docker compose up --build
```

The backend answers on the same addresses as above. `docker compose down` stops it.

Every change on `main` publishes the image for amd64 and arm64, so it also runs without the
repository:

```bash
docker run -p 8000:8000 ghcr.io/erewhon-proj/university-hub-backend:latest
```

The index and the catalogue are inside the image: a change to either needs a new image. Compose
keeps the database of the subjects, the exams, the news and the Spotted posts in the volume
`hub-data`, so they stay after a restart; `docker compose down -v` deletes it.

## Use the app with your backend on a phone

The phone and the computer must be on the same network.

1. Start the backend so that other devices can reach it, from `backend/`:
   `uv run uvicorn hub_backend.main:app --host 0.0.0.0`.
2. Find the local address of the computer, for example `192.168.1.5`.
3. Open the app. The first time it cannot find the backend: write the address with the port, for
   example `192.168.1.5:8000`, in the field under the error, and press **Salva** (**Save** in
   English). Then choose the university.

The address stays saved on the phone, and the app adds `http://` when it is missing. To change it
later, open the profile from the avatar on Home and look for **Backend**.

The data of the chosen university is saved on the phone too. When the backend does not answer, the
app says so and shows the saved data.

The app can already know the address of its backend, so that nobody has to write it. Set
`EXPO_PUBLIC_BACKEND_ADDRESS` when you start it, from `app/`:

```bash
EXPO_PUBLIC_BACKEND_ADDRESS=http://192.168.1.5:8000 npx expo start
```

The installable app is built on the servers of Expo, which do not see the variables of your
computer. For that one, write the address in the `preview` profile of `app/eas.json`:

```json
"env": { "EXPO_PUBLIC_BACKEND_ADDRESS": "https://hub.example.org" }
```

Without it the app looks for the backend on `http://localhost:8000`. An address written in the app
always wins.

A local backend answers on plain HTTP, so the builds of the app allow it. On iOS this is limited to
the local network. Android cannot limit it to local addresses, so its builds accept plain HTTP to
any address.

## Run the checks

From `backend/`:

```bash
uv run ruff format --check
uv run ruff check
uv run mypy
uv run pytest --cov
```

## Run the end-to-end tests

They open the web version of the app in Chromium, on a desktop, a phone and a tablet screen, with
the real backend on an invented index. You need Node.js 22.13 or later and
[uv](https://docs.astral.sh/uv/). First export the app, from `app/`:

```bash
npm ci
npx expo export --platform web
```

Then run the tests, from `e2e/`:

```bash
npm ci
npx playwright install chromium
npm run e2e
```

The tests start the backend on port 8000 and the app on port 8082: stop a backend that is already
running first. After a change to the app, export it again before running the tests. `npx playwright show-report`
opens the report of the last run.

## Contributing

Rules, repository layout, commands and workflow are in [AGENTS.md](AGENTS.md). Contributors and
AI agents follow the same rules, and a person reviews every change.

## Licence

University Hub is released under the [GNU General Public License v3.0](LICENSE).

The list of the pages of news follows the notice groups of
[Telegram-UNICT-Bot](https://github.com/UNICT-DMI/Telegram-UNICT-Bot) by UNICT Devs, released under
the GPL-3.0 as well.

The workflow skills in `.agents/skills/` come from
[agent-toolkit](https://github.com/eai-org/agent-toolkit) and keep their MIT licence, see
`.agents/skills/LICENSE-agent-toolkit`.
