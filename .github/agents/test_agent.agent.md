---
name: test_agent
description: Describe what this custom agent does and when to use it.
argument-hint: The inputs this agent expects, e.g., "a task to implement" or "a question to answer".

---

## 1. Purpose and test-design approach

This document defines realistic, scenario-based tests for EventHub. It considers two perspectives:

1. **Senior QA/test designer:** business workflows, integration, state transitions, data integrity, risk, coverage, observability and regression.
2. **Vulnerable or at-risk user:** a user who may have limited digital literacy, a disability, a slow or unstable connection, an older device, difficulty understanding validation, or who may be exposed to account/privacy/security risks.

“Vulnerable user” is used here in an inclusive product-safety sense. It does not imply that the user is at fault. The application should prevent avoidable harm, communicate clearly and recover safely.

### Evidence boundaries

Publicly inspected information confirms:
- EventHub has login and registration pages.
- The registration page describes email, password and confirm-password inputs.
- Its public password guidance says minimum 8 characters, at least one uppercase letter, one number and one special character.
- The public Swagger documentation advertises Auth (register/login/current-user validation), Events CRUD, Bookings (create/view/cancel), Health and Config operations.
- Swagger describes booking creation as atomic, with seat decrement in the same database transaction.

The following remain to be confirmed from the live UI, Swagger schema or product requirements:
- Exact UI labels, field names, messages and redirects.
- Exact request/response schemas and status codes.
- Token/session format, expiration and logout behavior.
- Event/booking business rules, role permissions and cancellation policy.
- Seat count field names, pagination, search, filters and pricing rules.
- Accessibility conformance target and supported browser matrix.

Do not report an expected result as a product requirement unless it is supported by an agreed requirement, contract or observed baseline.

---

## 2. Risk-based priority model

| Priority | Meaning | Typical examples |
|---|---|---|
| P0 / Critical | Data exposure, account takeover, overselling or major integrity failure | User A can access User B's private booking |
| P1 / High | Core user journey blocked or serious incorrect outcome | Valid user cannot log in; paid/confirmed booking state is wrong |
| P2 / Medium | Important usability or secondary behavior issue | Validation is confusing but user can recover |
| P3 / Low | Cosmetic or low-impact inconsistency | Minor spacing or wording issue |

Severity and priority are related but not identical. Apply the team's defect policy.

---

# 3. Scenario catalogue

## A. Authentication and account access

### AUTH-S01 — First-time user registers with valid information
**Persona:** First-time user with ordinary digital skills  
**Preconditions:** Registration page is available; a unique synthetic email is available.  
**Steps:**
1. Open the registration page.
2. Enter a valid email.
3. Enter a password satisfying the publicly stated policy.
4. Enter the same value in confirm password.
5. Submit once.
6. Observe the response and resulting state.
7. If registration succeeds, attempt sign-in using the created account.

**Expected:**
- Inputs are accepted when they satisfy the actual contract.
- Account creation outcome is clearly communicated.
- User can proceed through the documented next step.
- Password is never displayed in a response or exposed in page content/logs.

**Evidence:** Screenshot, sanitized network request/response, resulting account state.

### AUTH-S02 — User enters an incorrect password
**Persona:** User who mistypes credentials  
**Steps:** Enter a known account identifier with an incorrect password and submit.  
**Expected:**
- Authentication is rejected.
- Feedback is understandable and does not reveal whether an account exists unless that disclosure is explicitly accepted by security requirements.
- Password remains masked by default.
- No partial authenticated state is created.

### AUTH-S03 — User forgets required fields
**Persona:** Inexperienced user  
**Steps:** Submit the login form with both fields empty, then with one field empty.  
**Expected:**
- Required fields are identified clearly.
- Focus and error association help the user locate the issue.
- No unnecessary page reset occurs.
- No request is sent if client-side required validation is designed to block submission; server-side validation must still exist.

### AUTH-S04 — User repeatedly mistypes credentials
**Persona:** User with low digital confidence  
**Steps:** Submit a small number of incorrect attempts within an approved test account.  
**Expected:**
- Safe and clear feedback is provided.
- Any throttling, delay, CAPTCHA or lockout follows the documented policy.
- Account lockout, if present, does not create an easy denial-of-service path against another user.
- Do not perform high-volume guessing or brute-force testing.

