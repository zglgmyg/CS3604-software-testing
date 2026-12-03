import { test, expect } from '@playwright/test';
import { randomInt } from 'node:crypto';
import { login } from './blackbox-helpers.js';
import { evidence, newAccount } from './blackbox-flow-helpers.js';
import { button, link, field, confirmation, addPassenger, booking, openConfirmation, submit, orders } from './helpers.js';

function waitAction(page, name) {
  return page.waitForResponse(r => new URL(r.url()).pathname === '/api' &&
    r.request().method() === 'POST' && r.request().postDataJSON()?.action === name);
}

test('WB-01 identical passenger identity must reject duplicate rather than update', async ({ page }, info) => {
  const account = await newAccount(page, info);
  await login(page, account.username);
  const person = { name: 'Exact Duplicate ' + randomInt(100000, 1000000),
    passport: 'P' + randomInt(10000000, 100000000) };
  await addPassenger(page, person);
  await evidence(page, info, 'original-passenger', { account, person });
  await button(page, 'Add new passengers').click();
  const dialog = page.getByRole('dialog', { name: 'Add new passengers', exact: true });
  await field(dialog, 'Nationality').selectOption({ label: 'China' });
  for (const [label, value] of Object.entries({
    Name: person.name, 'Passport number': person.passport,
    'Passport expiration date': '2028-12-31', 'Date of birth': '1999-02-20',
    'Email address': 'changed@example.com', 'Mobile number': '13900000044',
  })) await field(dialog, label).fill(value);
  await dialog.getByRole('radio', { name: 'Male', exact: true }).check();
  await field(dialog, 'Passenger type').selectOption({ label: 'Adult' });
  await evidence(page, info, 'duplicate-input', { account, person });
  const response = waitAction(page, 'passenger_add');
  await button(dialog, 'Determine').click();
  const r = await response;
  const result = await r.json();
  if (r.ok()) await expect(dialog).not.toBeVisible();
  await evidence(page, info, 'duplicate-response', { account, person,
    status: r.status(), message: result.message, error: result.error });
  await page.reload();
  const row = page.getByRole('row').filter({ hasText: person.passport });
  await expect(row).toHaveCount(1);
  await evidence(page, info, 'persisted-passenger', { account, person, row: await row.innerText() });
  expect(r.ok(), 'REQ-7.2 requires duplicate passport rejection').toBe(false);
  expect(result.error).toBe('Passport number already exists.');
  await expect(row).toContainText('13800000043');
});

test('WB-02 stale booking hits backend inventory rejection then recovers after cancellation', async ({ page, context }, info) => {
  const account = await newAccount(page, info);
  await login(page, account.username);
  const person = { name: 'Inventory ' + randomInt(100000, 1000000),
    passport: 'P' + randomInt(10000000, 100000000) };
  await addPassenger(page, person);
  await booking(page, person, '2026-07-22', 'Business-class seat');
  await openConfirmation(page, person, 'Business-class seat', info, 'first-confirmation');
  const other = await context.newPage();
  await other.goto('/');
  await expect(link(other, 'Sign Out')).toBeVisible();
  await booking(other, person, '2026-07-22', 'Business-class seat');
  await openConfirmation(other, person, 'Business-class seat', info, 'stale-confirmation');
  const first = await submit(page, info);
  const response = waitAction(other, 'create_order');
  await button(confirmation(other), 'Confirm').click();
  const rejected = await response;
  const result = await rejected.json();
  await expect(confirmation(other)).toContainText('Sorry, there are no tickets available for the selected ticket class.');
  await evidence(other, info, 'backend-rejection', { account, person,
    status: rejected.status(), error: result.error, firstOrder: first.order_no });
  expect(rejected.ok()).toBe(false);
  expect(result.error).toBe('Sorry, there are no tickets available for the selected ticket class.');
  const before = await orders(page, 'Uncompleted orders');
  expect(before.map(o => o.order_no)).toEqual([first.order_no]);
  await button(page.getByRole('row').filter({ hasText: first.order_no }), 'Pay').click();
  await button(page, 'Cancel').click();
  await expect(page.getByText('Order cancelled successfully.', { exact: true })).toBeVisible();
  const recovered = await submit(other, info);
  expect(recovered.order_no).not.toBe(first.order_no);
  const after = await orders(other, 'Uncompleted orders');
  expect(after.find(o => o.order_no === first.order_no).status).toBe('cancelled');
  expect(after.find(o => o.order_no === recovered.order_no).status).toBe('unpaid');
  expect(after).toHaveLength(2);
  await evidence(other, info, 'inventory-recovered', { account, person,
    firstOrder: first.order_no, secondOrder: recovered.order_no });
  await other.close();
});
