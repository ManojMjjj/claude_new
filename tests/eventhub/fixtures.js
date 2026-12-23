// @ts-check
import { test as base, expect } from '@playwright/test';

export const API = 'https://api.eventhub.rahulshettyacademy.com/api';
export const PASSWORD = 'Passw0rd!x';

let counter = 0;
/** Unique text, because runs and workers share the site. */
export function unique() {
  return `${Date.now()}${Math.floor(Math.random() * 1e6)}${counter++}`;
}

export function newUser() {
  return { email: `pw.${unique()}@example.com`, password: PASSWORD };
}

/**
 * Small API client for one account.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string} [token]
 */
export function client(request, token) {
  /** @param {string} method @param {string} path @param {any} [data] */
  const call = async (method, path, data) => {
    const response = await request.fetch(API + path, {
      method,
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return { status: response.status(), body: await response.json() };
  };

  return {
    call,

    /** Creates an event and returns it. @param {Record<string, any>} [overrides] */
    async createEvent(overrides = {}) {
      const { status, body } = await call('POST', '/events', eventInput(overrides));
      expect(status, JSON.stringify(body)).toBe(201);
      return body.data;
    },

    /** @param {number} eventId @param {number} quantity */
    book: (eventId, quantity) => call('POST', '/bookings', {
      eventId,
      customerName: 'Test User',
      customerEmail: 'test.user@example.com',
      customerPhone: '9876543210',
      quantity,
    }),

    /** @param {number} eventId @returns {Promise<number>} */
    seatsLeft: async eventId => (await call('GET', `/events/${eventId}`)).body.data.availableSeats,

    /** @param {number} eventId @returns {Promise<any[]>} */
    bookingsFor: async eventId => (await call('GET', `/bookings?eventId=${eventId}&limit=100`)).body.data,

    /** Deletes everything this account owns. Featured events are read-only. */
    async cleanUp() {
      for (const booking of (await call('GET', '/bookings?limit=100')).body.data)
        await call('DELETE', `/bookings/${booking.id}`);
      for (const event of (await call('GET', '/events?limit=100')).body.data)
        if (!event.isStatic) await call('DELETE', `/events/${event.id}`);
    },
  };
}

/** @param {Record<string, any>} [overrides] */
export function eventInput(overrides = {}) {
  return {
    title: `Playwright ${unique()}`,
    description: 'Created by an automated test.',
    category: 'Workshop',
    venue: 'Test Hall',
    city: 'Pune',
    eventDate: new Date(Date.now() + 90 * 24 * 3600 * 1000).toISOString(),
    price: 1500,
    totalSeats: 10,
    ...overrides,
  };
}

/** @param {import('@playwright/test').APIRequestContext} request */
async function register(request) {
  const user = newUser();
  const { status, body } = await client(request).call('POST', '/auth/register', user);
  expect(status, JSON.stringify(body)).toBe(201);
  return { ...user, token: /** @type {string} */ (body.token) };
}

/** @typedef {Awaited<ReturnType<typeof register>>} Account */

/**
 * - `account` / `otherAccount`: registered once per worker, as accounts can't be deleted.
 * - `api` / `otherApi`: API clients for them; their data is deleted after each test.
 * - `signedInPage`: a page signed in as `account`.
 *
 * @type {import('@playwright/test').TestType<
 *   import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions & {
 *     api: ReturnType<typeof client>, otherApi: ReturnType<typeof client>,
 *     signedInPage: import('@playwright/test').Page },
 *   import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions & {
 *     account: Account, otherAccount: Account }>}
 */
export const test = base.extend({
  account: [async ({ playwright }, use) => {
    const request = await playwright.request.newContext();
    await use(await register(request));
    await request.dispose();
  }, { scope: 'worker' }],

  otherAccount: [async ({ playwright }, use) => {
    const request = await playwright.request.newContext();
    await use(await register(request));
    await request.dispose();
  }, { scope: 'worker' }],

  api: async ({ request, account }, use) => {
    const api = client(request, account.token);
    await use(api);
    await api.cleanUp();
  },

  otherApi: async ({ request, otherAccount }, use) => {
    const api = client(request, otherAccount.token);
    await use(api);
    await api.cleanUp();
  },

  signedInPage: async ({ page, account }, use) => {
    await page.addInitScript(token => localStorage.setItem('eventhub_token', token), account.token);
    await use(page);
  },
});

export { expect };