### AUTH-S05 — User tries to access a protected page without signing in
**Persona:** Logged-out user opening a saved link  
**Steps:**
1. Start with a clean browser session.
2. Navigate directly to a protected page or invoke a protected API operation identified in Swagger.
3. Observe redirect or API response.
4. Sign in and retry.

**Expected:**
- Protected information is not exposed before authentication.
- The user is directed to an appropriate sign-in flow or receives the documented unauthorized response.
- After successful authentication, intended navigation is restored only if that is the product design.

### AUTH-S06 — Session expires while user is working
**Persona:** User who leaves a tab open  
**Preconditions:** Token/session expiry behavior is known or can be simulated in an approved test environment.  
**Steps:** Sign in, leave the session idle until expiry, then attempt a protected action.  
**Expected:**
- Expired credentials are rejected.
- User receives a clear recovery path.
- Unsaved form data is preserved where safe and technically feasible.
- No action is silently performed under an expired identity.

### AUTH-S07 — User signs out and presses browser Back
**Persona:** Shared-computer user  
**Steps:** Sign in, open a page containing private information, sign out, press Back and refresh.  
**Expected:**
- Private content is not accessible from stale browser state.
- Protected API calls remain unauthorized after logout if logout is intended to invalidate the session.
- Cached content behavior meets the security requirements.

### AUTH-S08 — Two users share one device
**Persona:** Family member or public-computer user  
**Steps:**
1. User A signs in and views their account/booking.
2. User A signs out.
3. User B signs in.
4. User B checks account details and booking list.
5. Use Back and refresh to inspect stale state.

**Expected:**
- User B cannot see User A's private data.
- User-specific state, cached data and tokens are isolated.
- Logout clears or invalidates sensitive state according to the design.

### AUTH-S09 — User pastes credentials with leading/trailing spaces
**Persona:** User copying credentials from a message/password manager  
**Steps:** Paste an identifier and password containing leading/trailing spaces.  
**Expected:**
- Identifier normalization follows the documented rule.
- Password handling follows the security contract; do not silently trim passwords unless explicitly designed.
- Feedback identifies invalid input without exposing secrets.

### AUTH-S10 — User submits twice due to slow response
**Persona:** User on a slow connection  
**Steps:** Submit valid login or registration, then click again while the first request is pending.  
**Expected:**
- UI communicates pending state where applicable.
- Duplicate registration or duplicate side effects are prevented or safely handled.
- No contradictory success/error messages are shown.
- A legitimate retry remains possible after a failure.

---

## B. Inclusive UX and accessibility

### A11Y-S01 — User navigates the login form using only a keyboard
**Persona:** User with limited or no mouse use  
**Steps:** Use Tab, Shift+Tab, Enter and Space to navigate and submit.  
**Expected:**
- All interactive controls are reachable.
- Focus order is logical.
- Focus indicator is visible.
- No keyboard trap occurs.
- Submit and navigation controls work with keyboard input.

### A11Y-S02 — Screen-reader user identifies form fields
**Persona:** Blind or low-vision user  
**Steps:** Inspect accessible name, role, state and label for each field and button using a screen reader/accessibility tree.  
**Expected:**
- Each input has a meaningful programmatic label.
- Required state and validation errors are announced.
- Buttons and links have meaningful accessible names.
- Decorative images do not create confusing announcements.

### A11Y-S03 — User increases browser zoom
**Persona:** Low-vision user  
**Steps:** Test at 200% and 400% zoom, subject to the applicable WCAG evaluation method.  
**Expected:**
- Content remains readable.
- Controls are not hidden or overlapped.
- Horizontal scrolling is avoided for ordinary page content where required by the target conformance criterion.
- User can complete sign-in and registration.

### A11Y-S04 — User has difficulty distinguishing colors
**Persona:** User with color-vision deficiency  
**Steps:** Inspect errors, required fields, disabled states and success states in grayscale and contrast tooling.  
**Expected:**
- Color is not the only signal for error/success/required state.
- Text, icons or programmatic state provide additional information.
- Text and control contrast meet the agreed accessibility standard.

### A11Y-S05 — User uses a mobile viewport
**Persona:** User with a small-screen phone  
**Steps:** Open login and registration at supported narrow viewport sizes; rotate device if relevant.  
**Expected:**
- Fields and buttons remain visible and usable.
- No essential content is clipped.
- Touch targets meet the agreed accessibility criteria.
- On-screen keyboard does not permanently obscure the active field or submit action.

