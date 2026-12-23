# Booking Management - Create and Update Test Cases

**Application:** EventHub
**Status:** Scenario design only; not execution evidence

This document covers the create and update operations relevant to EventHub booking management:

- Creating a booking.
- Creating an event used as booking inventory.
- Updating an event and verifying existing booking behavior.
- Rejected and unauthorized create/update operations.

No booking update operation is documented in the existing API coverage. A booking lifecycle update is therefore represented by cancellation in the existing suite, not by a booking `PUT` operation.

## BOOK-C01 - Create a booking for an available event

**Priority:** P1

**Preconditions:**

- The user is signed in.
- A test event exists with at least 2 available seats.

**Steps:**

1. Open the event details page.
2. Set the quantity to 2.
3. Enter customer name, email and phone number.
4. Submit the booking once.
5. Retrieve the booking and event through the API.

**Expected:**

- The booking is created once.
- Confirmation includes the booking reference and correct total price.
- The event seat count decreases by 2.
- The booking appears in the user's My Bookings list.

**Basis:** Observed in existing UI and API test coverage.

**Automate:** Yes

## BOOK-C02 - Reject an invalid booking quantity

**Priority:** P1

**Preconditions:**

- A test event exists with 20 available seats.

**Steps:**

1. Attempt to create a booking with quantity 1.
2. Attempt to create a booking with quantity 10.
3. Repeat with quantities 0, 11, -1 and 1.5.

**Expected:**

- Quantities 1 and 10 are accepted.
- Quantities 0, 11, -1 and 1.5 are rejected.
- Validation identifies `quantity` as an integer between 1 and 10.
- Rejected requests do not change the event seat count or create a booking.

**Basis:** Observed in existing API test coverage.

**Automate:** Yes

## BOOK-C03 - Reject a booking that exceeds remaining inventory

**Priority:** P1

**Preconditions:**

- A test event exists with exactly 1 available seat.

**Steps:**

1. Submit a booking request for 3 seats.
2. Retrieve the event and account bookings.

**Expected:**

- The booking is rejected.
- The response clearly identifies that only 1 seat is available.
- No booking is created.
- The available seat count remains 1.

**Basis:** Observed in existing API test coverage.

**Automate:** Yes

## EVT-C01 - Authorized user creates an event

**Priority:** P1

**Preconditions:**

- The user has permission to create events.
- Unique test data is available.

**Steps:**

1. Open the event creation form or call the event create API.
2. Enter a unique title, category, city, venue, future date and valid price and seat count.
3. Submit the event once.
4. Retrieve the created event.

**Expected:**

- The event is created and assigned an identifier.
- The event appears in event searches and in the event details view.
- The initial available seat count equals the configured total seat count.
- Repeated submission of one logical action does not create duplicate events.

**Basis:** Confirmed create-event behavior in existing UI/API coverage.

**Automate:** Yes

## EVT-C02 - Reject invalid event create data

**Priority:** P1

**Preconditions:**

- The user has permission to create events.

**Steps:**

1. Submit event creation with missing required fields.
2. Submit invalid date, price and total-seat values.
3. Submit incorrect field types supported by the test environment.

**Expected:**

- Invalid requests are rejected.
- Validation identifies the relevant fields.
- No partially created event is stored.
- The event list remains unchanged.

**Basis:** Requirements and API validation behavior are subject to live contract confirmation.

**Automate:** Yes after live validation contracts are confirmed

## EVT-C03 - Unauthorized user cannot create an event

**Priority:** P0

**Preconditions:**

- A synthetic account without event creation permission is available.

**Steps:**

1. Attempt event creation through the UI and API as the unauthorized account.
2. Search for the proposed event title.

**Expected:**

- The operation is denied or unavailable.
- No event is created.
- The response does not disclose internal implementation details.

**Basis:** Role authorization is to be confirmed from the live application contract.

**Automate:** Yes after permissions are confirmed

## EVT-U01 - Authorized user updates event details

**Priority:** P1

**Preconditions:**

- An event created by the test account exists.
- The account has permission to update the event.

**Steps:**

1. Open the event update form or call the event update API.
2. Change the title and one other permitted field.
3. Submit the update.
4. Retrieve the event and repeat the search or event-list check.

**Expected:**

- The permitted fields are updated and persisted.
- Unchanged fields remain unchanged unless replacement semantics apply.
- Event list and details views show the same updated values.
- Unrelated events are not changed.

**Basis:** Existing API test patterns and the documented event update operation.

**Automate:** Yes after live field and replacement semantics are confirmed

## EVT-U02 - Update does not change another user's event

**Priority:** P0

**Preconditions:**

- User A owns a test event.
- User B is signed in.

**Steps:**

1. As User B, submit an update to User A's event.
2. Retrieve the event as User A.

**Expected:**

- The update is denied or the event is not found.
- The original event title and fields remain unchanged.
- No seat or booking state is changed.

**Basis:** Observed in existing API security coverage.

**Automate:** Yes

## EVT-U03 - Reject invalid event update data

**Priority:** P1

**Preconditions:**

- A test event exists.
- The user has permission to update it.

**Steps:**

1. Submit an update with missing or invalid required fields.
2. Submit an invalid date, price, or total-seat value.
3. Retrieve the original event.

**Expected:**

- The update is rejected.
- Validation identifies the invalid fields.
- The original event remains unchanged.

**Basis:** Live validation contract is not fully established.

**Automate:** Yes after live validation contracts are confirmed

## EVT-U04 - Update cannot reduce seats below confirmed bookings

**Priority:** P0

**Preconditions:**

- A test event has confirmed bookings totaling 5 seats.
- The event owner is signed in.

**Steps:**

1. Attempt to update the event's total seat count to 3.
2. Retrieve the event and confirmed bookings.

**Expected:**

- The update is rejected or clearly reports the existing-seat conflict.
- Existing bookings remain confirmed.
- The available and total seat counts remain consistent.
- No booking is orphaned or cancelled automatically unless that behavior is documented.

**Basis:** Data-integrity rule to be confirmed in the event or booking contract.

**Automate:** Provisional

## EVT-U05 - Missing event update target returns a safe response

**Priority:** P2

**Preconditions:**

- A known invalid event identifier is available.

**Steps:**

1. Attempt to update event ID 99999999.
2. Inspect the UI/API response.

**Expected:**

- A safe not-found or invalid-resource response is returned.
- No unrelated event is updated.
- No internal stack trace or database detail is disclosed.

**Basis:** Not-found behavior is observed for event reads; update behavior requires confirmation.

**Automate:** Yes after update response contract is confirmed

## Open Questions

- Is event creation and update restricted to a role, or are all authenticated users permitted?
- What exact required fields and validation boundaries apply when creating or updating an event?
- Does event update use full replacement or partial update semantics?
- Can an event's total seat count be changed after bookings exist?
- What happens to existing bookings if an event is updated or deleted?
- Is there a separate booking update operation, or is cancellation the only booking state change?
- What exact HTTP status codes and error response shapes are returned for create/update failures?
- Are duplicate create submissions protected by the UI, API or both?

## Deliberately Not Covered

- Password spraying, brute-force testing or destructive account testing.
- Load or concurrency testing outside isolated test events.
- Modifying static or other users' shared events.
- Performance thresholds without approved targets.
- Booking quantity changes when no booking update operation exists in the documented API.
