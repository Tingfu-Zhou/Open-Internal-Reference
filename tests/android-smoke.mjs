// Run against a fresh emulator containing the debug APK. Uses Node 22+ and adb.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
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
adb('shell', 'am', 'start', '-n', 'tech.openreference.app.deep/tech.openreference.app.MainActivity');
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
async function command(method, params) {
  const id = ++serial;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => finish(new Error('No WebView response: ' + method)), 30000);
    const onMessage = event => {
      const answer = JSON.parse(event.data);
      if (answer.id !== id) return;
      const error = answer.error || answer.result?.exceptionDetails;
      finish(error && new Error(JSON.stringify(error)), answer.result);
    };
    function finish(error, result) {
      clearTimeout(timeout);
      ws.removeEventListener('message', onMessage);
      if (error) reject(error);
      else resolve(result);
    }
    ws.addEventListener('message', onMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  return (await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
}
const click = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()');
const wait = (expression, label) => waitFor(() => evaluate(expression), label);
const size = n => wait('document.querySelectorAll(".result").length === ' + n, 'library size ' + n);
const queueOrder = () => evaluate('Array.from(document.querySelectorAll("[data-row] .recent"), b => b.textContent)');
function fixture(title) {
  return { title, topic: '测试主题', today: '2026-12-03', chars: 25, windowDays: 90,
    sources: [{id:1,title:'测试来源',url:'https://example.org/article',date:'2026-11-30',publisher:'测试机构',kind:'网页正文'}],
    sections: [{key:'lead',label:'核心判断',text:'第一段。',refs:[{id:1,quote:'原文摘录'}]},
      {key:'issue',label:'关键问题',text:'第二段。',refs:[{id:1,quote:'原文摘录'}]}] };
}
async function generated(title) {
  await click('#brand');
  const brief = fixture(title);
  brief.research = { question: '研究问题', why: '比较口径', alternatives: [], verdict: 'narrow', limit: '样本小',
    rounds: [{objection: '能否外推？', test: '独立复测', search: '无新增', reason: '缺少对照', gap: '样本小'}],
    usage: { candidates: 5, read: 3, searches: 4, fetches: 1, modelCalls: 8 }, revisions: 0,
    stop: '补查未找到新材料', checks: [{id:'lead.1',claim:'逐句核对',verdict:'inference',refs:['S1.1']}] };
  brief.sections[0].refs[0].excerpt = 'S1.1';
  await evaluate('Research.generate = async () => (' + JSON.stringify(brief) + ')');
  await evaluate('document.querySelector("#researchTopic").value="测试主题"; document.querySelector("#dsKey").value="fixture"; document.querySelector(".generate").click()');
  await wait('document.querySelector(".generated h1")?.textContent === ' + JSON.stringify(title), 'new saved report');
  await click('.generated [data-queue]');
  await wait('document.querySelector(".generated [data-queue]")?.getAttribute("aria-pressed")==="true"', 'saved playlist membership');
}
async function testReader() {
  await wait('!!document.querySelector("#researchTopic")', 'reader initialization');
  if (process.argv.includes('--save-settings')) {
    for (const width of [320, 390, 600]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 780, deviceScaleFactor: 1, mobile: true });
      await wait('innerWidth === ' + width, 'viewport resize');
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
      assert.ok(await evaluate('Array.from(document.querySelectorAll(".tabbar button")).every(b => b.getBoundingClientRect().height >= 48)'));
      if (width === 390) {
        const homeCapture = await command('Page.captureScreenshot', { format: 'png' });
        writeFileSync('home-preview.png', Buffer.from(homeCapture.data, 'base64'));
        await click('.cover-open');
        await wait('!!document.querySelector(".detail .answer")', 'sample reader');
        const readingCapture = await command('Page.captureScreenshot', { format: 'png' });
        writeFileSync('reading-preview.png', Buffer.from(readingCapture.data, 'base64'));
        await click('.tabbar [data-home]');
      }
    }
    await command('Emulation.clearDeviceMetricsOverride');
    await evaluate('document.querySelector("#researchTopic").value="首次配置测试"; document.querySelector(".generate").click()');
    await wait('document.querySelector("#apiSettings").open', 'missing key opens API settings');
    await evaluate(`document.querySelector('#apiSettings').open = true;
      document.querySelector('#customProvider').click();
      const entries = { modelBase: 'https://provider.example/v1', dsKey: 'search-fixture',
        modelId: 'custom-model', modelKey: 'provider-fixture' };
      for (const [id, value] of Object.entries(entries)) {
        const input = document.getElementById(id);
        input.value = value; input.dispatchEvent(new Event('input'));
      }
      document.querySelector('#saveApi').click();`);
    assert.equal(await evaluate('document.querySelector("#notice").textContent'), 'API 设置已保存到本机');
    const encrypted = adb('shell', 'run-as', 'tech.openreference.app.deep', 'cat', 'shared_prefs/research_credentials.xml');
    assert.ok(encrypted.includes('encrypted') && !/search-fixture|provider-fixture/.test(encrypted));
    return;
  }
  if (process.argv.includes('--check-settings')) {
    assert.equal(await evaluate(`document.querySelector('#dsKey').value === 'search-fixture' &&
      document.querySelector('#modelKey').value === 'provider-fixture' &&
      document.querySelector('#modelBase').value === 'https://provider.example/v1' &&
      document.querySelector('#modelId').value === 'custom-model' &&
      document.querySelector('#customProvider').checked`), true);
    await evaluate(`document.querySelector('#modelBase').value = 'https://new.example';
      document.querySelector('#modelBase').dispatchEvent(new Event('input'));`);
    assert.equal(await evaluate('document.querySelector("#modelKey").value'), '');
    await click('#forgetApi');
    assert.equal(await evaluate('Android.readApiSettings()'), '{}');
    assert.equal(await evaluate('document.querySelector("#dsKey").value'), '');
  }
  // Recreate the storage layout of a 0.2.x install, then reopen the app.
  await evaluate("new Promise((ok,fail)=>{const r=indexedDB.deleteDatabase('open-reference-reader');r.onsuccess=()=>ok(true);r.onerror=fail})");
  await evaluate('localStorage.setItem("ref.generated.v1",' + JSON.stringify(JSON.stringify(fixture('旧版研报'))) + ');localStorage.setItem("ref.queue",JSON.stringify(["code-gap","moe-memory"]));window.beforeMigration=true');
  await command('Page.reload', {});
  await wait('window.beforeMigration === undefined && !!document.querySelector("#researchTopic")','fresh document after migration');
  await wait('document.querySelector("[data-open=report-legacy]")?.textContent.includes("旧版研报")','migrated last report');
  await click('[data-library]'); await size(1);
  await click('#openQueue');
  assert.equal((await queueOrder()).length, 1);
  await click('[data-row=code-gap] [data-queue]');
  await wait('document.querySelector("#count").textContent==="0"', 'removed sample');
  await generated('第一篇研报');
  assert.equal(await evaluate('JSON.parse(Android.readApiSettings()).key === "fixture"'), true);
  await generated('第二篇研报');
  await click('.generated .research-notes summary');
  assert.match(await evaluate('document.querySelector(".research-notes").innerText'), /补查未找到新材料/);
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
  await click('.generated .answer summary');
  assert.match(await evaluate('document.querySelector(".answer .claim-checks").innerText'), /逐句核对/);
  assert.equal(await evaluate('document.querySelector("details[open] a").href'),'https://example.org/article');
  await click('[data-library]'); await size(3);
  await click('#openQueue');
  assert.deepEqual(await queueOrder(), ['第一篇研报','第二篇研报']);
  const [top, bottom] = await evaluate('Array.from(document.querySelectorAll("[data-grip]"), b => { const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2} })');
  await command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[bottom]});
  for (let step=1;step<=6;step++) {
    await command('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:top.x,y:bottom.y+(top.y-6-bottom.y)*step/6}]});
  }
  await command('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await wait('findItem(queue[0]).title==="第二篇研报"', 'committed touch drag');
  await command('Page.reload', {});
  await wait('document.querySelectorAll("[data-row]").length===2', 'restored playlist');
  assert.deepEqual(await queueOrder(), ['第二篇研报','第一篇研报']);
  const firstId = await evaluate('document.querySelector("[data-row]").dataset.row');

  if (process.env.TEST_CHINESE_TTS === '1') {
    const active = title => wait('!document.querySelector("#player").hidden && document.querySelector("#player").innerText.includes("正在朗读") && document.querySelector("#player strong").textContent === ' + JSON.stringify(title), 'TTS: ' + title);
    const idle = () => wait('document.querySelector("#player").hidden','TTS stopped');
    await click('.queue-row [data-open]'); await click('.generated [data-listen]');
    await active('第二篇研报');
    await click('[data-control=toggle]');
    await wait('document.querySelector("#player small").textContent.includes("已暂停")','paused');
    await click('[data-control=toggle]'); await active('第二篇研报');
    await click('[data-control=stop]'); await idle();
    await click('#openQueue'); await click('[data-listen=queue]');
    await active('第二篇研报'); await active('第一篇研报'); await idle();
    console.log('Generated reports narrated with Android TTS; automatically advanced in the persisted drag order.');
  }
  await click('[data-library]'); await click('[data-delete="'+firstId+'"]'); await click('[data-cancel]'); await size(3);
  if (process.env.TEST_CHINESE_TTS === '1') {
    await click('#openQueue'); await click('[data-listen=queue]');
    await wait('!document.querySelector("#player").hidden && document.querySelector("#player small").textContent.includes("正在朗读")','active queue');
    await click('[data-control=toggle]');
    await wait('document.querySelector("#player small").textContent.includes("已暂停")','paused before deletion');
    await click('[data-library]');
  }
  await click('[data-delete="'+firstId+'"]'); await click('[data-confirm="'+firstId+'"]'); await size(2);
  if (process.env.TEST_CHINESE_TTS === '1') {
    await wait('document.querySelector("#player strong").textContent==="第一篇研报"','active queue synchronized after deletion');
    await click('[data-control=stop]');
  }
  await click('#openQueue');
  assert.deepEqual(await queueOrder(), ['第一篇研报']);
  await command('Page.reload', {}); await wait('document.querySelectorAll("[data-row]").length===1','persisted removal');
  await click('#brand'); await click('[data-open=code-gap]'); await click('.detail summary');
  assert.equal(await evaluate('document.querySelector("details[open] a").href'),'https://www.swebench.com/verified');
  console.log('Verified migration, archive, sources, single sample, touch sorting, deletion, and persistence on Android.');
}
try {
  await testReader();
} catch (error) {
  console.error('Reader diagnostics:', await evaluate(`({
    page: document.title, path: location.pathname, view: typeof here === 'function' ? here().screen : null,
    initialized: typeof library !== 'undefined', stored: typeof reports !== 'undefined' ? reports.map(r=>r.id) : null,
    queue: typeof queue !== 'undefined' ? queue : null, legacy: !!localStorage.getItem('ref.generated.v1'),
    beforeMigration: !!window.beforeMigration, notice: document.querySelector('#notice')?.textContent,
    elements: Array.from(document.querySelectorAll('[data-open]'),b=>b.dataset.open),
    player: document.querySelector('#player')?.textContent
  })`).catch(() => 'WebView unavailable'));
  throw error;
} finally {
  ws.close();
  adb('forward', '--remove', 'tcp:' + port);
}
