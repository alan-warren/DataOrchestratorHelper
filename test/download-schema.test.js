'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { PassThrough, Writable } = require('node:stream');
const test = require('node:test');

const {
  downloadSchema,
  introspectionQuery,
  promptAPIKey,
  createTerminalProgress,
} = require('../scripts/download-schema');

test('downloads and prettifies the introspection response', async t => {
  const requests = [];
  const server = http.createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    requests.push({
      method: request.method,
      url: request.url,
      headers: request.headers,
      body: Buffer.concat(chunks).toString('utf8'),
    });

    if (request.url === '/auth') {
      response.end('session-token');
      return;
    }

    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify({
      data: {
        __schema: {
          queryType: { name: 'Query' },
          types: [{ kind: 'OBJECT', name: 'Query' }],
        },
      },
    }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());

  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ethos-schema-'));
  const outputFile = path.join(directory, 'schema.json');
  const progress = [];
  t.after(async () => {
    await fs.rm(directory, { recursive: true, force: true });
  });

  await downloadSchema({
    ethosBaseUrl: `http://127.0.0.1:${server.address().port}/`,
    ethosAPIKey: 'api-key',
    outputFile,
    onProgress: event => progress.push(event),
  });

  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, '/auth');
  assert.equal(requests[0].method, 'POST');
  assert.equal(requests[0].headers.authorization, 'Bearer api-key');
  assert.equal(requests[0].headers.accept, '*/*');
  assert.equal(requests[0].headers['cache-control'], 'no-cache');
  assert.equal(requests[0].headers['accept-encoding'], 'gzip, deflate, br, zstd');
  assert.equal(requests[1].url, '/graphql');
  assert.equal(requests[1].method, 'POST');
  assert.equal(requests[1].headers.authorization, 'Bearer session-token');
  assert.equal(JSON.parse(requests[1].body).query, introspectionQuery);

  const saved = await fs.readFile(outputFile, 'utf8');
  assert.match(saved, /^\{\n  "data":/);
  assert.ok(saved.endsWith('\n'));
  const downloads = progress.filter(event => event.receivedBytes !== undefined);
  assert.equal(downloads[0].receivedBytes, 0);
  assert.equal(downloads.at(-1).receivedBytes, Buffer.byteLength(JSON.stringify(JSON.parse(saved))));
  assert.equal(downloads.at(-1).totalBytes, downloads.at(-1).receivedBytes);
  assert.match(progress[0].message, /POST .*\/auth - authenticating/);
  assert.ok(progress.some(event => /POST .*\/graphql - waiting/.test(event.message)));
  assert.match(progress.at(-1).message, /Saved prettified introspection response/);
});

test('does not write a GraphQL error response', async t => {
  let call = 0;
  const fetchImpl = async () => {
    call += 1;
    if (call === 1) {
      return new Response('session-token', { status: 200 });
    }
    return Response.json({
      errors: [{ message: 'Introspection is disabled' }],
    });
  };
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ethos-schema-'));
  const outputFile = path.join(directory, 'schema.json');
  t.after(async () => {
    await fs.rm(directory, { recursive: true, force: true });
  });

  await assert.rejects(
    downloadSchema({
      ethosBaseUrl: 'https://example.test/',
      ethosAPIKey: 'api-key',
      outputFile,
      fetchImpl,
    }),
    /Introspection is disabled/,
  );
  await assert.rejects(fs.access(outputFile));
});

function fakeTerminal() {
  const input = new PassThrough();
  input.isTTY = true;
  input.isRaw = false;
  input.setRawMode = value => { input.isRaw = value; };
  input.pause();
  let text = '';
  const output = new Writable({
    write(chunk, encoding, callback) {
      text += chunk.toString();
      callback();
    },
  });
  return { input, output, text: () => text };
}

