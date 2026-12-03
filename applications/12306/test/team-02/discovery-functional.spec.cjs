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


test('D01 late search response must preserve Home banners after Back',async({page,world})=>{
 await go(page,'/home'); await expect(page).toHaveURL(/#\/home$/);
 let release,notify;
 const gate=new Promise(r=>release=r), intercepted=new Promise(r=>notify=r);
 await page.route('**/api',async route=>{
  if(route.request().postDataJSON()?.action==='search'){notify();await gate;}
  await route.continue();
 });
 try{
  await page.getByPlaceholder('From',{exact:true}).fill('Shanghai');
  await page.getByPlaceholder('To',{exact:true}).fill('Beijing');
  await page.getByRole('button',{name:'Search',exact:true}).click(); await intercepted;
  await page.goBack();
  await expect(page.getByRole('region',{name:'Home banners',exact:true})).toBeVisible();
  const completed=page.waitForResponse(r=>r.url().endsWith('/api')&&r.request().postDataJSON()?.action==='search');
  release(); const response=await completed; await response.finished();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByRole('region',{name:'Home banners',exact:true})).toBeVisible();
  await expect(page.locator('#results-search-form')).toHaveCount(0);
 }finally{release();}
});
test('D02 selected train-type checkbox can be unchecked with second click',async({page,world})=>{
 await go(page,'/results?from=Shanghai&to=Beijing&date=2026-07-21');
 const group=page.getByRole('group',{name:'Train type',exact:true});
 const box=group.getByRole('checkbox',{name:'G/C/D',exact:true});
 await box.check(); await expect(box).toBeChecked(); await box.click();
 await expect(box).not.toBeChecked();
});
test('D03 multi passenger edit retains independent class and Child choice',async({page,world})=>{
 await login(page); await passengers(page); await addOK(page,'Second Traveller','T02D003');
 await booking(page); await page.getByRole('checkbox',{name:'Second Traveller',exact:true}).check();
 const rows=page.locator('#booking-rows tr'); await expect(rows).toHaveCount(2);
 await rows.nth(0).getByRole('combobox',{name:'Ticket class',exact:true}).selectOption('business');
 await rows.nth(1).getByRole('combobox',{name:'Ticket class',exact:true}).selectOption('standing');
 await rows.nth(1).getByRole('combobox',{name:'Ticket type',exact:true}).selectOption('Child');
 await page.getByRole('button',{name:'Place order',exact:true}).click();
 const dialog=page.getByRole('dialog'); await expect(dialog).toContainText('Child');
 await dialog.getByRole('button',{name:'Edit',exact:true}).click();
 await rows.nth(0).getByRole('button',{name:'Delete',exact:true}).click();
 await expect(rows).toHaveCount(1);
 await expect(rows.nth(0).getByRole('combobox',{name:'Ticket type',exact:true})).toHaveValue('Child');
 await page.getByRole('button',{name:'Place order',exact:true}).click();
 await expect(dialog.locator('tbody tr')).toHaveCount(1);
 await dialog.getByRole('button',{name:'Confirm',exact:true}).click();
 const details=page.getByRole('region',{name:'Order details',exact:true});
 await expect(details).toContainText('T02D003'); await expect(details).toContainText('Child');
 await expect(details).toContainText('576.00'); await page.reload();
 await expect(details).toContainText('Child');
});
test('D04 mixed class total remains 2446 after normal confirm and reload',async({page,world})=>{
 await login(page); await passengers(page); await addOK(page,'Total Traveller','T02D004');
 await booking(page); await page.getByRole('checkbox',{name:'Total Traveller',exact:true}).check();
 const rows=page.locator('#booking-rows tr');
 await rows.nth(0).getByRole('combobox',{name:'Ticket class',exact:true}).selectOption('business');
 await rows.nth(1).getByRole('combobox',{name:'Ticket class',exact:true}).selectOption('standing');
 await page.getByRole('button',{name:'Place order',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true}).click();
 const details=page.getByRole('region',{name:'Order details',exact:true});
 await expect(details).toContainText('2446.00'); await page.reload(); await expect(details).toContainText('2446.00');
});
test('D05 clearing unmatched passenger search restores identities and holder',async({page,world})=>{
 await login(page); await passengers(page); await addOK(page,'Clear Traveller','T02D005');
 await page.getByPlaceholder('Please enter passenger name',{exact:true}).fill('No Such Person');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.locator('tr[data-passport="T02D005"]')).toHaveCount(0);
 await page.locator('#clear-passenger-search').click();
 await expect(page.locator('tr[data-passport="T02D005"]')).toBeVisible();
 await expect(page.getByRole('table',{name:'My passengers',exact:true})).toContainText('passenger_manager_user');
});
test('D06 final sale date is accepted as empty route rather than invalid',async({page,world})=>{
 await page.getByPlaceholder('From',{exact:true}).fill('Shanghai');
 await page.getByPlaceholder('To',{exact:true}).fill('Beijing');
 await page.getByLabel('Date',{exact:true}).fill('2026-08-04');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.locator('#results-search-form')).toBeVisible();
 await expect(page.getByLabel('Date',{exact:true})).toHaveValue('2026-08-04');
 await expect(page.getByRole('img',{name:'No trains',exact:true})).toBeVisible();
});
test('D07 additional info Child can return to Adult',async({page,world})=>{
 await login(page,'profile_additional_user'); await go(page,'/personal/info');
 const region=page.getByRole('region',{name:'Additional information',exact:true});
 for(const type of ['Child','Adult']){
  await region.getByRole('button',{name:'Edit',exact:true}).click();
  await region.getByLabel('Passenger type',{exact:true}).selectOption(type);
  await region.getByRole('button',{name:'Save',exact:true}).click();
  await expect(region).toContainText(type); await page.reload(); await expect(region).toContainText(type);
 }
});
test('D08 contact edit cancellation preserves saved email',async({page,world})=>{
 await login(page,'profile_contact_user'); await go(page,'/personal/info');
 const region=page.getByRole('region',{name:'Contact information',exact:true});
 await region.getByRole('button',{name:'Edit',exact:true}).click();
 await region.getByLabel('Email',{exact:true}).fill('abandoned@example.com');
 await region.getByRole('button',{name:'Cancel',exact:true}).click();
 await page.reload(); await expect(region).toContainText('profile_contact_user@example.com');
 await expect(region).not.toContainText('abandoned@example.com');
});
