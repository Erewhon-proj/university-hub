# University index

One JSON file per university in `universities/`. The app reads them to show the list of universities, their departments and their contacts. Adding a university needs no code.

## Add a university

1. Copy `universities/polito.json` and rename it with the id of the new university, for example `unipi.json`. Use lowercase letters, digits and hyphens.
2. Set `id` to the same name, without `.json`.
3. Fill in the other fields. Editors that support JSON Schema, such as VS Code, suggest the fields and underline many mistakes. The check in the next step applies every rule: run it again after each correction, until it reports no problem.
4. Check the files. You need [uv](https://docs.astral.sh/uv/).

   ```bash
   cd backend
   uv run python -m hub_backend.check_index
   ```

5. Open a Pull Request, with the links to the official pages where you found the data.

When something is wrong, the check names the file and the field:

```text
unipi.json: info.website: URL scheme should be 'https'
```

## Minimal example

```json
{
  "$schema": "../schema.json",
  "id": "sample",
  "name": { "it": "Università di Esempio", "en": "Sample University" },
  "shortName": "UNIES",
  "city": "Esempio",
  "language": "it",
  "accent": { "light": "#1746b8", "dark": "#9bb8ff" },
  "info": {
    "address": "Via Roma 1, 00100 Esempio",
    "website": "https://www.example.org"
  },
  "departments": [
    {
      "id": "math",
      "name": { "it": "Dipartimento di Matematica" },
      "shortName": "MAT",
      "info": {
        "address": "Via Roma 2, 00100 Esempio",
        "website": "https://math.example.org"
      }
    }
  ]
}
```

## Fields

| Field | Meaning |
| --- | --- |
| `language` | Main language of the university, as a two-letter ISO 639-1 code |
| `accent` | Accent colour in the light and dark themes, as `#rrggbb` |
| `info` | Address, website and, if published, `studentOffice` |
| `studentOffice` | At least one of `phones`, `email` and `openingHours` |
| `departments` | At least one |
| `degreeCourses` | Optional. `level` is `bachelor` or `master`, `website` is the official page of the course |
| `backend` | Optional address of the university's backend. Without it, the app shows sample data marked "demo". `http://localhost:8000` is the address for development on one computer: on a phone, set the address of that computer in the settings of the app |

## Languages

- Keys and fixed values are in English. The names of universities, departments and degree courses, and the opening hours, are written by language: `{ "it": "Informatica", "en": "Computer Science" }`.
- The main language is mandatory in each of these texts. The others are optional.
- The app shows the user's language, then English, then the main language.
- Add a translated name only if the university publishes it. Never translate it yourself.

## Rules on the data

- Use only information published on official pages.
- Contacts belong to offices, never to a named person. Write an email as the address only.
- Phone numbers start with the international prefix, for example `+39`.
- Websites use `https`.

`schema.json` is generated from the models of the backend, so never edit it by hand. After a change to the models, run `uv run python -m hub_backend.export_index_schema` from `backend/`.
