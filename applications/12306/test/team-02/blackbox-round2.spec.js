import { test, expect } from '@playwright/test';
import { randomInt } from 'node:crypto';
import { login, password } from './blackbox-helpers.js';
import { button, link, field, section, home } from './helpers.js';
import { evidence, newAccount, attemptLogin } from './blackbox-flow-helpers.js';

test('BB-04 successful password recovery replaces credentials', async ({ page }, info) => {
  const account = await newAccount(page, info);
  await home(page);
  await link(page, 'Login').click();
  await link(page, 'Forgot password?').click();
  await field(page, 'Email:').fill(account.username + '@example.com');
  await field(page, 'ID number:').fill(account.passport);
  await button(page, 'submit').click();
  await expect(field(page, 'New password:')).toBeVisible();
  await field(page, 'New password:').fill(password + 'Recovery');
  await field(page, 'Confirm new password:').fill(password + 'Recovery');
  await button(page, 'submit').click();
  await expect(field(page, 'New password:')).not.toBeVisible();
  const replacement = await attemptLogin(page, account.username, password + 'Recovery');
  await evidence(page, info, 'replacement-login', { account, result: replacement });
  const original = await attemptLogin(page, account.username, password);
  await evidence(page, info, 'original-login', { account, result: original });
  expect(replacement.authenticated).toBe(true);
  expect(original.authenticated).toBe(false);
});

test('BB-05 valid mobile update enables login by new number', async ({ page }, info) => {
  const account = await newAccount(page, info);
  await login(page, account.username);
  await section(page, 'Personal', 'Verify mobile number');
  const mobile = '139' + randomInt(10000000, 100000000);
  await field(page, 'new mobile number:').fill(mobile);
  await field(page, 'Confirm your password:').fill(password);
  await button(page, 'Determine').click();
  await expect(page.getByText('Mobile number updated successfully.', { exact: true })).toBeVisible();
  await page.reload();
  await evidence(page, info, 'mobile-saved', { account, mobile });
  const result = await attemptLogin(page, mobile, password);
  await evidence(page, info, 'mobile-login', { account, mobile, result });
  expect(result.authenticated).toBe(true);
});

// REQ-7.2: individually missing required fields, malformed phone, and correction.
for (const variant of ['Name', 'Passport number', 'Passport expiration date',
  'Date of birth', 'invalid mobile', 'Email address', 'Mobile number']) {
  test('BB-06 passenger validation and correction: ' + variant, async ({ page }, info) => {
    const account = await newAccount(page, info);
    await login(page, account.username);
    await section(page, 'Information management', 'My Passengers');
    await button(page, 'Add new passengers').click();
    const dialog = page.getByRole('dialog', { name: 'Add new passengers', exact: true });
    const person = { name: 'Validation ' + randomInt(100000, 1000000),
      passport: 'P' + randomInt(10000000, 100000000) };
    const values = { Name: person.name, 'Passport number': person.passport,
      'Passport expiration date': '2028-12-31', 'Date of birth': '1999-02-20',
      'Email address': 'team02@example.com', 'Mobile number': '13800000043' };
    await field(dialog, 'Nationality').selectOption({ label: 'China' });
    await dialog.getByRole('radio', { name: 'Male', exact: true }).check();
    await field(dialog, 'Passenger type').selectOption({ label: 'Adult' });
    for (const [label, value] of Object.entries(values)) await field(dialog, label).fill(value);
    const label = variant === 'invalid mobile' ? 'Mobile number' : variant;
    await field(dialog, label).fill(variant === 'invalid mobile' ? '123' : '');
    if (variant === 'Email address' || variant === 'Mobile number') {
      // Team interpretation of REQ-7.2: both contact fields are required.
      await evidence(page, info, 'empty-contact-before-submit', { account, person, variant, values: { ...values, [label]: '' } });
      const response = page.waitForResponse(r => new URL(r.url()).pathname === '/api' &&
        r.request().method() === 'POST' && r.request().postDataJSON()?.action === 'passenger_add');
      await button(dialog, 'Determine').click();
      const r = await response;
      const result = await r.json();
      if (r.ok()) await expect(dialog).not.toBeVisible();
      await evidence(page, info, 'empty-contact-after-submit', {
        account, person, variant, httpStatus: r.status(), message: result.message, error: result.error,
      });
      const row = page.getByRole('table', { name: 'My passengers', exact: true })
        .getByRole('row').filter({ hasText: person.passport });
      const addedBeforeReload = await row.count();
      await page.reload();
      await evidence(page, info, 'empty-contact-after-reload', {
        account, person, variant, addedBeforeReload, addedAfterReload: await row.count(),
      });
      expect(r.ok(), 'Missing required contact must be rejected').toBe(false);
      expect(result.error).toBe('Please fill in all required fields.');
      await expect(row).toHaveCount(0);
      return;
    }
    await button(dialog, 'Determine').click();
    await expect(dialog).toBeVisible();
    await expect(page.getByText(variant === 'invalid mobile' ?
      'Invalid mobile number format.' : 'Please fill in all required fields.', { exact: true })).toBeVisible();
    const rows = page.getByRole('table', { name: 'My passengers', exact: true }).getByRole('row');
    await expect(rows.filter({ hasText: person.passport })).toHaveCount(0);
    await evidence(page, info, 'invalid-rejected', { account, person, variant });
    await field(dialog, label).fill(values[label]);
    await button(dialog, 'Determine').click();
    await expect(dialog).not.toBeVisible();
    await expect(rows.filter({ hasText: person.passport })).toHaveCount(1);
    await page.reload();
    await expect(rows.filter({ hasText: person.passport })).toHaveCount(1);
    await evidence(page, info, 'corrected-persisted', { account, person, variant });
  });
}
