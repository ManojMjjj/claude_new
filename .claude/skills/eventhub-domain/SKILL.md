---
name: eventhub-domain
description: Domain knowledge and QA playbook for the EventHub event-booking practice app (eventhub.rahulshettyacademy.com) - auth, events, bookings and its REST API. Use only for work on EventHub, not for OrangeHRM.
---

# EventHub QA Skills & Test Engineering Playbook

**Target UI:** https://eventhub.rahulshettyacademy.com/login  
**Registration UI:** https://eventhub.rahulshettyacademy.com/register  
**Published API documentation:** https://api.eventhub.rahulshettyacademy.com/api/docs/  
**Document type:** QA knowledge, test design, automation and execution guide  
**Prepared:** 22 December 2026

---

## 1. Scope and evidence boundaries

This document is a practical QA guide for the EventHub practice application. It separates facts visible in the publicly accessible pages/API documentation from test ideas that must be validated during execution.

### 1.1 Publicly verified application information

The accessible login page identifies the application as **EventHub — Discover & Book Events** and describes it as a practice application. The page links to registration and Swagger API documentation.

The registration page publicly describes:
- A sandbox account registration flow.
- Email, password and confirm-password inputs.
- Password guidance: minimum 8 characters, at least one uppercase letter, one number and one special character.
- Authentication, CRUD and booking scenarios.
- Live REST APIs and isolated sandbox data.

The Swagger page describes a REST API for an event ticket-booking platform. It groups operations into:
- Auth: register, login and token validation.
- Events: CRUD operations.
- Bookings: create, view and cancel bookings.
- Health: API health check.
- Config: configuration retrieval.

The Swagger description specifically states that booking creation is atomic and that seats are decremented in the same database transaction.

### 1.2 What this document does not assume

The following must be confirmed from the live UI, Swagger schemas, or observed API responses before writing assertions:
- Exact field labels, placeholders, validation copy and error messages on the login page.
- Whether login uses email, username, or another identifier.
- Exact request and response JSON schemas.
- Exact HTTP status codes for every success and failure path.
- Authentication mechanism, token type, token lifetime and refresh behavior.
- Event fields, booking fields, seat limits, pricing rules, cancellation rules and role permissions.
- Pagination, sorting, filtering and search behavior.
- Whether event creation/update/deletion is available to the current user role.
- Rate limits, CAPTCHA, email verification and account lockout policy.

Do not turn an unverified assumption into a test expectation. First inspect the application or Swagger contract, record the evidence, then assert it.

---

## 2. QA skill map

A QA engineer working on EventHub should be able to demonstrate the following skills.

| Skill area | What to demonstrate |
|---|---|
| Requirement analysis | Convert authentication, event and booking requirements into testable conditions |
| Manual testing | Positive, negative, boundary, exploratory and regression testing |
| UI testing | Form behavior, validation, navigation, state and responsive behavior |
| API testing | HTTP methods, status codes, headers, payloads, schemas and business rules |
| Authentication testing | Registration, login, protected routes, token handling and logout/session behavior |
| CRUD testing | Create, read, update and delete event resources where permitted |
| Booking testing | Seat availability, duplicate requests, cancellation and concurrency |
| Database concepts | Data integrity, transaction behavior and persistence verification where access is authorized |
| Python | Data structures, functions, exceptions, JSON and reusable test utilities |
| Pytest | Fixtures, parametrization, markers, setup/teardown and assertions |
| Selenium | Browser interaction, locators, waits, Page Object Model and browser compatibility |
| Playwright | Auto-waiting, locators, browser contexts, API requests and trace-based debugging |
| Framework design | Configuration, test data, utilities, reporting and maintainability |
| CI/CD | Headless execution, pipeline stages, artifacts and failure diagnostics |
| Non-functional testing | Accessibility, usability, compatibility, security and performance |
| Defect management | Reproduction, evidence, severity, priority, triage and regression |
| Test strategy | Risk-based scope, coverage, entry/exit criteria and release recommendation |

---

## 3. Requirement discovery and test analysis

