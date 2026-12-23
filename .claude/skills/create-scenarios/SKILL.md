---
name: create-scenarios
description: Design prioritised, scenario-based test cases for a feature, and optionally turn them into Playwright tests. Use when asked to create, write or extend test scenarios or test cases, or to work out what to test. Defaults to OrangeHRM, the app this repo tests.
---

# Create test scenarios

Design scenarios for the feature the user names. Assume OrangeHRM unless they name another app. If no feature is given, ask which one.

## 1. Explore the feature

- Read the existing specs in `tests/` so you don't duplicate coverage.
- Look at the feature in the running app, and its API responses where relevant: fields, validation messages, redirects, permissions.
- On a shared site, look without changing anything that isn't yours.

## 2. Separate facts from assumptions

Base each expected result on something you observed, a documented contract, or a requirement from the user. List everything else as an open question. Never present a guess as a requirement, or a scenario as a test that has been run.

## 3. Choose scenarios

Cover what applies to the feature, and skip what doesn't:

- **Main journeys:** the tasks users come to do, from start to finish.
- **Invalid input:** required fields, boundaries, formats, whitespace, special characters, Unicode.
- **State and data:** duplicates, stale pages, deleted records, list and detail views that disagree.
- **Access:** logged out, expired session, wrong role, another user's record.
- **Resilience:** double submit, refresh, Back button, slow network, server error.
- **Accessibility:** keyboard only, screen reader, zoom, mobile viewport, clear errors.

Consider users beyond the confident expert: first-time users, people using assistive technology, people on slow connections or shared devices. Name a persona only when it affects the scenario.

Prefer a few distinct scenarios to many variations of one check.

## 4. Prioritise

| Priority | Meaning |
|---|---|
| P0 / Critical | Data exposure, account takeover or major loss of data integrity |
| P1 / High | Core journey blocked, or a seriously wrong outcome |
| P2 / Medium | Confusing or secondary problem the user can recover from |
| P3 / Low | Cosmetic or low impact |

## 5. Write them up

Order by priority. Use IDs of the form `<AREA>-S<nn>`, such as `PIM-S01`:

```markdown
### PIM-S01 — Admin adds an employee with a duplicate employee ID
**Priority:** P1
**Persona:** (only if it matters)
**Preconditions:** An employee with a known ID exists.
**Steps:**
1. ...
**Expected:**
- ...
**Basis:** Observed / documented / required by the user / to be confirmed
**Automate:** Yes, or No with the reason
```

Finish with the open questions and anything deliberately left out. Give the scenarios in your reply unless the user asks for a file.

For worked examples of the format and depth, see [references/eventhub-scenarios.md](references/eventhub-scenarios.md). They describe a different app, EventHub: don't copy its behaviour, URLs or Pytest advice into OrangeHRM work.

## 6. Automate, only if asked

Follow the repo's `CLAUDE.md` and the style of the existing specs: Playwright in JavaScript, uniquely named records, and cleanup after each test. Automate only scenarios whose expected result is confirmed, then run the new tests and report the actual results.

## Limits on the shared demo site

Don't run load tests, password guessing or intrusive security tests against the public OrangeHRM demo, and don't change the `Admin` account or other people's records. Such scenarios can still be written, marked as needing a private instance.
