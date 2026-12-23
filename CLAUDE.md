# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

Playwright end-to-end tests, in JavaScript, for OrangeHRM. They run against the public demo site, set as `baseURL` in `playwright.config.js`; use root-relative paths such as `page.goto('/web/index.php/auth/login')`. There are no page objects or shared fixtures yet.

`tests/auth.setup.js` runs first as the `setup` project, logs in as Admin, and saves the session to `playwright/.auth/admin.json`. All browser projects depend on it and start logged in. Specs that need to start logged out (`tests/login.spec.js`) override `storageState` with an empty one. Don't log out in a test that uses the saved session: it is shared by all parallel tests.

The demo instance is shared with other people and slow (tests take roughly 10-25s each), so `playwright.config.js` raises the test and assertion timeouts. Tests should create their own uniquely named records and delete them afterwards; `tests/pim.spec.js` does this through OrangeHRM's REST API (`/web/index.php/api/v2/...`), which accepts the saved session via `page.request`. Push each new record's `empNumber` (the internal key, not the visible `employeeId`) to `created`; `afterEach` deletes whatever is listed there and accepts a 404 if the test already deleted it. Create records through the API (`createEmployee`) unless the test is about the add form. Don't rely on existing records staying unchanged, and don't change the `Admin` account's credentials.

## EventHub

`tests/eventhub/` tests a different app, EventHub (https://eventhub.rahulshettyacademy.com). It has its own projects in `playwright.config.js` (`eventhub-api`, `eventhub-chromium`, `eventhub-firefox`, `eventhub-webkit`), which don't use the OrangeHRM `setup` project or session.

Import `test` from `tests/eventhub/fixtures.js`. It registers accounts once per worker, because they can't be deleted, and deletes all their events and bookings after each test that uses `api` or `otherApi`. Each account sees only its own data plus read-only featured events, and the site keeps only its newest 6 events and 9 bookings. Test titles start with the test case ID, such as `BOOK-S01`.

`BOOK-S01` fails because of a defect in the site: simultaneous requests can both book the last seat. Don't loosen the assertion to make it pass.

## Commands

`package.json` defines no npm scripts, and there is no lint or build step; use `npx playwright` directly.

```sh
npm ci                                # install dependencies
npx playwright install                # install browsers

npx playwright test --reporter=list   # run both apps in all three browsers
npx playwright test tests/login.spec.js --project=chromium   # one file, one browser
npx playwright test -g "valid credentials" --project=chromium          # one test by title
npx playwright test tests/pim.spec.js --project=chromium --no-deps   # reuse the saved session; needs an earlier run, and fails if the session has expired
npx playwright test --project='eventhub-*' --reporter=list   # EventHub only
npx playwright test --headed          # or --debug / --ui
npx playwright show-report            # open the last HTML report
```

The configured reporter is `html`, which serves the report and blocks the terminal after a local failure. Pass `--reporter=list` for non-interactive runs.

## Configuration behaviour

- Every browser test runs in Chromium, Firefox and WebKit unless `--project` is given; `eventhub-api` runs once, without a browser.
- `fullyParallel` is on, so tests within the same file also run concurrently. Tests must not depend on order or on shared application state.
- When `CI` is set: 2 retries, 1 worker, and `test.only` fails the run. Locally there are no retries.
- Traces are recorded only on first retry, so local runs produce none by default; add `--trace on` when debugging.
- Specs use ES `import` syntax even though `package.json` says `"type": "commonjs"`; Playwright transpiles them. Files start with `// @ts-check`.
- `playwright/.auth/` is gitignored; the setup project recreates it on each run.
- OrangeHRM form labels aren't associated with their inputs, so `getByLabel` doesn't work. Use placeholders, or filter `.oxd-input-group` by label text (see `employeeIdInput` in `tests/pim.spec.js`).

GitHub Actions (`.github/workflows/playwright.yml`) runs the full suite on pushes and PRs to `main` and uploads `playwright-report/` as an artifact.
