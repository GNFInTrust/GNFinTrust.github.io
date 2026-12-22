// Run with node --test tests/gntools-muse.cjs. No credentials or live requests.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const parser = require('../GNTools-client/parser.js');
const clodex = require('../GNTools-client/clodex.js');
const models = ['muse-wonder-1.0:free', 'muse-wonder-full-1.0:free', 'muse-ember-1.1:free'];
const transcript = 'Client: Саламатсызбы, атым Айдана. Семинар качан болот?';
const result = { name: 'Айдана', company: '', activity: '', interest: 'семинар', language: 'на кыргызском', status: 'ждет', unanswered: '' };
const success = content => Response.json({ choices: [{ message: { content } }] });
const parse = () => parser.parseMessage(transcript, () => {});
const original = { cwd: process.cwd(), fetch: global.fetch, key: process.env.CLODEX_API_KEY };
let folder, calls, replies;

test.before(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-muse-'));
  process.chdir(folder);
});
test.beforeEach(() => {
  fs.writeFileSync('config.txt', 'OPENAI_API_KEY=other-key\nCLAUDE_API_KEY=other-key\nCLODEX_API_KEY=local-key\n');
  process.env.CLODEX_API_KEY = 'test-key';
  parser.setModel(models[0]);
  calls = [];
  replies = [];
  global.fetch = async (url, options) => {
    calls.push({ url, headers: options.headers, redirect: options.redirect, body: JSON.parse(options.body) });
    if (!replies.length) throw new Error('Unexpected fetch');
    return replies.shift();
  };
});
test.after(() => {
  global.fetch = original.fetch;
  if (original.key === undefined) delete process.env.CLODEX_API_KEY;
  else process.env.CLODEX_API_KEY = original.key;
  process.chdir(original.cwd);
  fs.rmSync(folder, { recursive: true });
});

test('all three exact IDs use the Clodex key, schema and fixed destination', async () => {
  assert.deepEqual(Object.keys(clodex.MODELS), models);
  assert.equal(clodex.DEFAULT_MODEL, models[0]);
  for (const model of models) {
    parser.setModel(model);
    replies.push(success(JSON.stringify(result)));
    assert.deepEqual(await parse(), result);
    const { url, headers, redirect, body } = calls.at(-1);
    assert.equal(url, 'https://clodex.xyz/v1/chat/completions');
    assert.equal(headers.Authorization, 'Bearer test-key');
    assert.equal(redirect, 'error');
    assert.equal(body.model, model);
    assert.deepEqual(body.response_format.json_schema.schema.required, Object.keys(result));
    assert.equal(body.messages[1].content, transcript);
  }
  assert.equal(calls.length, 3);
});

test('local config works, but other providers’ keys are never reused for Muse', async () => {
  delete process.env.CLODEX_API_KEY;
  fs.writeFileSync('config.txt', 'CLODEX_API_KEY=local-key\r\n');
  assert.equal(parser.clodexConfigured(), true);
  replies.push(success(JSON.stringify(result)));
  assert.deepEqual(await parse(), result);
  assert.equal(calls[0].headers.Authorization, 'Bearer local-key');
  fs.writeFileSync('config.txt', 'OPENAI_API_KEY=other\nCLAUDE_API_KEY=other\n');
  assert.equal(parser.clodexConfigured(), false);
  await assert.rejects(parse, /CLODEX_API_KEY/);
  assert.equal(calls.length, 1);
});

test('unsupported strict output retries once with JSON instructions and local validation', async () => {
  replies.push(Response.json({ error: { message: 'response_format not supported' } }, { status: 400 }),
    success('```json\n' + JSON.stringify(result) + '\n```'));
  assert.deepEqual(await parse(), result);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].body.model, models[0]);
  assert.equal(calls[1].body.response_format, undefined);
  assert.match(calls[1].body.messages[0].content, /Return only a JSON object/);
});

test('unavailable model and invalid fields fall through to other free routes only', async () => {
  parser.setModel(models[2]);
  replies.push(new Response('', { status: 503 }), success(JSON.stringify({ ...result, status: 'paid' })),
    success(JSON.stringify(result)));
  assert.deepEqual(await parse(), result);
  assert.deepEqual(calls.map(c => c.body.model), [models[2], models[0], models[1]]);
});

test('no successful parse or billable result on malformed, missing or extra fields', async () => {
  replies.push(success('invalid'), success('{}'), success(JSON.stringify({ ...result, extra: 1 })));
  await assert.rejects(parse, /не сохранён/);
  assert.deepEqual(calls.map(c => c.body.model), models);
});

test('access, billing, and rate errors stop immediately without logging provider content', async () => {
  for (const status of [401, 402, 403, 429]) {
    replies.push(Response.json({ error: { message: 'private message' } }, { status }));
    await assert.rejects(parse, e => e.message.includes('Clodex') && !e.message.includes('private'));
  }
  assert.equal(calls.length, 4);
});

test('reject unlisted routes and preserve legacy model routing', async () => {
  await assert.rejects(clodex.extract(transcript, 'test-key', 'muse-wonder-1.0'), /Неизвестная/);
  assert.equal(calls.length, 0);
  parser.setModel('gpt-5.5');
  replies.push(success(JSON.stringify(result)));
  assert.deepEqual(await parse(), result);
  assert.equal(calls[0].body.model, 'gpt-5.5');
  assert.equal(calls[0].headers.Authorization, 'Bearer other-key');
  parser.setModel('claude-opus-4-6');
  replies.push(Response.json({content:[{type:'tool_use', input:result}]}));
  assert.deepEqual(await parse(), result);
  assert.equal(calls[1].body.model, 'claude-opus-4-6');
});
