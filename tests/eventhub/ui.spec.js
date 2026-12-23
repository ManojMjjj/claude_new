// @ts-check
import { test, expect, newUser, unique } from './fixtures';

/** @typedef {import('@playwright/test').Page} Page */

/** The labels on the registration form aren't associated with their inputs. @param {Page} page */
const registerForm = page => ({
  email: page.getByTestId('register-email'),
  password: page.getByTestId('register-password'),
  confirm: page.getByPlaceholder('Repeat your password'),
  submit: page.getByTestId('register-btn'),
});

/** @param {Page} page */
async function fillCustomer(page) {
  await page.getByLabel('Full Name').fill('Test User');
  await page.getByLabel('Email').fill('test.user@example.com');
  await page.getByLabel('Phone Number').fill('9876543210');
}

/** Presses Tab until the element has focus. @param {Page} page @param {import('@playwright/test').Locator} target */
async function tabTo(page, target) {
  await expect(target).toBeVisible();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate(el => el === document.activeElement)) return;
  }
  throw new Error(`Could not reach ${target} with the Tab key`);
}

test('AUTH-S01 a new user can register, sign out and sign in', async ({ page }) => {
  const user = newUser();
  await page.goto('/register');
  const form = registerForm(page);
  await form.email.fill(user.email);
  await form.password.fill(user.password);
  await form.confirm.fill(user.password);
  await form.submit.click();
  await expect(page.getByTestId('user-email-display')).toHaveText(user.email);

  await page.getByTestId('logout-btn').click();
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByTestId('user-email-display')).toHaveText(user.email);
});

test('AUTH-S02 a wrong password is rejected', async ({ page, account }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill('Wrong-passw0rd');
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page.getByText('Invalid email or password')).toBeVisible();
  await page.goto('/bookings');
  await expect(page).toHaveURL(/\/login/);
});

for (const [problem, password] of [
  ['only 7 characters', 'Passw0!'],
  ['no uppercase letter', 'passw0rd!'],
  ['no number', 'Password!'],
  ['no special character', 'Passw0rdx'],
]) {
  test(`AUTH-S04 a password with ${problem} is rejected`, async ({ page }) => {
    await page.goto('/register');
    const form = registerForm(page);
    await form.email.fill(newUser().email);
    await form.password.fill(password);
    await form.confirm.fill(password);
    await form.submit.click();

    await expect(page.getByText('Password does not meet the requirements below')).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });
}

test('AUTH-S04 a mismatched confirmation is rejected', async ({ page }) => {
  const user = newUser();
  await page.goto('/register');
  const form = registerForm(page);
  await form.email.fill(user.email);
  await form.password.fill(user.password);
  await form.confirm.fill(`${user.password}2`);
  await form.submit.click();

  await expect(page.getByText('Passwords do not match')).toBeVisible();
  await expect(page).toHaveURL(/\/register/);
});

// `api` is requested so that the event is deleted afterwards.
test('EVT-S01 a user can create an event', async ({ signedInPage: page, api }) => {
  const title = `Playwright ${unique()}`;
  await page.goto('/admin/events');
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Category').selectOption('Workshop');
  await page.getByLabel('City').fill('Pune');
  await page.getByLabel('Venue').fill('Test Hall');
  await page.getByLabel('Event Date & Time').fill(`${new Date().getFullYear() + 1}-12-01T10:00`);
  await page.getByLabel('Price').fill('1500');
  await page.getByLabel('Total Seats').fill('50');
  await page.getByTestId('add-event-btn').click();

  await expect(page.getByTestId('event-table-row').filter({ hasText: title })).toContainText('50/50');
  const found = await api.call('GET', `/events?search=${encodeURIComponent(title)}`);
  expect(found.body.data).toHaveLength(1);
  expect(found.body.data[0].availableSeats).toBe(50);
});

test('BOOK-S02 a user can book two tickets', async ({ signedInPage: page, api }) => {
  const event = await api.createEvent({ price: 1500, totalSeats: 10 });
  await page.goto(`/events/${event.id}`);
  await page.getByRole('button', { name: '+', exact: true }).click();
  await fillCustomer(page);
  await page.getByRole('button', { name: 'Confirm Booking' }).click();

  await expect(page.getByRole('heading', { name: /Booking Confirmed!/ })).toBeVisible();
  await expect(page.getByText('$3,000')).toBeVisible();
  await page.goto('/bookings');
  await expect(page.getByTestId('booking-card').filter({ hasText: event.title })).toContainText('2 tickets');
  expect(await api.seatsLeft(event.id)).toBe(8);
});

