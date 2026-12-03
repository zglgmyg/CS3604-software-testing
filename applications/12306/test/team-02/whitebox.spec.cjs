const { test: base, expect } = require('../../../../tools/whitebox-demo/node_modules/@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const appRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(appRoot, '../..');
const PASS = 'Password123!';

const test = base.extend({
  world: async ({ page }, use, info) => {
    const isolated = info.outputPath('application');
    fs.mkdirSync(isolated, { recursive: true });
    for (const directory of ['backend', 'frontend'])
      fs.cpSync(path.join(appRoot, directory), path.join(isolated, directory), { recursive: true });
    const port = await new Promise(resolve => {
      const listener = net.createServer();
      listener.listen(0, '127.0.0.1', () => {
        const value = listener.address().port;
        listener.close(() => resolve(value));
      });
    });
    const url = `http://127.0.0.1:${port}`;
    const coverage = info.outputPath('backend-lines.json');
    const python = process.env.WHITEBOX_PYTHON || path.join(repoRoot, '.venv', 'Scripts', 'python.exe');
    const server = spawn(python, [path.join(__dirname, 'server-entry.py'), path.join(isolated, 'backend')], {
      env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', TEAM02_COVERAGE: coverage, PYTHONUNBUFFERED: '1' },
      windowsHide: true,
    });
    let serverLog = '';
    let spawnError;
    server.on('error', error => { spawnError = error; });
    server.stdout.on('data', data => { serverLog += data; });
    server.stderr.on('data', data => { serverLog += data; });
    const calls = [];
    page.on('response', async response => {
      if (response.url() === `${url}/api`) {
        try { calls.push({ request: response.request().postDataJSON(), status: response.status(), response: await response.json() }); }
        catch { /* A response interrupted by teardown has no complete body. */ }
      }
    });
    try {
      await expect.poll(async () => {
        if (spawnError) throw spawnError;
        if (server.exitCode !== null) throw new Error(serverLog);
        try { return (await fetch(`${url}/health`)).status; } catch { return 0; }
      }, { timeout: 10000 }).toBe(200);
      await page.goto(url);
      await expect(page.getByRole('region', { name: 'Ticket search', exact: true })).toBeVisible();
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
      await use({ url });
    } finally {
      await page.screenshot({ path: info.outputPath('final-state.png'), fullPage: true }).catch(() => {});
      const jsCoverage = await page.coverage.stopJSCoverage().catch(() => []);
      fs.writeFileSync(info.outputPath('frontend-coverage.json'), JSON.stringify(jsCoverage));
      fs.writeFileSync(info.outputPath('api.json'), JSON.stringify(calls, null, 2));
      fs.writeFileSync(info.outputPath('server.log'), serverLog);
      if (server.exitCode === null && !spawnError) {
        const exited = new Promise(resolve => server.once('exit', resolve));
        server.kill();
        await exited;
      }
      if (fs.existsSync(coverage)) await info.attach('backend-lines', { path: coverage, contentType: 'application/json' });
      await info.attach('api', { path: info.outputPath('api.json'), contentType: 'application/json' });
    }
  },
});

async function go(page, route) {
  await page.evaluate(route => { location.hash = route; }, route);
}
async function login(page, identity = 'passenger_manager_user', password = PASS) {
  await go(page, '/login');
  await page.getByPlaceholder('Email/Username/Mobile number', { exact: true }).fill(identity);
  await page.getByPlaceholder('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'LOGIN', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Sign Out', exact: true })).toBeVisible();
}
async function passengers(page) {
  await go(page, '/personal/passengers');
  await expect(page.getByRole('table', { name: 'My passengers', exact: true })).toBeVisible();
}
async function add(page, name, passport, overrides = {}) {
  await page.getByRole('button', { name: 'Add new passengers', exact: true }).click();
  const d = page.getByRole('dialog', { name: 'Add new passengers', exact: true });
  await d.getByLabel('Nationality', { exact: true }).selectOption('China');
  const values = { Name: name, 'Passport number': passport, 'Passport expiration date': '2028-12-31', 'Date of birth': '1999-02-20', 'Email address': 'team02@example.com', 'Mobile number': '13800000043', ...overrides };
  for (const [label, value] of Object.entries(values)) await d.getByLabel(label, { exact: true }).fill(value);
  await d.getByRole('radio', { name: 'Male', exact: true }).check();
  const response = page.waitForResponse(r => r.url().endsWith('/api') && r.request().postDataJSON()?.action === 'passenger_add');
  await d.getByRole('button', { name: 'Determine', exact: true }).click();
  await response;
  return d;
}
async function addOK(page, name, passport, overrides) {
  const d = await add(page, name, passport, overrides);
  await expect(d).toBeHidden();
  await expect(page.locator(`tr[data-passport="${passport}"]`)).toBeVisible();
}
async function register(page, username, passport, email, password = 'Team02Password!') {
  await go(page, '/register');
  await page.locator('#reg-nationality').selectOption('China');
  for (const [id, value] of Object.entries({ name: 'Team Two', passport, expiry: '2028-12-31', dob: '1999-02-20', username, email, password, confirm: password }))
    await page.locator(`#reg-${id}`).fill(value);
  await page.getByRole('radio', { name: 'Male', exact: true }).check();
  await page.locator('#reg-agree').check();
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByText('Registration successful.', { exact: true })).toBeVisible();
}
async function booking(page, train = 'G1001', date = '2026-07-22') {
  await go(page, `/booking?train=${train}&date=${date}&from=Shanghai&to=Beijing`);
  await expect(page.getByRole('region', { name: 'Train Information', exact: true })).toBeVisible();
  await page.locator('input[data-passenger-id]').first().check();
}
async function submit(page, ticketClass = 'business') {
  await page.getByRole('combobox', { name: 'Ticket class', exact: true }).selectOption(ticketClass);
  await page.getByRole('button', { name: 'Place order', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pay', exact: true })).toBeVisible();
}
async function pay(page) {
  await page.getByRole('button', { name: 'Pay', exact: true }).click();
  await expect(page.getByText('Payment successful.', { exact: true })).toBeVisible();
}

// Each assertion encodes the required behavior, so confirmed application bugs fail.
test('WB01 duplicate passport with identical name must be rejected', async ({ page, world }) => {
  await login(page); await passengers(page);
  await addOK(page, 'Same Passenger', 'T020001');
  await add(page, 'Same Passenger', 'T020001', { 'Email address': 'changed@example.com' });
  await expect(page.getByText('Passport number already exists.', { exact: true })).toBeVisible();
});

test('WB02 identical names with different passports retain both identities', async ({ page, world }) => {
  await login(page); await passengers(page);
  await addOK(page, 'Same Passenger', 'T020001');
  await addOK(page, 'Same Passenger', 'T020002');
  await page.reload();
  await expect(page.locator('tr[data-passport="T020002"]')).toBeVisible();
  await expect(page.locator('tr[data-passport="T020001"]')).toBeVisible();
});

test('WB04 impossible July 32 must not pass date validation', async ({ page, world }) => {
  await page.getByPlaceholder('From', { exact: true }).fill('Shanghai');
  await page.getByPlaceholder('To', { exact: true }).fill('Beijing');
  await page.getByLabel('Date', { exact: true }).fill('2026-07-32');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByText('Please choose a departure date from 2026-07-21 through 2026-08-04.', { exact: true })).toBeVisible();
});

test('WB05 valid passenger name containing apostrophe is searchable in upcoming orders', async ({ page, world }) => {
  await login(page); await passengers(page);
  await addOK(page, "O'Neil", 'T020005');
  await go(page, '/booking?train=G1001&date=2026-07-22&from=Shanghai&to=Beijing');
  await page.getByRole('checkbox', { name: "O'Neil", exact: true }).check();
  await submit(page); await pay(page);
  await go(page, '/personal/orders?tab=upcoming');
  await expect(page.locator('#orders-results')).toContainText("O'Neil");
  await page.getByPlaceholder('Order number/train number/name', { exact: true }).fill("O'Neil");
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.locator('.filter-error')).toHaveText('');
  await expect(page.locator('#orders-results')).toContainText("O'Neil");
});