### A11Y-S06 — User has cognitive or reading difficulties
**Persona:** User who benefits from plain language  
**Steps:** Review field labels, password instructions, errors and next-step guidance.  
**Expected:**
- Instructions use clear, consistent language.
- Error text explains what needs correction and how.
- Technical codes are not shown as the only explanation.
- User is not forced to remember information from a previous screen unnecessarily.

### A11Y-S07 — User submits a form with an error
**Persona:** User who needs assistive technology  
**Steps:** Submit invalid data and inspect focus, error association and announcement.  
**Expected:**
- Focus moves appropriately or an error summary is announced.
- Each error is programmatically associated with its field.
- Correcting one field does not erase unrelated user input.

### A11Y-S08 — User has slow motor control
**Persona:** User who needs extra time to interact  
**Steps:** Use controls slowly, pause between actions and test any timed behavior.  
**Expected:**
- No unnecessary short timeout prevents completion.
- Controls do not require rapid repeated interaction.
- If a timeout exists, warning and extension behavior meet the product requirements.

---

## C. Event discovery and event CRUD

The API documentation advertises event CRUD. Verify the exact UI routes, fields, permissions and schemas before executing these scenarios.

### EVT-S01 — User views the event list
**Persona:** Visitor looking for an event  
**Steps:** Open the event listing through the available UI or documented API operation.  
**Expected:**
- Event data is rendered consistently with the API response.
- Empty, loading and error states are understandable.
- No event is duplicated or silently omitted.

### EVT-S02 — User opens an event that no longer exists
**Persona:** User follows an old shared link  
**Steps:** Request an invalid or deleted event identifier using the documented route.  
**Expected:**
- A safe not-found state is presented.
- No unrelated event data is shown.
- The user can navigate back to available events.

### EVT-S03 — User opens an event with incomplete information
**Persona:** User relying on event details to decide  
**Steps:** Use controlled test data with optional fields omitted or null, if the schema permits.  
**Expected:**
- UI handles missing optional values gracefully.
- Required information is not fabricated.
- No broken layout or raw `null`/`undefined` text is displayed.

### EVT-S04 — Authorized user creates an event
**Persona:** User with documented event-creation permission  
**Steps:** Submit a valid event body using the supported UI/API operation.  
**Expected:**
- Resource is created according to the API contract.
- Returned identifier can be used to retrieve the event.
- List/detail views reflect the created data.
- No duplicate resource is created from one logical submission.

### EVT-S05 — Unauthorized user attempts event creation
**Persona:** Ordinary attendee  
**Steps:** Attempt the create operation without required authorization.  
**Expected:**
- Operation is denied.
- No event record is created.
- Error response does not reveal internal details.

### EVT-S06 — Authorized user updates an event
**Steps:** Update one field of a controlled event and retrieve it again.  
**Expected:**
- Intended field changes.
- Unmodified fields remain unchanged unless the API contract defines replacement semantics.
- Updated data persists and is reflected in relevant views.

### EVT-S07 — User submits invalid event data
**Steps:** Test missing required fields, incorrect types, invalid dates and boundary values defined by Swagger.  
**Expected:**
- Invalid data is rejected according to the contract.
- Error response identifies the relevant validation issue safely.
- No partial or malformed record is stored.

### EVT-S08 — Event is deleted while another user views it
**Persona:** Attendee with an open event page  
**Steps:** User A opens an event; an authorized User B deletes it in a controlled test environment; User A refreshes or attempts booking.  
**Expected:**
- The UI does not allow a booking against a deleted event.
- User A receives a clear state update.
- No orphan booking or inconsistent event reference is created.

---

## D. Booking and seat inventory

### BOOK-S01 — User books an event with available seats
**Persona:** Attendee  
**Steps:**
1. Identify a controlled event with available inventory.
2. Sign in as a permitted user.
3. Submit a valid booking request using the documented schema.
4. Record the booking identifier/reference.
5. Retrieve the booking and event state.

**Expected:**
- Booking is created according to the API contract.
- Booking belongs to the correct user and event.
- Inventory changes consistently with the business rule.
- UI and API show consistent booking state.

### BOOK-S02 — User attempts to book a fully booked event
**Persona:** Attendee arriving after the last seat is taken  
**Steps:** Attempt booking against a controlled event with no available seats.  
**Expected:**
- Booking is rejected according to the documented contract.
- No booking record is created.
- Inventory does not become negative.
- UI explains that booking is unavailable.

