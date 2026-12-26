// Generates the TypeScript types of the backend API from backend/openapi.json.
//   node scripts/api-types.mjs          writes src/lib/api/schema.ts
//   node scripts/api-types.mjs --check  fails if the committed file is out of date
// One script serves both uses, so the check compares exactly what generation would write.
import { readFileSync, writeFileSync } from "node:fs";
import openapiTS, { astToString, COMMENT_HEADER } from "openapi-typescript";

const CONTRACT = new URL("../../backend/openapi.json", import.meta.url);
const TYPES = new URL("../src/lib/api/schema.ts", import.meta.url);

function readCommittedTypes() {
  try {
    return readFileSync(TYPES, "utf8");
  } catch {
    return "";
  }
}

const generated = COMMENT_HEADER + astToString(await openapiTS(CONTRACT));

if (process.argv.includes("--check")) {
  if (readCommittedTypes() === generated) {
    console.log("src/lib/api/schema.ts is up to date.");
  } else {
    console.error(
      "src/lib/api/schema.ts is out of date with backend/openapi.json. " +
        "Run `npm run api:generate` in app/ and commit the result.",
    );
    process.exitCode = 1;
  }
} else {
  writeFileSync(TYPES, generated);
}
