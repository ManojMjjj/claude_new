// @ts-check
import { test, expect } from '@playwright/test';

const EMPLOYEES_API = '/web/index.php/api/v2/pim/employees';

/** Employee numbers created by the current test, deleted afterwards. */
/** @type {number[]} */
let created = [];

/** Unique data, because the demo site is shared and tests run in parallel. */
function newEmployee() {
  const employeeId = String(Math.floor(Math.random() * 1e9)).padStart(9, '0');
  return { firstName: 'Playwright', lastName: `Test${employeeId}`, employeeId };
}

/**
 * Creates an employee through the API, for tests that aren't about the add form.
 * @param {import('@playwright/test').Page} page
 */
async function createEmployee(page) {
  const employee = newEmployee();
  const response = await page.request.post(EMPLOYEES_API, {
    data: { ...employee, middleName: '', empPicture: null },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  created.push((await response.json()).data.empNumber);
  return employee;
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} employeeId
 */
async function searchByEmployeeId(page, employeeId) {
  await page.goto('/web/index.php/pim/viewEmployeeList');
  await employeeIdInput(page).fill(employeeId);
  await page.getByRole('button', { name: 'Search' }).click();
}

/**
 * The form labels aren't associated with their inputs, so getByLabel can't be used.
 * @param {import('@playwright/test').Page} page
 */
function employeeIdInput(page) {
  return page.locator('.oxd-input-group').filter({ hasText: 'Employee Id' }).getByRole('textbox');
}

test.beforeEach(() => {
  created = [];
});

test.afterEach(async ({ page }) => {
  if (created.length) {
    const response = await page.request.delete(EMPLOYEES_API, { data: { ids: created } });
    // 404 means the test already deleted it.
    expect([200, 404]).toContain(response.status());
  }
});

test('adds an employee', async ({ page }) => {
  const employee = newEmployee();

  await page.goto('/web/index.php/pim/addEmployee');
  await page.getByPlaceholder('First Name').fill(employee.firstName);
  await page.getByPlaceholder('Last Name').fill(employee.lastName);
  await employeeIdInput(page).fill(employee.employeeId);
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page).toHaveURL(/\/viewPersonalDetails\/empNumber\/\d+/);
  created.push(Number(page.url().match(/empNumber\/(\d+)/)?.[1]));
  await expect(page.getByPlaceholder('Last Name')).toHaveValue(employee.lastName);
});

test('finds an employee by ID', async ({ page }) => {
  const employee = await createEmployee(page);

  await searchByEmployeeId(page, employee.employeeId);

  await expect(page.getByText('(1) Record Found')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: employee.employeeId })).toContainText(employee.lastName);
});

test('deletes an employee', async ({ page }) => {
  const employee = await createEmployee(page);
  await searchByEmployeeId(page, employee.employeeId);
  const row = page.getByRole('row').filter({ hasText: employee.employeeId });

  await row.locator('button:has(.bi-trash)').click();
  await page.getByRole('button', { name: 'Yes, Delete' }).click();

  await expect(page.getByText('Successfully Deleted')).toBeVisible();
  await expect(row).toHaveCount(0);
});