Before execution:

1. Open the login and registration pages in a clean browser session.
2. Record all visible fields, labels, buttons, links, helper text and validation messages.
3. Navigate to the published Swagger page.
4. Expand every operation and record its method, path, parameters, request body, response schema, security requirement and documented status codes.
5. Identify which operations require authentication.
6. Determine whether the sandbox account is isolated per user and how test data is cleaned up.
7. Record the browser, operating system, viewport and execution date.
8. Ask for clarification when the UI and API contract disagree.

### Requirement-to-test traceability

Maintain a simple mapping:

| Requirement / contract item | Test scenario | Test case ID | Evidence | Status |
|---|---|---|---|---|
| Registration password policy | Accept/reject password boundaries | AUTH-REG-xx | UI/API response | Not run |
| Login contract | Valid and invalid credentials | AUTH-LOGIN-xx | UI/API response | Not run |
| Protected profile endpoint | Missing/invalid/valid token | AUTH-TOKEN-xx | HTTP response | Not run |
| Event read operation | List and retrieve event | EVT-READ-xx | HTTP response | Not run |
| Booking atomicity | Competing booking attempts | BOOK-CONC-xx | API + resulting seat state | Not run |

Replace the generic IDs with the team's test-management convention.

---

## 4. Manual testing skills

### 4.1 Test design techniques

Use these techniques rather than creating only happy-path tests:

- **Equivalence partitioning:** valid and invalid groups, such as valid email formats versus malformed formats.
- **Boundary value analysis:** password length at 7, 8 and 9 characters; test each documented password-policy boundary.
- **Decision tables:** combinations of account state, credential validity and token validity.
- **State transition testing:** logged out → logged in → session expired/logged out.
- **Negative testing:** missing fields, malformed input, invalid IDs, unsupported methods and unauthorized access.
- **Pairwise testing:** browser × viewport × user state combinations when the full Cartesian product is too large.
- **Exploratory testing:** investigate unexpected navigation, stale state, duplicate actions and inconsistent UI/API results.

### 4.2 Login page test ideas

First inspect the actual login form and record its exact controls. Then consider:

| ID | Scenario | Expected result to verify |
|---|---|---|
| AUTH-LOGIN-01 | Open login URL | Login page loads without an application-breaking error |
| AUTH-LOGIN-02 | Submit with all fields empty | Required-field validation is shown, if required by the UI contract |
| AUTH-LOGIN-03 | Submit malformed email/identifier | Input validation behaves according to the documented rule |
| AUTH-LOGIN-04 | Submit unknown account | Authentication is rejected without leaking sensitive account information |
| AUTH-LOGIN-05 | Submit incorrect password | Authentication is rejected with safe feedback |
| AUTH-LOGIN-06 | Submit valid credentials | User is authenticated and reaches the expected post-login state |
| AUTH-LOGIN-07 | Toggle password visibility, if present | Password visibility changes without changing the value |
| AUTH-LOGIN-08 | Use Enter key to submit | Keyboard submission behaves consistently with the submit button |
| AUTH-LOGIN-09 | Refresh after login | Session behavior matches the documented design |
| AUTH-LOGIN-10 | Open a protected URL while logged out | User is denied or redirected according to the application design |
| AUTH-LOGIN-11 | Use browser Back after login/logout | Protected content is not exposed from stale client-side state |
| AUTH-LOGIN-12 | Repeatedly submit invalid credentials | No unexpected UI failure; verify any documented throttling/lockout policy |

Do not assert a particular redirect URL or exact error sentence until it has been observed and agreed as expected behavior.

### 4.3 Registration page test ideas

The public registration page documents email, password and confirm-password inputs and a password policy of minimum 8 characters, one uppercase character, one number and one special character.

