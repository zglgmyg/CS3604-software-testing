import { test, expect } from '@playwright/test';
import { randomInt } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { registration, login, password } from './blackbox-helpers.js';
import { button, link, field, section, home } from './helpers.js';

async function evidence(page, info, name, data) {
  const screenshot = info.outputPath(name + '.png');
  await page.screenshot({ path: screenshot, fullPage: true });
  await info.attach(name, { path: screenshot, contentType: 'image/png' });
  if (data) {
    const file = info.outputPath(name + '.json');
    await writeFile(file, JSON.stringify(data, null, 2));
    await info.attach(name + '.json', { path: file, contentType: 'application/json' });
  }
}

async function newAccount(page, info) {
  const account = await registration(page, info);
  await button(page, 'Register').click();
  await expect(page.getByText('Registration successful.', { exact: true })).toBeVisible();
  return account;
}

async function attemptLogin(page, username, value) {
  await home(page);
  if (await link(page, 'Sign Out').isVisible()) await link(page, 'Sign Out').click();
  await link(page, 'Login').click();
  await page.getByPlaceholder('Email/Username/Mobile number', { exact: true }).fill(username);
  await page.getByPlaceholder('Password', { exact: true }).fill(value);
  const response = page.waitForResponse(r => new URL(r.url()).pathname === '/api' &&
    r.request().method() === 'POST' && r.request().postDataJSON()?.action === 'login');
  await button(page, 'LOGIN').click();
  const data = await (await response).json();
  if (data.error) await expect(page.getByRole('alert')).toContainText(data.error);
  else await expect(link(page, 'Sign Out')).toBeVisible();
  return { authenticated: !data.error, error: data.error };
}


export { evidence, newAccount, attemptLogin };
