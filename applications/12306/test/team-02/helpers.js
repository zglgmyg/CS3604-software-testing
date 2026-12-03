import { test, expect } from '@playwright/test';
import { randomInt } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const button = (s, name) => s.getByRole('button', { name, exact: true });
const link = (s, name) => s.getByRole('link', { name, exact: true });
const region = (s, name) => s.getByRole('region', { name, exact: true });
const field = (s, name) => s.getByLabel(name, { exact: true });
const confirmation = p => p.getByRole('dialog', { name: 'Please confirm the following information.', exact: true });

// Observe responses caused by UI actions; never seed or change state via API/DB.
async function action(page, name, click) {
  const response = page.waitForResponse(r =>
    new URL(r.url()).pathname === '/api' && r.request().method() === 'POST' &&
    r.request().postDataJSON()?.action === name);
  await click();
  const r = await response;
  const data = await r.json();
  expect(r.ok(), `${name}: ${data.error || r.status()}`).toBeTruthy();
  return data;
}

async function shot(page, info, name) {
  await info.attach(name, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
}

async function home(page) {
  await link(page.getByRole('navigation').filter({ has: link(page, 'Home') }), 'Home').click();
}

async function section(page, parent, child) {
  await home(page);
  await link(page, 'My 12306').click();
  const menu = page.getByRole('navigation', { name: 'Personal center menu', exact: true });
  await link(menu, parent).click();
  await link(menu, child).click();
}

async function orders(page, tab) {
  await section(page, 'Order center', 'Ticket orders');
  const data = await action(page, 'orders', () => page.getByRole('tab', { name: tab, exact: true }).click());
  await expect(page.getByRole('tab', { name: tab, exact: true })).toHaveAttribute('aria-selected', 'true');
  return data.orders;
}

async function setup(page, info, user, date) {
  const bootstrap = await action(page, 'bootstrap', () => page.goto('/'));
  test.skip(!bootstrap.now.startsWith('2026-07-21') ||
    Date.parse(bootstrap.now) >= Date.parse(`${date}T08:00:00+08:00`),
  '前置条件未满足：业务日须为2026-07-21且G1001尚未发车；不得把跳过算作通过。');
  await link(page, 'Login').click();
  await page.getByPlaceholder('Email/Username/Mobile number', { exact: true }).fill(user);
  await page.getByPlaceholder('Password', { exact: true }).fill('Password123!');
  await button(page, 'LOGIN').click();
  await expect(link(page, 'Sign Out')).toBeVisible();
  const suffix = String(randomInt(10000000, 100000000));
  const person = { name: `Team02 ${suffix}`, passport: `P${suffix}` };
  let revision = 'unavailable';
  try { revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch {}
  await info.attach('run-context.json', { body: Buffer.from(JSON.stringify({
    test: info.title, revision, baseURL: info.project.use.baseURL,
    executedAt: new Date().toISOString(), businessTime: bootstrap.now, user, date, ...person,
  }, null, 2)), contentType: 'application/json' });
  await addPassenger(page, person);
  return person;
}

async function addPassenger(page, person) {
  await section(page, 'Information management', 'My Passengers');
  await button(page, 'Add new passengers').click();
  const dialog = page.getByRole('dialog', { name: 'Add new passengers', exact: true });
  await field(dialog, 'Nationality').selectOption({ label: 'China' });
  for (const [label, value] of Object.entries({
    Name: person.name, 'Passport number': person.passport,
    'Passport expiration date': '2028-12-31', 'Date of birth': '1999-02-20',
    'Email address': 'team02@example.com', 'Mobile number': '13800000043',
  })) await field(dialog, label).fill(value);
  await dialog.getByRole('radio', { name: 'Male', exact: true }).check();
  await field(dialog, 'Passenger type').selectOption({ label: 'Adult' });
  await button(dialog, 'Determine').click();
  await expect(dialog).not.toBeVisible();
}

async function booking(page, person, date, seat) {
  await home(page);
  for (const [label, query, choice] of [['From', 'shang', 'Shanghai (上海)'], ['To', 'bei', 'Beijing (北京)']]) {
    await page.getByPlaceholder(label, { exact: true }).fill(query);
    await button(page, choice).click();
  }
  await field(page, 'Date').click();
  await button(page, date).click();
  await button(page, 'Search').click();
  const train = page.getByRole('row').filter({ has: page.getByText('G1001', { exact: true }) });
  await button(train, 'Book').click();
  await expect(region(page, 'Train Information')).toBeVisible();
  if (seat === 'Business-class seat') {
    test.skip(!(await region(page, 'Train Information').innerText()).includes('1 left'),
      '前置条件未满足：商务座配额已占用，请先检查本组遗留订单。');
  }
  await page.getByRole('checkbox', { name: person.name, exact: true }).check();
  const row = page.getByRole('table', { name: 'Booking passengers', exact: true })
    .getByRole('row').filter({ hasText: person.passport });
  await field(row, 'Ticket class').selectOption({ label: seat });
  await field(row, 'Ticket type').selectOption({ label: 'Adult' });
  return row;
}

async function openConfirmation(page, person, seat, info, label) {
  await button(page, 'Place order').click();
  await expect(confirmation(page)).toBeVisible();
  await expect(confirmation(page)).toContainText(person.name);
  await expect(confirmation(page)).toContainText(seat);
  await shot(page, info, label);
}

async function submit(page, info) {
  const data = await action(page, 'create_order', () => button(confirmation(page), 'Confirm').click());
  const o = data.order;
  // Whitelist evidence fields: no passwords, cookies or session headers.
  await info.attach('created-order.json', { body: Buffer.from(JSON.stringify({
    order_no: o.order_no, created_at: o.created_at, departure_date: o.departure_date,
    train_number: o.train_number, total: o.total, passengers: o.passengers,
  }, null, 2)), contentType: 'application/json' });
  await expect(region(page, 'Order details')).toBeVisible();
  return o;
}

async function standingDetails(page, person, order, info) {
  for (const label of ['before-reload', 'after-reload']) {
    if (label === 'after-reload') await page.reload();
    const details = region(page, 'Order details');
    for (const value of ['G1001', person.name, person.passport, 'Standing ticket', 'Total: ￥576.00'])
      await expect(details).toContainText(value);
    await expect(region(page, 'Payment information')).toContainText(order.order_no);
    await shot(page, info, label);
  }
}


export { button, link, region, field, confirmation, action, shot, home, section, orders, setup, addPassenger, booking, openConfirmation, submit, standingDetails };