| ID | Scenario | Expected result to verify |
|---|---|---|
| AUTH-REG-01 | Open registration page | Registration form is displayed |
| AUTH-REG-02 | Submit all fields empty | Required-field validation appears |
| AUTH-REG-03 | Enter valid email and policy-compliant password | Registration proceeds according to the contract |
| AUTH-REG-04 | Password shorter than 8 characters | Password is rejected |
| AUTH-REG-05 | Password has no uppercase character | Password is rejected |
| AUTH-REG-06 | Password has no number | Password is rejected |
| AUTH-REG-07 | Password has no special character | Password is rejected |
| AUTH-REG-08 | Password and confirmation differ | Registration is rejected |
| AUTH-REG-09 | Malformed email | Email validation is enforced |
| AUTH-REG-10 | Register an existing email | Duplicate-account behavior is safe and consistent |
| AUTH-REG-11 | Leading/trailing whitespace | Input normalization is consistent with the contract |
| AUTH-REG-12 | Very long values / Unicode input | Application handles input safely and predictably |
| AUTH-REG-13 | Double-click Create Account | Duplicate account creation is prevented or handled safely |
| AUTH-REG-14 | Navigate to Sign in link | Correct login page opens |

The exact allowed special-character set and email normalization rules are not established here. Obtain them from the UI/API contract before writing exhaustive boundary assertions.

### 4.4 Event management test ideas

The API documentation advertises event CRUD operations. Confirm the exact event schema and permissions in Swagger.

- Retrieve the event collection.
- Retrieve a known event by ID.
- Request an invalid or non-existent event ID.
- Create an event using a valid contract-compliant body, if authorized.
- Attempt creation with missing required fields and invalid field types.
- Update an existing event and verify persisted changes.
- Attempt update with an invalid ID.
- Delete an event only in a controlled test environment.
- Verify behavior when an event is referenced by an existing booking.
- Verify unauthorized users cannot perform restricted operations.
- Verify repeated create/update/delete requests and idempotency expectations where applicable.
- Verify UI event details agree with the API response.

Do not assume every authenticated user can create, update or delete events.

### 4.5 Booking test ideas

The Swagger description states that booking creation is atomic and seats are decremented in the same database transaction. This makes data integrity and concurrency important test areas.

- Create a booking for an event with available seats using the documented request schema.
- Retrieve the created booking using the documented retrieval operation.
- Verify the booking is associated with the correct event and user.
- Verify the event's available-seat state changes consistently with the contract.
- Attempt booking when no seats remain.
- Attempt booking with an invalid event ID.
- Attempt booking with missing or invalid fields.
- Attempt to cancel a valid booking.
- Attempt to cancel an unknown booking ID.
- Attempt to cancel the same booking twice.
- Verify a cancelled booking's seat effect according to the documented business rule.
- Submit two competing booking requests near the same time when test data supports it.
- Verify no overselling, negative seat count, partial booking or inconsistent booking record occurs.
- Retry after a timeout carefully: first query booking state to avoid creating duplicates.

**Concurrency note:** Use isolated test events and controlled test accounts. Do not run destructive or high-volume concurrency tests against a shared environment without permission.

---

## 5. API testing skills

### 5.1 Published API surface

The public Swagger documentation advertises the following operations. These paths are transcribed from the Swagger operation links; inspect the live Swagger contract for exact parameters, schemas, security and responses before implementing tests.

| Area | Method | Path | Purpose indicated by documentation |
|---|---|---|---|
| Auth | POST | `/auth/register` | Register |
| Auth | POST | `/auth/login` | Login |
| Auth | GET | `/auth/me` | Validate/read current authenticated user |
| Events | GET | `/events` | List events |
| Events | POST | `/events` | Create event |
| Events | GET | `/events/{id}` | Read event |
| Events | PUT | `/events/{id}` | Update event |
| Events | DELETE | `/events/{id}` | Delete event |
| Bookings | GET | `/bookings` | List bookings |
| Bookings | POST | `/bookings` | Create booking |
| Bookings | GET | `/bookings/ref/{ref}` | Retrieve booking by reference |
| Bookings | GET | `/bookings/{id}` | Retrieve booking by ID |
| Bookings | DELETE | `/bookings/{id}` | Cancel/delete booking |
| Health | GET | `/health` | Health check |
| Config | GET | `/config` | Read configuration |

