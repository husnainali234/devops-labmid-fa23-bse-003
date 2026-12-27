// The three midterm test cases, using Node's built-in test runner.
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const createApp = require('../app/app');

const VALID = {
  name: 'Test Student',
  reg_no: 'FA00-XXX-000/ATK',
  title: 'Midterm Lab',
  url: 'https://github.com/example/repo',
};

let dir, server, base;

// Before each test: a new temporary folder and server, so real data is never touched.
beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-'));
  await new Promise((resolve) => {
    server = createApp(dir).listen(0, resolve); // 0 = any free port
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

afterEach(() => {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

const submit = (data) => fetch(`${base}/submit`, { method: 'POST', body: new URLSearchParams(data) });
const homePage = async () => (await fetch(base)).text();

test('valid submission is saved and listed', async () => {
  const response = await submit(VALID);
  assert.strictEqual(response.status, 200);
  const page = await homePage();
  assert.ok(page.includes('Midterm Lab'));
  assert.ok(page.includes('https://github.com/example/repo'));
});

test('missing registration number is rejected', async () => {
  const response = await submit({ ...VALID, reg_no: '' });
  assert.strictEqual(response.status, 400);
  assert.ok((await response.text()).includes('Registration number is required'));
  assert.ok(!(await homePage()).includes('Midterm Lab'));
});

test('invalid url is rejected and not saved', async () => {
  const response = await submit({ ...VALID, url: 'not-a-valid-url' });
  assert.strictEqual(response.status, 400);
  assert.ok((await response.text()).includes('Submission URL is invalid'));
  assert.ok(!(await homePage()).includes('not-a-valid-url'));
});
