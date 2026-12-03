import { test, expect } from '@playwright/test';
import { randomInt } from 'node:crypto';
import { button, link, field, region, shot, home, section, addPassenger } from './helpers.js';

const password = 'Password123!';
const agreement = 'I have read and agree to abide by Terms of Service and Privacy Policy of 12306.cn.';
const registrationField = (page, label) => page.getByLabel(new RegExp('^\\s*(?:\\*\\s*)?' + label + '\\s*(?:\\*)?\\s*$'));

async function registration(page, info) {
  const suffix = String(randomInt(10000000, 100000000));
  const account = { username: 'team02bb' + suffix, passport: 'P' + suffix };
  await info.attach('identity.json', {
    body: Buffer.from(JSON.stringify(account)), contentType: 'application/json',
  });
  await page.goto('/');
  await link(page, 'Register').click();
  await registrationField(page, 'Nationality').selectOption({ label: 'China' });
  for (const [label, value] of Object.entries({
    Name: 'Team02 Explorer', 'Passport number': account.passport,
    'Passport expiration date': '2028-12-31', 'Date of birth': '1999-02-20',
    Username: account.username, Password: password, 'Confirm Password': password,
    'Email address': account.username + '@example.com',
  })) await registrationField(page, label).fill(value);
  await page.getByRole('radio', { name: 'Male', exact: true }).check();
  await page.getByRole('checkbox', { name: agreement, exact: true }).check();
  return account;
}

async function login(page, username, value = password) {
  await home(page);
  if (await link(page, 'Sign Out').isVisible()) await link(page, 'Sign Out').click();
  await link(page, 'Login').click();
  await page.getByPlaceholder('Email/Username/Mobile number', { exact: true }).fill(username);
  await page.getByPlaceholder('Password', { exact: true }).fill(value);
  await button(page, 'LOGIN').click();
  await expect(link(page, 'Sign Out')).toBeVisible();
}


export { registration, login, password };