The API server shown in Swagger is `https://api.eventhub.rahulshettyacademy.com/api`. A localhost development server is also listed in the documentation; it is not the public test target.

### 5.2 API test checklist

For every operation, validate the applicable items:

**HTTP contract**
- Correct method and path.
- Expected success status code from Swagger.
- Correct content type.
- Response body conforms to the published schema.
- Required response properties are present.
- Data types and nullability are correct.
- Error response follows the documented format.
- Unsupported methods are handled correctly.

**Input validation**
- Missing required properties.
- Null values.
- Empty strings.
- Incorrect data types.
- Invalid formats.
- Minimum/maximum boundaries documented by the schema.
- Unknown properties, if strict schema validation is expected.
- Special characters and Unicode.
- Excessively long values within safe test limits.

**Authentication and authorization**
- No token.
- Malformed token.
- Expired token, if token expiry is supported.
- Valid token.
- Token belonging to another user.
- Access to another user's booking.
- Role/permission checks for event mutations.
- Token not exposed in logs, URLs or error messages.

**Data integrity**
- Created resource can be retrieved.
- Updated values persist.
- Deleted/cancelled resource follows the documented lifecycle.
- Related resources remain consistent.
- Duplicate requests are handled according to the contract.
- Concurrent booking attempts do not violate seat availability.

**Reliability**
- API response time is measured against an agreed service-level target.
- Service errors are diagnosable.
- Retry behavior does not create duplicate bookings.
- Health endpoint behavior is checked without assuming it proves all dependencies are healthy.

### 5.3 API test execution with Postman

Suggested collection folders:
1. `00 - Health and Config`
2. `01 - Registration`
3. `02 - Login and Auth`
4. `03 - Events - Read`
5. `04 - Events - Write` (only when permitted)
6. `05 - Bookings - Create and Read`
7. `06 - Bookings - Cancel`
8. `07 - Negative and Authorization`
9. `08 - Concurrency and Data Integrity` (controlled environment only)

Suggested environment variables:
- `base_url`
- `access_token` (only if Swagger confirms token authentication)
- `test_email`
- `event_id`
- `booking_id`
- `booking_ref`

Never commit real credentials or tokens to a collection or source repository. Use Postman secret/current-value handling and synthetic sandbox accounts.

---

## 6. Python API automation with Pytest

### 6.1 Skills to know

- Python variables, strings, lists, dictionaries, tuples and sets.
- Functions, classes, imports and virtual environments.
- Exception handling and context managers.
- JSON parsing and serialization.
- HTTP methods, headers, query parameters and request bodies.
- `requests` library and response inspection.
- Pytest assertions, fixtures, parametrization and markers.
- Test data isolation and cleanup.
- Schema validation using a suitable JSON Schema library when a schema is available.
- Logging and failure diagnostics.

### 6.2 Suggested project structure

```text
eventhub-qa/
├── README.md
├── requirements.txt
├── pytest.ini
├── .env.example
├── config/
│   └── settings.py
├── clients/
│   ├── api_client.py
│   ├── auth_client.py
│   ├── events_client.py
│   └── bookings_client.py
├── tests/
│   ├── conftest.py
│   ├── api/
│   │   ├── test_health.py
│   │   ├── test_auth.py
│   │   ├── test_events.py
│   │   └── test_bookings.py
│   └── ui/
│       ├── test_login.py
│       └── test_registration.py
├── pages/
│   ├── login_page.py
│   └── registration_page.py
├── test_data/
│   └── users.json
├── reports/
└── utils/
    ├── logger.py
    └── data_factory.py
```

### 6.3 Minimal reusable API client

This example deliberately does not invent payload schemas or expected status codes. Supply the values from Swagger.

