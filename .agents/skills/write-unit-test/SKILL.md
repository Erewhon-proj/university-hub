---
name: write-unit-test
description: Write or extend unit tests in Python (pytest, respx) or TypeScript (Jest), following Arrange-Act-Assert with parametrized cases and mocks. Use when new or changed logic needs tests, when coverage drops, or when the user asks for unit tests.
metadata:
  version: "1.0"
---

# Write unit tests

Tests that a reader understands in seconds: one behaviour per test, three visible parts, every
branch of the code under test reached by at least one case.

## Rules for every language

1. **Arrange, Act, Assert.** Every test body has the three comments `arrange`, `act`, `assert`,
   in this order, each followed by its code. The comments are required even in short tests.
   Given, When, Then belongs to end-to-end tests, not here.
2. **One case per branch.** List the branches of the function first (`if`/`else`, early returns,
   errors). Every branch gets at least one case; boundaries (zero, one, maximum, empty) get
   their own.
3. **Parametrize instead of copying.** Cases that differ only in data go in one parametrized
   test, each case named after what it checks.
4. **Mock only side effects.** Clock, network, file system, database and random numbers are
   replaced through the protocol or interface the code already depends on. Pure logic is tested
   with real values. After a mock, also check how it was called (how many times, with what).
5. **Names say the behaviour**: `test_<unit>_<condition>_<expected result>`, for example
   `test_parse_exams_without_rows_returns_empty_list`.
6. **No magic values.** Name the values that appear more than once or whose meaning is not obvious.
7. **Types everywhere**, also in tests: typed helpers, typed fixtures, no `Any`, no `any`.
8. **Deterministic.** No real time, no real network, no order dependence between tests.

## Python (pytest)

- Unit tests live in `backend/tests/unit/`, tests of the HTTP API in `backend/tests/integration/`.
  Shared fixtures go in `backend/tests/conftest.py`.
- Parametrized: `@pytest.mark.parametrize` with one `pytest.param(..., id="<name>")` per case.
- HTTP calls to external sites: `respx`. Recorded pages go in `backend/tests/fixtures/`.
  Parsers are pure functions, tested on those pages with no mock at all.
- Dependencies behind a protocol: a small hand-written fake.
- Errors: `with pytest.raises(<ExactError>, match="...")`.

```python
@pytest.mark.parametrize(
    "payload",
    [
        pytest.param({"name": "Help desk", "officeHours": "9-12"}, id="camel_case_from_json"),
        pytest.param({"name": "Help desk", "office_hours": "9-12"}, id="snake_case_from_python"),
    ],
)
def test_api_model_accepts_both_cases_and_dumps_camel_case(payload: dict[str, str]) -> None:
    # arrange
    expected = {"name": "Help desk", "officeHours": "9-12"}

    # act
    office = SampleOffice.model_validate(payload)

    # assert
    assert office.model_dump(by_alias=True) == expected
```

Run from `backend/`: `uv run pytest --cov`. The coverage threshold is in `pyproject.toml`.

## TypeScript (Jest)

- Test file next to the module: `<module>.test.ts`.
- One `describe` per function under test, one `it` per behaviour.
- Parametrized: `it.each` with an array of objects, one field per input plus `expected`, and
  `$name` in the title.
- Mocks and spies: `jest.fn()`, `jest.spyOn()`; restore them in `afterEach`.
- Screens hold no logic, so unit tests cover the pure modules and the end-to-end tests cover
  the screens.

```ts
describe('weightedAverage', () => {
  it.each([
    { name: 'no exams', exams: [], expected: null },
    { name: 'credits as weights', exams: [{ grade: 30, credits: 6 }, { grade: 24, credits: 12 }], expected: 26 },
  ])('returns the average with $name', ({ exams, expected }) => {
    // arrange
    const passedExams: Exam[] = exams;

    // act
    const average = weightedAverage(passedExams);

    // assert
    expect(average).toBe(expected);
  });
});
```

Run from `app/`: `npm test -- --coverage`.

## Done when

- Every branch of the code under test has a case, and the new tests pass.
- Coverage of the changed files does not go down, and the project threshold still holds.
- Lint and type check pass on the test files too.
- Report to the user: tests added (one line each), branches covered, anything left untested
  and why.
