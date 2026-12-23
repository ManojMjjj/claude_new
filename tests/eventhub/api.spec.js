// @ts-check
import { test, expect, client, newUser } from './fixtures';

test('BOOK-S01 two simultaneous requests cannot both book the last seat', async ({ api }) => {
  const event = await api.createEvent({ totalSeats: 1 });

  const results = await Promise.all([api.book(event.id, 1), api.book(event.id, 1)]);

  expect(results.map(r => r.status).sort()).toEqual([201, 400]);
  expect(await api.bookingsFor(event.id)).toHaveLength(1);
  expect(await api.seatsLeft(event.id)).toBe(0);
});

test("SEC-S01 a user cannot open or cancel another user's booking", async ({ api, otherApi }) => {
  const event = await api.createEvent();
  const booking = (await api.book(event.id, 2)).body.data;

  expect((await otherApi.call('GET', `/bookings/${booking.id}`)).status).toBe(403);
  expect((await otherApi.call('GET', `/bookings/ref/${booking.bookingRef}`)).status).toBe(403);
  expect((await otherApi.call('DELETE', `/bookings/${booking.id}`)).status).toBe(404);
  expect((await otherApi.call('GET', '/bookings')).body.data).toEqual([]);

  const after = await api.call('GET', `/bookings/${booking.id}`);
  expect(after.status).toBe(200);
  expect(after.body.data).toMatchObject({ quantity: 2, status: 'confirmed' });
});

test("SEC-S02 a user cannot update another user's event", async ({ api, otherApi }) => {
  const event = await api.createEvent();
  const { title, description, category, venue, city, eventDate, totalSeats } = event;

  const result = await otherApi.call('PUT', `/events/${event.id}`, {
    title: 'Changed by someone else', description, category, venue, city, eventDate, totalSeats, price: 1,
  });

  expect(result.status).toBe(404);
  expect((await api.call('GET', `/events/${event.id}`)).body.data).toMatchObject({ title, price: event.price });
});

for (const [name, token] of [['no token', undefined], ['an invalid token', 'not-a-token']]) {
  test(`SEC-S03 bookings are refused with ${name}`, async ({ request }) => {
    const { status, body } = await client(request, token).call('GET', '/bookings');

    expect(status).toBe(401);
    expect(body.data).toBeUndefined();
  });
}

test('AUTH-S01 a new user can register, sign in and use the token', async ({ request }) => {
  const user = newUser();
  const anonymous = client(request);

  expect((await anonymous.call('POST', '/auth/register', user)).status).toBe(201);
  const login = await anonymous.call('POST', '/auth/login', user);
  expect(login.status).toBe(200);

  const me = await client(request, login.body.token).call('GET', '/auth/me');
  expect(me.status).toBe(200);
  expect(me.body.user.email).toBe(user.email);
});

test('AUTH-S03 an email cannot be registered twice', async ({ request, account }) => {
  const { email, password } = account;
  const anonymous = client(request);

  const again = await anonymous.call('POST', '/auth/register', { email, password: 'Different1!' });

  expect(again.status).toBe(400);
  expect(again.body.error).toBe('Email already registered');
  expect((await anonymous.call('POST', '/auth/login', { email, password })).status).toBe(200);
});

test('BOOK-S02 booking returns the total and a reference, and takes the seats', async ({ api }) => {
  const event = await api.createEvent({ price: 1500, totalSeats: 10 });

  const { status, body } = await api.book(event.id, 2);

  expect(status).toBe(201);
  expect(body.message).toBe('Booking confirmed!');
  expect(Number(body.data.totalPrice)).toBe(3000);
  // The API docs say EVT-XXXXXX, but the live site uses prefixes such as "P-".
  expect(body.data.bookingRef).toMatch(/^[A-Z]+-[A-Z0-9]{6}$/);
  expect((await api.call('GET', `/bookings/ref/${body.data.bookingRef}`)).body.data.id).toBe(body.data.id);
  expect(await api.seatsLeft(event.id)).toBe(8);
});

test('BOOK-S03 more seats than remain cannot be booked', async ({ api }) => {
  const event = await api.createEvent({ totalSeats: 1 });

  const { status, body } = await api.book(event.id, 3);

  expect(status).toBe(400);
  expect(body.error).toBe('Only 1 seat(s) available, but 3 requested');
  expect(await api.seatsLeft(event.id)).toBe(1);
});

test('BOOK-S05 cancelling twice restores the seats only once', async ({ api }) => {
  const event = await api.createEvent({ totalSeats: 10 });
  await api.book(event.id, 3); // Kept, so that a second restore would show.
  const booking = (await api.book(event.id, 2)).body.data;

  expect((await api.call('DELETE', `/bookings/${booking.id}`)).status).toBe(200);
  expect((await api.call('DELETE', `/bookings/${booking.id}`)).status).toBe(404);

  expect((await api.call('GET', `/bookings/${booking.id}`)).status).toBe(404);
  expect(await api.seatsLeft(event.id)).toBe(7);
});

for (const quantity of [1, 10]) {
  test(`BOOK-S07 quantity ${quantity} is accepted`, async ({ api }) => {
    const event = await api.createEvent({ totalSeats: 20 });
    expect((await api.book(event.id, quantity)).status).toBe(201);
  });
}

for (const quantity of [0, 11, -1, 1.5]) {
  test(`BOOK-S07 quantity ${quantity} is rejected`, async ({ api }) => {
    const event = await api.createEvent({ totalSeats: 20 });

    const { status, body } = await api.book(event.id, quantity);

    expect(status).toBe(400);
    expect(body.details).toEqual([
      { field: 'quantity', message: 'Quantity must be an integer between 1 and 10' },
    ]);
  });
}

test('EVT-S03 an unknown event or booking returns 404', async ({ api }) => {
  const event = await api.call('GET', '/events/99999999');
  expect(event.status).toBe(404);
  expect(event.body.error).toBe('Event with id 99999999 not found');

  const booking = await api.call('GET', '/bookings/ref/EVT-ZZZZZZ');
  expect(booking.status).toBe(404);
  expect(booking.body.error).toContain('not found');
});

// The site keeps only an account's 9 newest bookings, so use a small page size.
test('BOOK-S08 bookings are split into pages without repeats', async ({ api }) => {
  const event = await api.createEvent();
  const ids = [];
  for (let i = 0; i < 6; i++) ids.push((await api.book(event.id, 1)).body.data.id);

  const first = await api.call('GET', `/bookings?eventId=${event.id}&page=1&limit=4`);
  const second = await api.call('GET', `/bookings?eventId=${event.id}&page=2&limit=4`);

  expect(first.body.data).toHaveLength(4);
  expect(second.body.data).toHaveLength(2);
  expect(first.body.pagination).toMatchObject({ total: 6, totalPages: 2 });
  const listed = [...first.body.data, ...second.body.data].map(b => b.id);
  expect(listed.sort()).toEqual(ids.sort());
});