```python
import requests


class ApiClient:
    def __init__(self, base_url, timeout=20):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.session = requests.Session()

    def request(self, method, path, **kwargs):
        url = f"{self.base_url}/{path.lstrip('/')}"
        return self.session.request(
            method=method,
            url=url,
            timeout=self.timeout,
            **kwargs
        )

    def get(self, path, **kwargs):
        return self.request("GET", path, **kwargs)

    def post(self, path, **kwargs):
        return self.request("POST", path, **kwargs)

    def put(self, path, **kwargs):
        return self.request("PUT", path, **kwargs)

    def delete(self, path, **kwargs):
        return self.request("DELETE", path, **kwargs)
```

### 6.4 Example Pytest health test

The endpoint path is documented. The expected response contract must be read from Swagger before asserting a specific JSON body.

```python
import os
import pytest
from clients.api_client import ApiClient


@pytest.fixture(scope="session")
def api():
    base_url = os.getenv(
        "EVENTHUB_API_BASE_URL",
        "https://api.eventhub.rahulshettyacademy.com/api"
    )
    return ApiClient(base_url)


def test_health_endpoint_is_reachable(api):
    response = api.get("/health")

    # Replace with the exact documented success code
    # after checking the live Swagger response definition.
    assert response.status_code < 500
    assert response.headers.get("Content-Type", "").startswith(
        ("application/json", "text/")
    )
```

This is a reachability smoke check, not a complete health-contract test. Once the Swagger response schema is known, assert the exact status code and required response properties.

### 6.5 Example parametrized input validation pattern

```python
import pytest


@pytest.mark.parametrize(
    "password, expected_valid",
    [
        ("Abcdef1!", True),
        ("Abcdef1", False),   # no special character
        ("abcdef1!", False),  # no uppercase
        ("Abcdefg!", False),  # no number
        ("Ab1!", False),      # below documented minimum length
    ],
)
def test_registration_password_policy(password, expected_valid):
    has_min_length = len(password) >= 8
    has_uppercase = any(char.isupper() for char in password)
    has_number = any(char.isdigit() for char in password)
    has_special = any(not char.isalnum() for char in password)

    actual_valid = (
        has_min_length and has_uppercase and has_number and has_special
    )

    assert actual_valid is expected_valid
```

This tests the published password guidance locally. It does not prove that the server enforces the same rule; create API/UI tests to verify server-side enforcement.

### 6.6 Pytest topics to master

- Fixtures: function, class, module and session scope; fixture dependencies.
- `conftest.py`: shared fixtures and hooks.
- Parametrization: multiple inputs without duplicated test code.
- Markers: `smoke`, `regression`, `api`, `ui`, `negative`, `slow`.
- Setup/teardown: deterministic cleanup.
- `pytest.ini`: project-wide test configuration.
- `pytest-xdist`: parallel execution only when test data is isolated.
- `pytest-html` or Allure: execution reporting.
- Hooks: customize reporting and test lifecycle.
- `skip` and `xfail`: document known limitations carefully.
- Assertions: compare status, schema, values and state transitions.
- Reruns: use sparingly; do not hide flaky tests.

---

## 7. Selenium UI automation skills (Python)

### 7.1 Core skills

- Selenium WebDriver lifecycle.
- Locator strategies: ID, name, CSS selector, XPath and accessible attributes.
- Explicit waits with `WebDriverWait` and expected conditions.
- Avoid fixed sleeps except for controlled diagnostic experiments.
- Handling stale elements by re-locating elements after DOM updates.
- Browser options and headless execution.
- Screenshots and browser logs on failure.
- Page Object Model (POM).
- Test data separation.
- Cross-browser execution where supported.
- Keyboard and form submission behavior.
- Cookie/session handling in test setup.

### 7.2 Locator strategy

Inspect the live DOM before selecting locators. Prefer:
1. Stable unique IDs or names.
2. Accessible role/name or stable test attributes, if present.
3. Stable CSS selectors.
4. Relative XPath when necessary.

Avoid brittle absolute XPath, selectors based on styling classes that frequently change, and positional selectors without a clear reason.

### 7.3 Example login Page Object template

The selectors below are placeholders. Replace them with selectors inspected from the actual EventHub DOM.