### BOOK-S03 — Two users compete for the last seat
**Persona:** Two legitimate attendees  
**Steps:**
1. Prepare a test event with exactly one available seat.
2. Submit two controlled booking requests concurrently.
3. Inspect responses, booking records and inventory.

**Expected:**
- At most one booking succeeds for the last seat.
- Inventory never becomes negative.
- No partial booking or orphan record exists.
- Result is consistent with the documented atomic booking behavior.

**Risk:** Critical data-integrity scenario. Run only with permission and isolated test data.

### BOOK-S04 — User double-clicks the booking button
**Persona:** User thinks the first click did not work  
**Steps:** Click submit twice quickly or simulate duplicate delivery in a controlled test.  
**Expected:**
- UI prevents repeated submission where appropriate.
- Backend handles duplicate requests safely according to the contract.
- No duplicate booking is created unintentionally.

### BOOK-S05 — Network drops after booking submission
**Persona:** User on unstable mobile data  
**Steps:**
1. Submit a booking.
2. Interrupt the client connection before the response is received.
3. Restore connectivity.
4. Check booking state before retrying.

**Expected:**
- UI does not falsely claim definite failure if the outcome is unknown.
- User is guided to verify booking status.
- Retry does not create a duplicate booking.
- Backend state remains consistent.

### BOOK-S06 — User refreshes after booking
**Persona:** User wants to confirm booking  
**Steps:** Complete booking, refresh the page and open the booking details.  
**Expected:**
- Booking state persists.
- User sees the correct booking and reference.
- No additional booking is created by refresh.

### BOOK-S07 — User tries to view another user's booking
**Persona:** Curious or malicious authenticated user  
**Steps:** With two synthetic users, attempt to retrieve User B's booking while authenticated as User A, using an identifier obtained only within the controlled test.  
**Expected:**
- Access is denied or data is filtered according to authorization rules.
- Private details are not disclosed.
- Access-control enforcement occurs server-side.

### BOOK-S08 — User cancels a valid booking
**Persona:** Attendee who can no longer attend  
**Steps:** Cancel a controlled booking using the documented operation.  
**Expected:**
- Booking transitions according to the cancellation policy.
- User receives clear confirmation.
- Seat inventory changes only as specified by the business rule.
- Related event and booking views remain consistent.

### BOOK-S09 — User cancels the same booking twice
**Persona:** User repeats an action because the first response was delayed  
**Steps:** Submit cancellation, then repeat after the first result.  
**Expected:**
- Second request is handled safely and consistently.
- No extra inventory is released.
- Booking state is not corrupted.

### BOOK-S10 — User tries to cancel someone else's booking
**Persona:** Authenticated user without ownership  
**Steps:** Attempt cancellation of another synthetic user's booking.  
**Expected:**
- Server denies unauthorized cancellation.
- Booking remains unchanged.
- No seat is incorrectly released.

### BOOK-S11 — User books while event details are stale
**Persona:** User has an event tab open for a long time  
**Steps:** Load event details, have another user consume the remaining inventory, then submit the original user's booking.  
**Expected:**
- Server revalidates availability at booking time.
- Stale UI does not override current inventory.
- User receives an understandable unavailable response.

### BOOK-S12 — User opens a booking reference that is invalid
**Steps:** Request a malformed or unknown booking reference through the documented lookup operation.  
**Expected:**
- Safe validation/not-found response.
- No other booking is returned.
- No internal database error or stack trace is exposed.

---

## E. Network, device and resilience scenarios

### NET-S01 — User opens the site on a slow connection
**Persona:** User on constrained mobile broadband  
**Steps:** Throttle network in browser tools and load login/registration.  
**Expected:**
- Loading state is visible where appropriate.
- Page does not appear falsely complete while key controls are unavailable.
- User receives actionable feedback on timeout/failure.
- Retry does not duplicate side effects.

### NET-S02 — API returns a server error
**Steps:** Use an approved test stub or controlled failure environment to return a 5xx response.  
**Expected:**
- UI displays a safe, understandable error.
- Sensitive server details are not shown.
- User-entered non-sensitive values are preserved where appropriate.
- Application recovers when service becomes available.