test('BOOK-S04 cancelling a booking removes it and restores the seats', async ({ signedInPage: page, api }) => {
  const event = await api.createEvent({ totalSeats: 10 });
  const booking = (await api.book(event.id, 2)).body.data;
  await page.goto('/bookings');
  const card = page.getByTestId('booking-card').filter({ hasText: booking.bookingRef });
  await card.getByTestId('cancel-booking-btn').click();
  await page.getByRole('button', { name: 'Yes, cancel it' }).click();

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(card).toHaveCount(0);
  expect((await api.call('GET', `/bookings/${booking.id}`)).status).toBe(404);
  expect(await api.seatsLeft(event.id)).toBe(10);
});

test('BOOK-S06 double-clicking on a slow connection books once', async ({ signedInPage: page, api }) => {
  const event = await api.createEvent({ totalSeats: 10 });
  await page.route('**/api/bookings', async route => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto(`/events/${event.id}`);
  await fillCustomer(page);
  await page.getByRole('button', { name: 'Confirm Booking' }).dblclick();

  await expect(page.getByRole('heading', { name: /Booking Confirmed!/ })).toBeVisible();
  expect(await api.bookingsFor(event.id)).toHaveLength(1);
  expect(await api.seatsLeft(event.id)).toBe(9);
});

test('EVT-S02 events can be searched and filtered', async ({ signedInPage: page, api }) => {
  const tag = `Playwright ${unique()}`;
  await api.createEvent({ title: `${tag} A`, category: 'Workshop', city: 'Pune' });
  await api.createEvent({ title: `${tag} B`, category: 'Concert', city: 'Mumbai' });
  await page.goto('/events');
  const cards = page.getByTestId('event-card');
  const [category, city] = [page.getByRole('combobox').nth(0), page.getByRole('combobox').nth(1)];

  await page.getByPlaceholder('Search events, venues…').fill(tag);
  await expect(cards).toHaveCount(2);

  await category.selectOption('Workshop');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText(`${tag} A`);

  await city.selectOption('Mumbai');
  await expect(page.getByRole('heading', { name: 'No events found' })).toBeVisible();

  await category.selectOption('Concert');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText(`${tag} B`);
});

test('EVT-S03 a missing event shows a message and a way back', async ({ signedInPage: page }) => {
  await page.goto('/events/99999999');

  await expect(page.getByRole('heading', { name: 'Event not found' })).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: 'Browse Events' }).click();
  await expect(page).toHaveURL(/\/events$/);
});

// Covers reaching and using the controls. Visible focus and screen-reader output need a manual check.
test('A11Y-S01 a user can register with only the keyboard', async ({ page }) => {
  const user = newUser();
  await page.goto('/register');
  const form = registerForm(page);
  await tabTo(page, form.email);
  await page.keyboard.type(user.email);
  await tabTo(page, form.password);
  await page.keyboard.type(user.password);
  await tabTo(page, form.confirm);
  await page.keyboard.type(user.password);
  await tabTo(page, form.submit);
  await page.keyboard.press('Enter');

  await expect(page.getByTestId('user-email-display')).toHaveText(user.email);
});

test('A11Y-S01 a user can sign in and book with only the keyboard', async ({ page, account, api }) => {
  const event = await api.createEvent();
  await page.goto('/login');
  await tabTo(page, page.getByLabel('Email'));
  await page.keyboard.type(account.email);
  await tabTo(page, page.getByLabel('Password'));
  await page.keyboard.type(account.password);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('user-email-display')).toHaveText(account.email);

  await page.goto(`/events/${event.id}`);
  await tabTo(page, page.getByLabel('Full Name'));
  await page.keyboard.type('Test User');
  await tabTo(page, page.getByLabel('Email'));
  await page.keyboard.type('test.user@example.com');
  await tabTo(page, page.getByLabel('Phone Number'));
  await page.keyboard.type('9876543210');
  await tabTo(page, page.getByRole('button', { name: 'Confirm Booking' }));
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { name: /Booking Confirmed!/ })).toBeVisible();
});

for (const [name, viewport] of /** @type {const} */ ([
  ['on a phone', { width: 375, height: 667 }],
  // 200% zoom on a 1280x720 screen leaves this many CSS pixels.
  ['at 200% zoom', { width: 640, height: 360 }],
])) {
  test(`A11Y-S02 a user can book ${name}`, async ({ signedInPage: page, api }) => {
    await page.setViewportSize(viewport);
    const event = await api.createEvent();
    await page.goto(`/events/${event.id}`);
    await fillCustomer(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, 'page should not scroll sideways').toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Confirm Booking' }).click();

    await expect(page.getByRole('heading', { name: /Booking Confirmed!/ })).toBeVisible();
  });
}