```python
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


class LoginPage:
    # Replace placeholder selectors after inspecting the real DOM.
    EMAIL = (By.CSS_SELECTOR, "[data-testid='email']")
    PASSWORD = (By.CSS_SELECTOR, "[data-testid='password']")
    SUBMIT = (By.CSS_SELECTOR, "[data-testid='login-submit']")

    def __init__(self, driver):
        self.driver = driver
        self.wait = WebDriverWait(driver, 10)

    def open(self, base_url):
        self.driver.get(f"{base_url.rstrip('/')}/login")

    def login(self, email, password):
        self.wait.until(
            EC.visibility_of_element_located(self.EMAIL)
        ).send_keys(email)

        self.wait.until(
            EC.visibility_of_element_located(self.PASSWORD)
        ).send_keys(password)

        self.wait.until(
            EC.element_to_be_clickable(self.SUBMIT)
        ).click()
```

Do not copy these placeholder `data-testid` values into a real test suite unless the application actually exposes them.

### 7.4 Selenium test scenarios

- Login page loads and key controls are visible.
- Required-field validation.
- Invalid credentials.
- Valid login with a controlled test account.
- Registration password validation.
- Confirm-password mismatch.
- Navigation between login and registration.
- Keyboard navigation and Enter submission.
- Error message visibility and accessibility.
- Session persistence after refresh, if designed.
- Logout and protected-page behavior, if logout exists.
- Browser back/forward behavior.
- Responsive layout at agreed viewport sizes.

---

## 8. Playwright skills

Playwright is an alternative browser automation tool. Do not mix Playwright syntax into a Selenium-only framework.

Key skills:
- Browser, context and page lifecycle.
- Locators by role, label, placeholder and test ID.
- Auto-waiting and web-first assertions.
- Browser contexts for test isolation.
- Storage state, only for controlled authenticated tests.
- Network interception and request/response observation.
- APIRequestContext for API testing.
- Screenshots, video and trace viewer.
- Parallel execution and worker-safe test data.

Python example (selectors are illustrative and must be confirmed from the DOM):

```python
from playwright.sync_api import Page, expect


def test_login_form_is_available(page: Page):
    page.goto("https://eventhub.rahulshettyacademy.com/login")

    # Replace accessible names with the actual inspected UI labels.
    expect(page).to_have_url(
        "https://eventhub.rahulshettyacademy.com/login"
    )
    expect(page.locator("body")).to_be_visible()
```

This is only a page-load smoke test. Add field and submission assertions after inspecting the rendered controls and expected behavior.

---

## 9. Authentication and session security testing

Test security only within the authorized sandbox and avoid destructive or abusive activity.

- Verify protected API operations reject requests without required authentication.
- Verify malformed and invalid tokens are rejected.
- Verify a user cannot read another user's private booking unless explicitly permitted.
- Verify event mutation permissions against documented roles.
- Verify passwords are never returned in API responses.
- Verify authentication tokens are not written to application logs or exposed in page URLs.
- Verify password inputs are masked by default, unless the user intentionally toggles visibility.
- Verify HTTPS is used for public authentication and API traffic.
- Verify logout/session invalidation according to the documented design.
- Verify errors do not disclose stack traces, secrets or internal implementation details.
- Verify server-side validation; client-side validation alone is insufficient.

Do not perform password spraying, brute-force attempts, denial-of-service tests, destructive data manipulation or tests against other users' accounts.

---

## 10. Booking data integrity and concurrency

Because the published API description says booking creation is atomic and decrements seats in the same database transaction, build a focused test around that stated property.

### Suggested controlled test

1. Create or identify a dedicated test event with a known small seat inventory using permitted setup operations.
2. Record the initial available-seat value through an authorized read operation.
3. Submit controlled booking requests from separate test clients at nearly the same time.
4. Collect every response and booking reference.
5. Re-read the event and booking records.
6. Compare successful bookings with the seat inventory and documented business rules.
7. Verify no oversell, negative inventory, orphaned booking or partial update occurred.
8. Clean up using supported cancellation operations if appropriate.