test('WB06 place order rechecks availability after another tab takes last seat', async ({ page, context, world }) => {
  await login(page, 'booking_confirm_user');
  await booking(page);
  const other = await context.newPage();
  await other.goto(world.url);
  await expect(other.getByRole('link', { name: 'Sign Out', exact: true })).toBeVisible();
  await booking(other); await submit(other);
  await page.getByRole('button', { name: 'Place order', exact: true }).click();
  await expect(page.getByText('Sorry, there are no tickets available for the selected ticket class.', { exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('WB07 refund information survives refunding a different order without reload', async ({ page, world }) => {
  await login(page, 'orders_refund_user');
  await booking(page, 'G1001'); await submit(page); await pay(page);
  await booking(page, 'G2002'); await submit(page); await pay(page);
  await go(page, '/personal/orders?tab=upcoming');
  const rows = page.locator('#orders-results tr[data-order-id]');
  await expect(rows).toHaveCount(2);
  const first = rows.filter({ hasText: 'G1001' });
  await first.getByRole('button', { name: 'Refund', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm refund', exact: true }).click();
  await expect(page.getByText('Refund successful', { exact: true })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
  await rows.filter({ hasText: 'G2002' }).getByRole('button', { name: 'Refund', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Refund information', exact: true })).toContainText('G2002');
  await expect(page.getByRole('region', { name: 'Refund information', exact: true })).toContainText('1870.00');
});

test('WB08 successful refund removes paid state from current upcoming list', async ({ page, world }) => {
  await login(page, 'orders_refund_user');
  await booking(page, 'G2002'); await submit(page); await pay(page);
  await go(page, '/personal/orders?tab=upcoming');
  await page.getByRole('button', { name: 'Refund', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm refund', exact: true }).click();
  await expect(page.getByText('Refund successful', { exact: true })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('#orders-results tr[data-order-id]')).toHaveCount(0);
});

test('WB09 late search response cannot replace home after browser Back', async ({ page, world }) => {
  // A public Home link creates a hash history entry; Back stays in this document.
  await go(page, '/home');
  await expect(page).toHaveURL(/#\/home$/);
  let release;
  let notify;
  const gate = new Promise(resolve => { release = resolve; });
  const intercepted = new Promise(resolve => { notify = resolve; });
  await page.route('**/api', async route => {
    if (route.request().postDataJSON()?.action === 'search') {
      notify();
      await gate;
    }
    await route.continue();
  });
  try {
    await page.getByPlaceholder('From', { exact: true }).fill('Shanghai');
    await page.getByPlaceholder('To', { exact: true }).fill('Beijing');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await intercepted;
    await page.goBack();
    await expect(page.getByRole('region', { name: 'Ticket search', exact: true })).toBeVisible();
    const completed = page.waitForResponse(r => r.url().endsWith('/api') && r.request().postDataJSON()?.action === 'search');
    release();
    await completed;
    // Drain rendering of the now-released response before checking the invariant.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(page.getByRole('region', { name: 'Ticket search', exact: true })).toBeVisible();
  } finally { release(); }
});

test('WB11 seeded holder name is a valid fuzzy upcoming-order keyword', async ({ page, world }) => {
  await login(page, 'orders_upcoming_user');
  await booking(page); await submit(page); await pay(page);
  await go(page, '/personal/orders?tab=upcoming');
  await expect(page.locator('#orders-results')).toContainText('orders_upcoming_user');
  await page.getByPlaceholder('Order number/train number/name', { exact: true }).fill('orders_upcoming_user');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.locator('.filter-error')).toHaveText('');
});

test('C05 combined train filters and reset preserve current results', async ({ page, world }) => {
  await go(page, '/results?from=Shanghai&to=Beijing&date=2026-07-22');
  const region = page.getByRole('region', { name: 'Filter', exact: true });
  await region.getByRole('checkbox', { name: 'G/C/D', exact: true }).check();
  await region.getByLabel('From Station', { exact: true }).selectOption('Shanghai');
  await region.getByLabel('To Station', { exact: true }).selectOption('Beijing');
  await region.getByLabel('Departure time', { exact: true }).selectOption('06:00-12:00');
  await expect(page.locator('tr[data-train]')).toHaveCount(1);
  await expect(page.locator('tr[data-train]')).toHaveAttribute('data-train', 'G2002');
  await region.getByRole('checkbox', { name: 'All', exact: true }).check();
  await region.getByLabel('From Station', { exact: true }).selectOption('');
  await region.getByLabel('To Station', { exact: true }).selectOption('');
  await region.getByLabel('Departure time', { exact: true }).selectOption('00:00-24:00');
  await expect(page.locator('tr[data-train]')).toHaveCount(4);
});

test('C06 valid recovery resets credentials and rejects old password', async ({ page, world }) => {
  await go(page, '/forgot-password');
  await page.getByLabel('Email:', { exact: true }).fill('reset_user@example.com');
  await page.getByLabel('ID number:', { exact: true }).fill('P20260011');
  await page.getByRole('button', { name: 'submit', exact: true }).click();
  await page.getByLabel('New password:', { exact: true }).fill('Team02Reset!');
  await page.getByLabel('Confirm new password:', { exact: true }).fill('Team02Reset!');
  await page.getByRole('button', { name: 'submit', exact: true }).click();
  await expect(page.getByText('Password reset successful.', { exact: true })).toBeVisible();
  await go(page, '/login');
  await page.getByPlaceholder('Email/Username/Mobile number', { exact: true }).fill('reset_user');
  await page.getByPlaceholder('Password', { exact: true }).fill(PASS);
  await page.getByRole('button', { name: 'LOGIN', exact: true }).click();
  await expect(page.getByText('Incorrect password.', { exact: true })).toBeVisible();
  await page.getByPlaceholder('Password', { exact: true }).fill('Team02Reset!');
  await page.getByRole('button', { name: 'LOGIN', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Sign Out', exact: true })).toBeVisible();
});

test('C01 different-name duplicate passport is rejected without adding row', async ({ page, world }) => {
  await login(page); await passengers(page);
  await addOK(page, 'First Passenger', 'T02C001');
  await add(page, 'Second Passenger', 'T02C001');
  await expect(page.getByText('Passport number already exists.', { exact: true })).toBeVisible();
  await expect(page.locator('tr[data-passport="T02C001"]')).toContainText('First Passenger');
});

test('C02 two passengers cannot consume one finite business seat', async ({ page, world }) => {
  await login(page); await passengers(page);
  await addOK(page, 'Second Passenger', 'T02C002');
  await booking(page);
  await page.getByRole('checkbox', { name: 'Second Passenger', exact: true }).check();
  await page.getByRole('button', { name: 'Place order', exact: true }).click();
  await expect(page.getByText('Sorry, there are no tickets available for the selected ticket class.', { exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('C03 date and keyword intersect on inclusive one-day departure range', async ({ page, world }) => {
  await login(page, 'orders_upcoming_user');
  await booking(page); await submit(page); await pay(page);
  await go(page, '/personal/orders?tab=upcoming');
  await page.getByLabel('Order date type', { exact: true }).selectOption('departure');
  await page.getByLabel('Start date', { exact: true }).fill('2026-07-22');
  await page.getByLabel('End date', { exact: true }).fill('2026-07-22');
  await page.getByPlaceholder('Order number/train number/name', { exact: true }).fill('G1001');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.locator('#orders-results tr[data-order-id]')).toHaveCount(1);
  await page.getByLabel('Start date', { exact: true }).fill('2026-07-23');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('img', { name: 'No orders', exact: true })).toBeVisible();
});

test('C04 cancelling restores last business seat and allows rebooking', async ({ page, world }) => {
  await login(page, 'booking_cancel_user');
  await booking(page); await submit(page);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Order cancelled successfully.', { exact: true })).toBeVisible();
  await booking(page); await submit(page);
  await expect(page.getByRole('button', { name: 'Pay', exact: true })).toBeVisible();
});