### NET-S03 — API returns malformed or unexpected data
**Steps:** Use a mock/stub to return missing fields, wrong types or invalid JSON.  
**Expected:**
- UI fails gracefully.
- No crash or unsafe rendering occurs.
- Diagnostics are logged without credentials or personal data.

### NET-S04 — User refreshes during a pending operation
**Steps:** Start a controlled operation and refresh before response.  
**Expected:**
- Final server state can be determined safely.
- UI does not create duplicate bookings/registrations on reload.
- User receives a clear status.

### NET-S05 — User uses browser back/forward during a form
**Steps:** Enter form data, navigate back/forward and observe state.  
**Expected:**
- Navigation is predictable.
- Sensitive values are not unexpectedly restored on a shared device.
- Form data preservation follows privacy and usability requirements.

### NET-S06 — User's device clock is incorrect
**Steps:** In a controlled environment, alter device clock and inspect event date display or client validation.  
**Expected:**
- Server-authoritative event/booking times remain correct.
- Timezone is communicated clearly.
- Client clock differences do not permit invalid booking windows.

---

## F. Privacy and security abuse cases

Only execute against the authorized EventHub sandbox using synthetic accounts and data.

### SEC-S01 — User manipulates another user's resource identifier
**Persona:** Malicious authenticated user  
**Steps:** Change an event/booking identifier in a request to an identifier belonging to another synthetic user.  
**Expected:**
- Object-level authorization is enforced.
- Unauthorized data is not returned or modified.
- Response does not leak private resource details.

### SEC-S02 — User changes request fields in browser tools
**Persona:** User attempts to bypass UI validation  
**Steps:** Modify a request body to contain invalid or unauthorized values.  
**Expected:**
- Server validates the request independently of the UI.
- Protected fields cannot be changed by an unauthorized client.
- Invalid state is not persisted.

### SEC-S03 — User submits script-like text in input fields
**Persona:** Malicious user  
**Steps:** Use harmless test strings that resemble HTML/script markup in fields where text is accepted.  
**Expected:**
- Input is safely encoded/rendered.
- Script does not execute.
- Stored and reflected content does not create cross-site scripting.
- Do not use destructive payloads or test against other users.

### SEC-S04 — User injects SQL-like characters into input
**Persona:** Malicious user  
**Steps:** Enter harmless quote and delimiter strings in fields and identifiers.  
**Expected:**
- Application treats input as data.
- No query manipulation or unauthorized record access occurs.
- Errors do not reveal SQL statements or database internals.

### SEC-S05 — User attempts to access configuration data
**Persona:** Curious authenticated/unauthenticated user  
**Steps:** Inspect the documented Config operation and its response.  
**Expected:**
- Only intended public configuration is exposed.
- Secrets, internal credentials and sensitive infrastructure details are not returned.
- Access controls match the documented contract.

### SEC-S06 — User inspects browser storage
**Persona:** Shared-device/privacy-conscious user  
**Steps:** Inspect cookies, local storage and session storage after sign-in and sign-out.  
**Expected:**
- Secrets are not stored insecurely.
- Cookie flags and token storage match the security design.
- Logout removes or invalidates session material as required.

### SEC-S07 — User sends unexpected HTTP methods
**Steps:** Call documented resources with unsupported methods in an approved test environment.  
**Expected:**
- Unsupported methods are rejected.
- No unintended state change occurs.
- Error response does not expose implementation details.

### SEC-S08 — User attempts mass assignment
**Persona:** Malicious authenticated user  
**Steps:** Add fields not intended to be user-editable to a request body in a controlled test.  
**Expected:**
- Server ignores or rejects unauthorized fields.
- User identity, role, ownership, price or booking state cannot be self-assigned unless explicitly allowed.

---

## G. Data quality and consistency

### DATA-S01 — Event list and event detail disagree
**Steps:** Retrieve an event collection and its detail resource; compare shared fields.  
**Expected:** Values are consistent unless the contract defines different projections or caching behavior.

### DATA-S02 — Booking references a deleted event
**Steps:** In a controlled test, attempt to delete an event that has an existing booking.  
**Expected:** Behavior follows the documented lifecycle rule; no orphaned or inaccessible booking is created.

### DATA-S03 — User sees a stale booking status
**Steps:** Change booking state through a permitted operation and refresh another client.  
**Expected:** Status converges within the defined consistency expectation.