Expected invariant to validate: successful bookings must not exceed the available inventory. The exact seat-count response field and cancellation effect must come from the API schema/business rules.

---

## 11. Non-functional testing

### 11.1 Compatibility
- Chrome, Firefox and Edge versions agreed by the project.
- Desktop and mobile viewport sizes.
- Keyboard-only interaction.
- Browser zoom and text scaling.
- Different network conditions where authorized.

### 11.2 Accessibility
- Inputs have programmatic labels.
- Buttons and links have meaningful accessible names.
- Keyboard focus is visible and follows a logical order.
- Validation errors are associated with the relevant fields.
- Color is not the only way errors or status are communicated.
- Text contrast and page structure meet the agreed WCAG target.
- Screen-reader announcements are appropriate for dynamic errors and status updates.

### 11.3 Performance
- Measure page load and interaction timings using an agreed tool and baseline.
- Measure API latency for representative requests.
- Separate client rendering time from server response time.
- Test realistic concurrency only in an approved environment.
- Do not invent performance thresholds; agree targets with the product/team.

### 11.4 Reliability
- Refresh and retry behavior.
- Temporary network failure.
- API timeout handling.
- Duplicate-submit protection.
- Consistency after a failed or interrupted booking request.

---

## 12. Defect reporting

Every defect should include:

- Defect ID and concise title.
- Environment: URL, browser/version, OS, viewport and date.
- Build/version if available.
- Preconditions and test data (synthetic only).
- Exact reproduction steps.
- Expected result based on requirement or contract.
- Actual result.
- Frequency/reproducibility.
- Screenshot, video, console output or sanitized API request/response.
- Severity and priority with rationale.
- Related requirement/test case.
- Regression scope.

### Example defect title

`[Booking][API] Concurrent requests allow bookings beyond the event's available seat inventory`

Use this title only if the behavior is reproduced and confirmed.

### Severity versus priority

- **Severity** describes technical/user impact.
- **Priority** describes urgency to fix.
- A critical security or data-integrity issue may be high severity even if the affected workflow is uncommon.
- Do not assign severity based only on how easy the defect is to reproduce.

---

## 13. Framework quality and maintainability

A good automation framework should provide:

- Clear separation between tests, page objects, API clients, data and configuration.
- No hard-coded secrets.
- Reusable setup and teardown.
- Unique test data and deterministic cleanup.
- Stable locators and explicit waits.
- Meaningful assertion messages.
- Logs and screenshots on failure.
- Separate smoke and regression suites.
- No dependency on test execution order.
- Parallel-safe tests.
- CI-friendly exit codes and reports.
- Pinned dependency versions and documented setup.

Avoid:
- One enormous test file.
- Repeated login code in every test.
- Hard-coded sleeps.
- Shared mutable accounts across parallel workers.
- Assertions against undocumented response fields.
- Catching exceptions and marking the test as passed.
- Automatic retries that conceal real product defects.

---

## 14. CI/CD skills

A typical pipeline can contain:

1. Checkout source code.
2. Set up Python and install pinned dependencies.
3. Load secrets from the CI secret store.
4. Run linting/static checks.
5. Run API smoke tests.
6. Run UI smoke tests in headless browser mode.
7. Run broader regression tests on an agreed schedule or release trigger.
8. Publish JUnit/HTML/Allure reports and diagnostic artifacts.
9. Fail the pipeline when required tests fail.
10. Preserve enough logs to reproduce failures without exposing credentials.

Example commands:

```bash
python -m venv .venv
# Activate the virtual environment using the command for your OS.
pip install -r requirements.txt

pytest -m "smoke" --junitxml=reports/smoke.xml
pytest -m "api" --html=reports/api-report.html
pytest -m "ui" --html=reports/ui-report.html
```

The commands assume the relevant markers and report plugin are configured in the project.

---

## 15. Suggested test execution plan

