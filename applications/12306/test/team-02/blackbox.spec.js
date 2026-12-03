import { test, expect } from '@playwright/test';
import { randomInt } from 'node:crypto';
import { button, link, field, region, shot, home, section, addPassenger } from './helpers.js';
import { registration, login, password } from './blackbox-helpers.js';
const registrationField = (page, label) => page.getByLabel(new RegExp('^\\s*(?:\\*\\s*)?' + label + '\\s*(?:\\*)?\\s*$'));

// REQ-2.1.3: independently missing fields, followed by correction with the same identity.
for (const missing of ['Nationality', 'Name', 'Passport number', 'Passport expiration date',
  'Date of birth', 'Username', 'Password', 'Email address']) {
  test('BB-01 required registration field: ' + missing, async ({ page }, info) => {
    const account = await registration(page, info);
    const control = registrationField(page, missing);
    const original = await control.inputValue();
    if (missing === 'Nationality') await control.selectOption('');
    else await control.fill('');
    await button(page, 'Register').click();
    await expect(page.getByText('Please fill in all required fields.', { exact: true })).toBeVisible();
    await expect(page.getByText('Registration successful.', { exact: true })).not.toBeVisible();
    await shot(page, info, 'rejected-' + missing);
    if (missing === 'Nationality') await control.selectOption(original);
    else await control.fill(original);
    await button(page, 'Register').click();
    await expect(page.getByText('Registration successful.', { exact: true })).toBeVisible();
    await login(page, account.username);
    await page.reload();
    await expect(link(page, 'Sign Out')).toBeVisible();
    await shot(page, info, 'corrected-and-authenticated');
  });
}

test('BB-02 adding same-name passenger preserves both passport identities', async ({ page }, info) => {
  const account = await registration(page, info);
  await button(page, 'Register').click();
  await expect(page.getByText('Registration successful.', { exact: true })).toBeVisible();
  await login(page, account.username);
  const name = 'Same Name ' + randomInt(100000, 1000000);
  const first = { name, passport: 'P' + randomInt(10000000, 100000000) };
  const second = { name, passport: 'P' + randomInt(10000000, 100000000) };
  await info.attach('passengers.json', {
    body: Buffer.from(JSON.stringify([first, second])), contentType: 'application/json',
  });
  await addPassenger(page, first);
  const row = passport => page.getByRole('row').filter({ has: page.getByText(passport, { exact: true }) });
  await expect(row(first.passport)).toContainText(name);
  await shot(page, info, 'first-passenger-before-second-add');
  await addPassenger(page, second);
  await page.reload();
  await shot(page, info, 'both-passengers-after-second-add');
  await expect(row(first.passport)).toContainText(name);
  await expect(row(second.passport)).toContainText(name);
  await expect(row(account.passport)).toBeVisible();
});

test('BB-03 valid essential edit persists gender and login password', async ({ page }, info) => {
  const account = await registration(page, info);
  await button(page, 'Register').click();
  await expect(page.getByText('Registration successful.', { exact: true })).toBeVisible();
  await login(page, account.username);
  await section(page, 'Personal', 'User information');
  const essential = region(page, 'Essential information');
  await button(essential, 'Edit').click();
  await essential.getByRole('radio', { name: 'Female', exact: true }).check();
  await field(essential, 'Password').fill(password + 'X');
  await button(essential, 'Save').click();
  await expect(button(essential, 'Edit')).toBeVisible();
  await expect(essential).toContainText('Female');
  await page.reload();
  await expect(essential).toContainText('Female');
  await shot(page, info, 'essential-saved');
  await home(page);
  await link(page, 'Sign Out').click();
  const attempts = [];
  for (const [label, value] of [['new', password + 'X'], ['old', password]]) {
    await home(page);
    await link(page, 'Login').click();
    await page.getByPlaceholder('Email/Username/Mobile number', { exact: true }).fill(account.username);
    await page.getByPlaceholder('Password', { exact: true }).fill(value);
    const response = page.waitForResponse(r => new URL(r.url()).pathname === '/api' &&
      r.request().method() === 'POST' && r.request().postDataJSON()?.action === 'login');
    await button(page, 'LOGIN').click();
    const result = await (await response).json();
    if (result.error) await expect(page.getByRole('alert')).toContainText(result.error);
    else await expect(link(page, 'Sign Out')).toBeVisible();
    attempts.push({ credential: label, authenticated: !result.error, error: result.error });
    await shot(page, info, label + '-password-login');
    if (!result.error) await link(page, 'Sign Out').click();
  }
  await info.attach('credential-results.json', {
    body: Buffer.from(JSON.stringify(attempts, null, 2)), contentType: 'application/json',
  });
  expect(attempts[0].authenticated, 'Saved new password must authenticate').toBe(true);
  expect(attempts[1].authenticated, 'Replaced old password must stop authenticating').toBe(false);
});