### DATA-S04 — Duplicate event or booking submissions
**Steps:** Repeat the same logical operation under controlled conditions.  
**Expected:** Duplicate handling follows the API contract and does not corrupt state.

### DATA-S05 — Special characters and Unicode
**Steps:** Use valid Unicode names/text where supported.  
**Expected:** Values are stored, returned and rendered correctly without truncation or encoding corruption.

---

# 4. End-to-end business journeys

## E2E-01 — New user registers, signs in and accesses the application
1. Open registration.
2. Register with a unique synthetic email and compliant password.
3. Observe registration result.
4. Sign in using the newly created account if the flow requires it.
5. Open a protected area or current-user endpoint.
6. Refresh and verify session behavior.

**Pass condition:** The account lifecycle follows the documented flow, and private state is accessible only to the authenticated user.

## E2E-02 — Existing user signs in and books an event
1. Sign in with a controlled account.
2. View available events.
3. Open an event with confirmed inventory.
4. Submit a booking.
5. Capture booking ID/reference.
6. Retrieve booking details.
7. Verify event inventory and booking ownership.

**Pass condition:** UI, API and persisted state agree.

## E2E-03 — User books and cancels
1. Create a booking against a controlled event.
2. Retrieve booking details.
3. Cancel using the documented operation.
4. Retrieve booking again.
5. Re-read event inventory.

**Pass condition:** Booking state and inventory follow the defined cancellation rules with no double-release.

## E2E-04 — Two users compete for one seat
1. Prepare one controlled event with one available seat.
2. Authenticate two synthetic accounts.
3. Send two booking requests concurrently.
4. Collect both results.
5. Inspect booking records and inventory.

**Pass condition:** No overselling, negative inventory or partial state.

## E2E-05 — Shared device privacy
1. User A signs in and opens private booking information.
2. User A signs out.
3. User B signs in.
4. User B checks account and booking pages.
5. Use Back, refresh and direct navigation.

**Pass condition:** User B cannot access User A's data.

## E2E-06 — Vulnerable user recovers from a failed booking
1. User opens an event using a mobile device and slow network.
2. User submits booking.
3. Simulate timeout after server receipt.
4. User sees a pending/unknown outcome message.
5. User follows the recommended status-check path.
6. User retries only if the booking is confirmed absent.

**Pass condition:** The user is not misled into duplicate booking and can recover without losing track of the outcome.

---

# 5. Senior test designer's test data strategy

Use synthetic data only. Do not use real customer passwords, personal email accounts or other users' bookings.

| Data group | Examples | Controls |
|---|---|---|
| User accounts | Valid, invalid, duplicate, two distinct users | Unique synthetic identifiers |
| Passwords | Valid policy, each missing rule, boundary length | Never log actual passwords |
| Event records | Available, one seat, full, invalid ID, deleted | Dedicated test events |
| Bookings | Valid, cancelled, unknown, owned by other user | Separate account ownership |
| Network | Normal, slow, interrupted, timeout | Browser throttling or approved stub |
| Roles | Attendee, event manager/admin if available | Confirm roles before testing |
| Text inputs | Unicode, long strings, markup-like text | Harmless test payloads |

### Test data cleanup
- Keep a record of created test event and booking identifiers.
- Delete/cancel only resources created by the test where permitted.
- Never delete shared or production-like data without approval.
- Verify cleanup rather than assuming it succeeded.
- Ensure parallel workers use independent data.

---

# 6. Automation implementation recommendations

## Suggested Pytest markers

```ini
[pytest]
markers =
    smoke: critical application smoke checks
    auth: authentication and registration tests
    events: event management tests
    bookings: booking lifecycle tests
    security: authorized security validation
    accessibility: accessibility checks
    resilience: network and recovery tests
    concurrency: controlled concurrency tests
    regression: broader regression suite
```

## Suggested automation layers

```text
tests/
  ui/
    test_login_scenarios.py
    test_registration_scenarios.py
    test_event_journeys.py
    test_booking_journeys.py
    test_accessibility.py
  api/
    test_auth_api.py
    test_event_api.py
    test_booking_api.py
    test_authorization.py
    test_booking_integrity.py
  security/
    test_object_authorization.py
    test_input_validation.py
  conftest.py

pages/
  login_page.py
  registration_page.py
  event_page.py
  booking_page.py

clients/
  auth_client.py
  event_client.py
  booking_client.py

utils/
  data_factory.py
  assertions.py
  logging_config.py
```