| Phase | Work | Deliverable |
|---|---|---|
| 1. Reconnaissance | Inspect login, registration, Swagger and navigation | UI inventory and API contract notes |
| 2. Test analysis | Identify rules, risks, roles and test data | Test scenarios and traceability |
| 3. Manual smoke | Verify core pages and basic flows | Smoke execution report |
| 4. API validation | Test auth, events, bookings, health and config | API test report |
| 5. UI automation | Automate stable login/registration checks | UI automation suite |
| 6. Business workflows | Test event CRUD and booking lifecycle | Workflow regression suite |
| 7. Data integrity | Test booking atomicity in isolated data | Concurrency/data-integrity evidence |
| 8. Non-functional | Accessibility, compatibility and performance | Non-functional findings |
| 9. CI integration | Run selected suites and publish artifacts | Pipeline and reports |
| 10. Closure | Review defects, coverage and residual risk | QA sign-off recommendation |

### Entry criteria
- Test environment is available.
- Scope and expected behavior are understood.
- Swagger contract is accessible.
- Synthetic test accounts and isolated data are available.
- Destructive operations are approved.

### Exit criteria
- Planned tests have execution status.
- Critical/high defects are resolved or formally accepted.
- Regression impact is assessed.
- No unresolved data-integrity issue remains without explicit risk acceptance.
- Reports and evidence are accessible.
- Known limitations are documented.

---

## 16. QA interview and practical demonstration topics

Be prepared to explain and demonstrate:

1. How you derive test scenarios from a login requirement.
2. Difference between authentication and authorization.
3. How to test registration password policy at boundaries.
4. How to validate REST API methods, status codes, headers and JSON schemas.
5. How to design reusable API clients in Python.
6. Why Pytest fixtures are useful and how fixture scope affects test data.
7. How parametrization reduces duplicate tests.
8. How Selenium explicit waits differ from fixed sleeps.
9. How Page Object Model improves maintainability.
10. How to debug a flaky UI test.
11. How to isolate tests for parallel execution.
12. How to test booking cancellation and seat inventory.
13. How to test atomicity and race conditions safely.
14. How to prevent secrets from leaking into logs and reports.
15. How to integrate smoke and regression suites into CI/CD.
16. How to report a defect with reproducible evidence.
17. How to distinguish a product defect from a test-script defect.
18. How to decide release readiness using risk and defect status.

---

## 17. Evidence log and unknowns to resolve

Complete this section during hands-on exploration.

| Item | Current status | Evidence to capture |
|---|---|---|
| Login field names and labels | Not confirmed in this document | DOM/UI screenshot |
| Login validation copy | Not confirmed | UI execution |
| Registration password rule | Publicly described | Verify UI and API enforcement |
| Registration API schema | Not transcribed here | Swagger request/response schema |
| Login API schema | Not transcribed here | Swagger request/response schema |
| Token format and expiry | Not confirmed | Swagger security scheme and observed response |
| Event data schema | Not transcribed here | Swagger schemas |
| Booking data schema | Not transcribed here | Swagger schemas |
| Role permissions | Not confirmed | Contract or controlled role tests |
| Seat cancellation rule | Not confirmed | Business requirement/API contract |
| Pagination/filtering | Not confirmed | Swagger parameters and UI behavior |
| Logout/session behavior | Not confirmed | UI inspection and auth contract |
| Browser support matrix | Not confirmed | Product requirement |

---

## 18. References

- EventHub login: https://eventhub.rahulshettyacademy.com/login
- EventHub registration: https://eventhub.rahulshettyacademy.com/register
- EventHub Swagger: https://api.eventhub.rahulshettyacademy.com/api/docs/
- Rahul Shetty Academy practice hub: https://rahulshettyacademy.com/practice

The public login and registration pages and the Swagger documentation were inspected while preparing this guide. The Swagger operation names and paths above are based on the published documentation links. All request schemas, response contracts, status codes and detailed business rules should be taken from the live Swagger specification and verified in the sandbox before being encoded as automated assertions.

---

## 19. Final QA principle

**Test what the product promises, not what the test author assumes.** Use the UI to discover actual controls, Swagger to establish the API contract, requirements to establish business rules, and observed evidence to support every defect and assertion.
