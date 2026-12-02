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
  await evaluate("document.querySelectorAll('[data-queue]')[0].click(); document.querySelectorAll('[data-queue]')[1].click(); document.querySelector('[data-open]').click()");
  await evaluate("document.querySelector('summary').click()");
  assert.equal(await evaluate("document.querySelector('details[open] a').href"), 'https://www.swebench.com/verified');
  assert(await evaluate("!!document.querySelector('details[open] table')"));
  assert(await evaluate("document.body.innerText.includes('编辑推断') && document.body.innerText.includes('仍不确定')"));
  await evaluate("document.querySelector('#openQueue').click()");
  assert.equal(await evaluate("document.querySelectorAll('.queue-row').length"), 2);
  assert(await evaluate("typeof Android.play === 'function'"));
  if (process.env.TEST_CHINESE_TTS === '1') {
    const player = "document.querySelector('#player')";
    const hasState = label => evaluate(player + '.innerText.includes(' + JSON.stringify(label) + ')');
    const control = action => evaluate("document.querySelector('[data-control=" + action + "]').click()");
    await evaluate("document.querySelector('[data-listen=queue]').click()");
    await waitFor(async () => {
      const notice = await evaluate("document.querySelector('#notice').textContent");
      assert.equal(notice, '', notice);
      return hasState('正在朗读');
    }, 'Chinese narration to start');
    await control('toggle');
    await waitFor(() => hasState('已暂停'), 'pause');
    await control('toggle');
    await waitFor(() => hasState('正在朗读'), 'resume');
    await control('next');
    await waitFor(() => hasState('2/2'), 'the next brief');
    await control('stop');
    await waitFor(() => evaluate(player + '.hidden'), 'stop');
    // Short fixtures exercise utterance completion and automatic queue advance.
    const queue = [
      {title: '第一篇', paragraphs: ['第一篇。']},
      {title: '第二篇', paragraphs: ['第二篇，朗读测试。'.repeat(6)]},
    ];
    await evaluate('Android.play(' + JSON.stringify(JSON.stringify(queue)) + ')');
    await waitFor(() => hasState('第二篇'), 'automatic queue advance');
    await waitFor(() => evaluate(player + '.hidden'), 'automatic stop at the end');
    console.log('Verified Chinese TTS, pause/resume, manual skip and automatic queue progression.');
  }
  await evaluate('location.reload()');
  await waitFor(() => evaluate("document.querySelectorAll('.queue-row').length === 2"), 'the saved listening queue');
  console.log('Verified APK startup, topic selection, sources, native bridge and saved queue on Android 15.');
} finally {
  ws.close();
  adb('forward', '--remove', 'tcp:' + port);
}