test('masks typed and pasted keys, supports editing, and restores terminal state', async () => {
  const terminal = fakeTerminal();
  const pending = promptAPIKey(terminal);
  assert.equal(terminal.input.isRaw, true);
  terminal.input.write('wrong');
  terminal.input.write('\x15');
  terminal.input.write('secret-keyx');
  terminal.input.write('\x7f');
  terminal.input.write('\r');
  assert.equal(await pending, 'secret-key');
  assert.equal(terminal.input.isRaw, false);
  assert.equal(terminal.input.isPaused(), true);
  assert.equal(terminal.input.listenerCount('keypress'), 0);
  assert.equal(terminal.input.listenerCount('end'), 0);
  assert.equal(terminal.input.listenerCount('error'), 0);
  assert.ok(terminal.text().includes('*'.repeat(11)));
  assert.ok(!terminal.text().includes('secret'));
  assert.ok(!terminal.text().includes('wrong'));
  terminal.input.destroy();
});

test('cancellation and premature EOF restore terminal state', async () => {
  for (const action of ['cancel', 'end']) {
    const terminal = fakeTerminal();
    const pending = promptAPIKey(terminal);
    if (action === 'cancel') terminal.input.write('\x03');
    else terminal.input.end();
    await assert.rejects(pending, action === 'cancel' ? /cancelled/ : /ended before Enter/);
    assert.equal(terminal.input.isRaw, false);
    assert.equal(terminal.input.listenerCount('keypress'), 0);
    terminal.input.destroy();
  }
  await assert.rejects(
    promptAPIKey({ input: { isTTY: false } }),
    /requires an interactive terminal/,
  );
});

test('streams byte progress without a misleading total for compressed or unknown lengths', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ethos-progress-'));
  const outputFile = path.join(directory, 'schema.json');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const body = JSON.stringify({
    data: { __schema: { queryType: { name: 'Query' }, types: [] } },
  });
  for (const headers of [{}, { 'content-encoding': 'gzip', 'content-length': '10' }]) {
    const events = [];
    let call = 0;
    await downloadSchema({
      ethosBaseUrl: 'https://example.test/',
      ethosAPIKey: 'key',
      outputFile,
      onProgress: event => events.push(event),
      fetchImpl: async () => {
        if (++call === 1) return new Response('token');
        return new Response(new ReadableStream({
          start(controller) {
            controller.enqueue(Buffer.from(body.slice(0, 10)));
            controller.enqueue(Buffer.from(body.slice(10)));
            controller.close();
          },
        }), { headers });
      },
    });
    const downloads = events.filter(event => event.receivedBytes !== undefined);
    assert.deepEqual(downloads.map(event => event.receivedBytes), [0, 10, Buffer.byteLength(body)]);
    assert.ok(downloads.every(event => event.totalBytes === undefined));
  }
});

test('a failed response stream preserves the existing schema', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ethos-stream-error-'));
  const outputFile = path.join(directory, 'schema.json');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  await fs.writeFile(outputFile, 'existing schema');
  let call = 0;
  await assert.rejects(downloadSchema({
    ethosBaseUrl: 'https://example.test/',
    ethosAPIKey: 'key',
    outputFile,
    fetchImpl: async () => {
      if (++call === 1) return new Response('token');
      return new Response(new ReadableStream({
        start(controller) {
          controller.error(new Error('Connection interrupted'));
        },
      }));
    },
  }), /Connection interrupted/);
  assert.equal(await fs.readFile(outputFile, 'utf8'), 'existing schema');
});

test('terminal progress renders bars or byte counts and stays plain when redirected', () => {
  for (const isTTY of [true, false]) {
    const terminal = fakeTerminal();
    terminal.output.isTTY = isTTY;
    const progress = createTerminalProgress(terminal.output);
    try {
      progress.update({ status: 'working', message: 'Fetching' });
      progress.update({
        status: 'working', message: 'Downloading', receivedBytes: 512, totalBytes: 1024,
      });
      progress.update({
        status: 'working', message: 'Downloading', receivedBytes: 1024,
      });
      progress.update({ status: 'done', message: 'Downloaded' });
      if (isTTY) {
        assert.match(terminal.text(), /\[#{12}-{12}\] 50%/);
        assert.match(terminal.text(), /MiB received; total size unknown/);
      } else {
        assert.equal(terminal.text(), 'Fetching\nDownloading\nOK Downloaded\n');
        assert.ok(!terminal.text().includes('\x1b'));
      }
    } finally {
      progress.close();
      terminal.input.destroy();
    }
  }
});
