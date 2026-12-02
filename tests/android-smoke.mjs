// Run against a fresh emulator containing the debug APK. Uses Node 22+ and adb.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

function adb(...args) {
  return execFileSync('adb', ['-e', ...args], { encoding: 'utf8', timeout: 30000 }).trim();
}
async function waitFor(check, description) {
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    const value = await check();
    if (value) return value;
    await sleep(500);
  }
  throw new Error('Timed out waiting for ' + description);
}
adb('shell', 'am', 'start', '-n', 'tech.openreference.app/.MainActivity');
const socket = await waitFor(() => {
  const row = adb('shell', 'cat', '/proc/net/unix').split('\n')
    .find(line => line.includes('@webview_devtools_remote_'));
  return row?.split('@').pop();
}, 'the app WebView');
const port = adb('forward', 'tcp:0', 'localabstract:' + socket);
const target = await waitFor(async () => {
  const reply = await fetch('http://127.0.0.1:' + port + '/json/list');
  return (await reply.json()).find(t => t.url === 'https://appassets.androidplatform.net/index.html');
}, 'the local reader page');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});
let serial = 0;
async function evaluate(expression) {
  const id = ++serial;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => finish(new Error('No WebView response: ' + expression)), 30000);
    const onMessage = event => {
      const answer = JSON.parse(event.data);
      if (answer.id !== id) return;
      const error = answer.error || answer.result.exceptionDetails;
      finish(error && new Error(JSON.stringify(error)), answer.result?.result.value);
    };
    function finish(error, result) {
      clearTimeout(timeout);
      ws.removeEventListener('message', onMessage);
      if (error) reject(error);
      else resolve(result);
    }
    ws.addEventListener('message', onMessage);
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
  });
}

try {
  await waitFor(() => evaluate("typeof window.appBack === 'function'"), 'the reader');
  await evaluate("document.querySelector('#interest').value='开源 AI'; document.querySelector('#search button').click()");
  assert.equal(await evaluate("document.querySelectorAll('.result').length"), 3);
  await evaluate("document.querySelector('[data-queue]').click(); document.querySelector('[data-open]').click()");
  await evaluate("document.querySelector('summary').click()");
  assert.equal(await evaluate("document.querySelector('details[open] a').href"), 'https://www.swebench.com/verified');
  assert(await evaluate("!!document.querySelector('details[open] table')"));
  assert(await evaluate("document.body.innerText.includes('编辑推断') && document.body.innerText.includes('仍不确定')"));
  await evaluate("document.querySelector('#openQueue').click()");
  assert.equal(await evaluate("document.querySelectorAll('.queue-row').length"), 1);
  assert(await evaluate("typeof Android.play === 'function'"));
  await evaluate('location.reload()');
  await waitFor(() => evaluate("document.querySelectorAll('.queue-row').length === 1"), 'the saved listening queue');
  console.log('Verified APK startup, topic selection, sources, native bridge and saved queue on Android 15.');
} finally {
  ws.close();
  adb('forward', '--remove', 'tcp:' + port);
}