## Automation design rules
- Use UI locators discovered from the actual DOM; do not invent `data-testid` values.
- Read endpoint schemas and status codes from Swagger before writing API assertions.
- Keep UI tests focused on user-visible behavior.
- Keep API tests focused on contract, authorization and state.
- Use API setup/teardown only when permitted and when it does not bypass the behavior under test.
- Use explicit waits or Playwright's auto-waiting.
- Capture screenshots, traces and sanitized responses on failure.
- Do not log passwords, bearer tokens, cookies or sensitive personal data.
- Run concurrency tests separately with isolated events and accounts.
- Avoid retries that conceal defects or duplicate side effects.

---

# 7. Recommended execution order

| Order | Suite | Reason |
|---:|---|---|
| 1 | Basic page availability | Confirm test environment |
| 2 | Registration and login smoke | Establish account access |
| 3 | Authentication and authorization | Protect user data |
| 4 | Event read flows | Validate discovery |
| 5 | Booking create/read/cancel | Validate core business workflow |
| 6 | Booking data integrity/concurrency | Validate high-risk atomic behavior |
| 7 | Accessibility | Ensure users can complete essential journeys |
| 8 | Network resilience | Validate recovery and avoid duplicate actions |
| 9 | Security abuse cases | Validate server-side protection |
| 10 | Regression | Confirm existing behavior remains stable |

---

# 8. Defect examples (templates, not claimed findings)

### Example 1 — Potential booking integrity defect
**Title:** `[Booking][Critical] Concurrent requests create more bookings than available seats`  
**Precondition:** Dedicated test event has one remaining seat.  
**Steps:** Send two concurrent booking requests using two synthetic users.  
**Expected:** No more than one request succeeds.  
**Actual:** Record the observed response and resulting inventory.  
**Evidence:** Sanitized request IDs, response bodies, event state and booking records.

### Example 2 — Potential privacy defect
**Title:** `[Security][High] Authenticated user can retrieve another user's booking`  
**Precondition:** Two synthetic accounts and a booking owned by User B.  
**Steps:** Authenticate as User A and request User B's booking identifier.  
**Expected:** Access is denied according to the authorization contract.  
**Actual:** Record only the observed behavior.  
**Evidence:** Sanitized API response and account ownership setup.

### Example 3 — Potential accessibility defect
**Title:** `[Accessibility][High] Login validation error is not announced to screen-reader user`  
**Precondition:** Screen reader enabled.  
**Steps:** Submit invalid login form and inspect announcements/focus.  
**Expected:** Error is announced and associated with the relevant input.  
**Actual:** Record observed announcement and focus behavior.  
**Evidence:** Screen recording and accessibility tree snapshot.

---

# 9. QA sign-off checklist

- [ ] Login and registration flows tested.
- [ ] Required-field and password-policy boundaries tested.
- [ ] Protected API access tested.
- [ ] User-to-user data isolation tested.
- [ ] Event read and permitted CRUD flows tested.
- [ ] Booking create, read and cancel flows tested.
- [ ] Seat inventory and atomicity tested with isolated data.
- [ ] Duplicate-submit and retry behavior tested.
- [ ] Keyboard and screen-reader basics tested.
- [ ] Zoom and mobile viewport tested.
- [ ] Network interruption and recovery tested.
- [ ] Security input and authorization cases tested within scope.
- [ ] Defects include reproducible evidence.
- [ ] Test data cleanup verified.
- [ ] Remaining risks and unverified requirements documented.

---

# 10. Source references and limitations

- EventHub login: https://eventhub.rahulshettyacademy.com/login
- EventHub registration: https://eventhub.rahulshettyacademy.com/register
- EventHub API Swagger: https://api.eventhub.rahulshettyacademy.com/api/docs/

This is a designed test-scenario catalogue, not a report of tests already executed. Scenarios must be refined against current UI behavior, the complete Swagger schemas, approved roles, test data and business requirements. No defect is asserted to exist unless it is reproduced and supported by evidence.
# tools: ['vscode', 'execute', 'read', 'agent', 'edit', 'search', 'web', 'todo'] # specify the tools this agent can use. If not set, all enabled tools are allowed.
---

<!-- Tip: Use /create-agent in chat to generate content with agent assistance -->

Define what this custom agent does, including its behavior, capabilities, and any specific instructions for its operation.