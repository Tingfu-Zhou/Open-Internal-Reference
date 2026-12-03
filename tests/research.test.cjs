const test = require("node:test");
const assert = require("node:assert/strict");
const Research = require("../app/src/main/assets/research.js");

const now = new Date("2026-12-03T05:00:00Z");
const config = { base: Research.api, model: Research.model, modelKey: "model-fixture", searchKey: "search-fixture" };
const topic = "中国 AI 算力瓶颈";
const lineA = "本次调查比较了实际交付的算力与计划建设的算力。";
const lineB = "在给定的测试条件下，利用率仍取决于网络和软件。";
const a = { url: "https://alpha.example/a", title: "交付调查", site_name: "研究机构", date: "2026-11-05T00:00:00Z", content: lineA.repeat(5) };
const b = { url: "https://beta.example/b", title: "网络测试", date: "2026-11-18T00:00:00Z", summary: lineB.repeat(3) };
const text = "设备到货后还要调通网络，才能用于训练。公开的数据覆盖了部分项目，可作为讨论这些项目的起点。判断限制来自哪里，需要把采购、交付和实际利用的时间分开，并持续观察后续披露。";
function draft() {
  const part = (id, quote) => ({ text, refs: [{ id, quote }] });
  return { title: "设备交付后，算力能否用起来？", lead: part(1, lineA), situation: part(1, lineA), issue: part(2, lineB), watch: part(2, lineB) };
}
function setup({ search = () => [a,b], plan = { queries: ["算力 实测"] }, write = () => draft(), settings = config } = {}) {
  const calls = [], steps = [];
  let writes = 0;
  async function post(url, key, body) {
    calls.push({ url, key, body });
    if (url.endsWith("/tools/search")) return { results: await search(body) };
    const output = body.max_tokens === 350 ? plan : write(++writes);
    return { choices: [{ message: { content: typeof output === "string" ? output : JSON.stringify(output) } }] };
  }
  return { calls, steps, run: () => Research.generate(topic, settings, post, s => steps.push(s), now) };
}

test("normal path uses recent live search and returns original links, dates, verified quotes and a short report", async () => {
  const f = setup({ search: () => [a, { ...a, url: a.url + "?utm_source=x" }, b,
    { ...a, url: "javascript:bad()", title: "bad" }, { ...b, date: null }, { ...a, date: "2027-01-01" }] });
  const r = await f.run();
  assert.equal(r.windowDays, 90);
  assert.equal(r.sections.length, 4);
  assert.deepEqual(r.sources.map(s => [s.url, s.kind]), [[a.url,"网页正文"],[b.url,"检索摘要"]]);
  assert.ok(r.chars >= 300 && r.chars <= 850);
  const searches = f.calls.filter(c => c.url.endsWith("/search"));
  assert.equal(searches.length, 2);
  assert.ok(searches.every(c => c.body.query.endsWith("after:2026-09-03") && c.body.need_content && c.key === config.searchKey));
  assert.ok(f.calls[0].url.endsWith("/chat/completions"));
  assert.equal(f.calls[0].body.thinking.type, "disabled");
  assert.equal(r.sources[0].date, "2026-11-05");
  assert.ok(!JSON.stringify(r).includes("fixture"));
});

test("sparse recent results widen once, label the date range, and retain the original topic after a malformed plan", async () => {
  const f = setup({ plan: "invalid", search: body => body.query.includes("after:2025") ? [{ ...b, date: "2026-03-01" }] : [a] });
  const r = await f.run();
  assert.equal(r.windowDays, 365);
  assert.deepEqual(f.calls.filter(c => c.url.endsWith("/search")).map(c => c.body.query.split(" after:")[0]), [topic, topic]);
});

test("insufficient dated evidence never calls the report writer", async () => {
  const f = setup({ search: () => [a, { ...b, date: "2020-01-01" }, { ...b, date: null }] });
  await assert.rejects(f.run(), /资料不足/);
  assert.ok(!f.calls.some(c => c.body.max_tokens === 3200));
});

test("out-of-set citations and invented quotes are rejected, with one bounded rewrite", async () => {
  for (const badRef of [{ id: 52, quote: lineA }, { id: 1, quote: "这段引文没有出现在网页材料中" }]) {
    const f = setup({ write: () => { const r = draft(); r.lead.refs = [badRef]; return r; } });
    await assert.rejects(f.run(), /未通过/);
    assert.equal(f.calls.filter(c => c.body.max_tokens === 3200).length, 2);
  }
});

test("a repaired response can succeed but a single-site article or excessively long report cannot", async () => {
  const f = setup({ write: i => i === 1 ? {} : draft() });
  assert.equal((await f.run()).sections.length, 4);
  for (const write of [
    () => { const r = draft(); r.issue = r.watch = r.lead; return r; },
    () => { const r = draft(); r.issue.text = text.repeat(15); return r; }
  ]) await assert.rejects(setup({ write }).run(), /未通过/);
});

test("custom writing provider gets its own key and DeepSeek gets only the search key", async () => {
  const f = setup({ settings: { ...config, base: "https://model.example/v1/", model: "test" } });
  await f.run();
  for (const c of f.calls) {
    if (c.url === "https://model.example/v1/chat/completions") {
      assert.equal(c.key, config.modelKey);
      assert.equal(c.body.model, "test");
      assert.ok(!("thinking" in c.body));
    } else {
      assert.equal(c.url, Research.api + "/v1/tools/search");
      assert.equal(c.key, config.searchKey);
    }
  }
  for (const bad of ["http://local/", "https://user@example.org/", "https://ok.example/?token=bad"])
    assert.throws(() => Research.chatEndpoint(bad), /HTTPS/);
});

test("transport errors surface immediately without composing an offline substitute", async () => {
  const f = setup({ search: () => { throw new Error("API Key 无效"); } });
  await assert.rejects(f.run(), /API Key/);
  assert.ok(!f.calls.some(c => c.body.max_tokens === 3200));
});
