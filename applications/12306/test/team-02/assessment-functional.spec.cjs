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


test('F01 essential gender success persists', async ({page, world}) => {
 await login(page, 'profile_essential_user'); await go(page, '/personal/info');
 const r=page.getByRole('region',{name:'Essential information',exact:true});
 await r.getByRole('button',{name:'Edit',exact:true}).click();
 await r.getByRole('radio',{name:'Female',exact:true}).check();
 await r.getByLabel('Password',{exact:true}).fill(PASS+'X');
 await r.getByRole('button',{name:'Save',exact:true}).click();
 await expect(r).toContainText('Female'); await page.reload(); await expect(r).toContainText('Female');
});
test('F02 mobile success updates mask and persists', async ({page, world}) => {
 await login(page,'profile_mobile_update_user'); await go(page,'/personal/mobile');
 await page.getByLabel('new mobile number:',{exact:true}).fill('13800000031');
 await page.getByLabel('Confirm your password:',{exact:true}).fill(PASS);
 await page.getByRole('button',{name:'Determine',exact:true}).click();
 await expect(page.getByText('Mobile number updated successfully.',{exact:true})).toBeVisible();
 await expect(page.locator('.old-mobile')).toContainText('138****0031');
 await page.reload(); await expect(page.locator('.old-mobile')).toContainText('138****0031');
});
test('F03 duplicate after case-only name change is rejected', async ({page,world}) => {
 await login(page); await passengers(page); await addOK(page,'Same Passenger','T02F003');
 await add(page,'same passenger','T02F003');
 await expect(page.getByText('Passport number already exists.',{exact:true})).toBeVisible();
});
test('F04 invalid passenger mobile rejected without insert',async ({page,world})=>{
 await login(page); await passengers(page);
 const d=await add(page,'Invalid Mobile','T02F004',{'Mobile number':'123'});
 await expect(d).toContainText('Invalid mobile number format.');
 await expect(page.locator('tr[data-passport="T02F004"]')).toHaveCount(0);
});
test('F05 partial batch deletion preserves unselected identity',async ({page,world})=>{
 await login(page); await passengers(page);
 for(const [n,p] of [['A','T02F051'],['B','T02F052'],['C','T02F053']]) await addOK(page,n,p);
 for(const p of ['T02F051','T02F053']) await page.getByRole('checkbox',{name:'Select '+p,exact:true}).check();
 await page.getByRole('button',{name:'Batch deletion',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true}).click();
 await expect(page.locator('tr[data-passport="T02F051"]')).toHaveCount(0);
 await expect(page.locator('tr[data-passport="T02F053"]')).toHaveCount(0);
 await page.reload(); await expect(page.locator('tr[data-passport="T02F052"]')).toBeVisible();
 await expect(page.getByRole('table',{name:'My passengers'})).toContainText('passenger_manager_user');
});
test('F06 batch cancel preserves all passengers',async ({page,world})=>{
 await login(page); await passengers(page); await addOK(page,'Cancel Passenger','T02F006');
 await page.getByRole('checkbox',{name:'Select T02F006',exact:true}).check();
 await page.getByRole('button',{name:'Batch deletion',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
 await page.reload(); await expect(page.locator('tr[data-passport="T02F006"]')).toBeVisible();
});
async function filterDates(page,type,date,keyword='') {
 await page.getByLabel('Order date type',{exact:true}).selectOption(type);
 await page.getByLabel('Start date',{exact:true}).fill(date);
 await page.getByLabel('End date',{exact:true}).fill(date);
 await page.getByPlaceholder('Order number/train number/name',{exact:true}).fill(keyword);
 await page.locator('#orders-filter-form').getByRole('button',{name:'Search',exact:true}).click();
}
test('F07 upcoming booking date differs from departure and includes endpoints',async ({page,world})=>{
 await login(page,'orders_upcoming_user'); await booking(page); await submit(page); await pay(page);
 await go(page,'/personal/orders?tab=upcoming');
 await filterDates(page,'booking','2026-07-21');
 await expect(page.locator('#orders-results tr[data-order-id]')).toHaveCount(1);
 await filterDates(page,'departure','2026-07-21');
 await expect(page.getByRole('img',{name:'No orders',exact:true})).toBeVisible();
 await filterDates(page,'departure','2026-07-22','G100');
 await expect(page.locator('#orders-results tr[data-order-id]')).toHaveCount(1);
});
test('F08 history booking date differs from departure date',async ({page,world})=>{
 await login(page,'orders_history_user'); await go(page,'/personal/orders?tab=history');
 await filterDates(page,'booking','2026-07-18');
 await expect(page.locator('#orders-results')).toContainText('G1001');
 await filterDates(page,'departure','2026-07-18');
 await expect(page.getByRole('img',{name:'No orders',exact:true})).toBeVisible();
 await filterDates(page,'departure','2026-07-19');
 await expect(page.locator('#orders-results')).toContainText('G1001');
});
