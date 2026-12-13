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
  const part = id => ({ text, refs: ["S" + id + ".1"] });
  return { title: "设备交付后，算力能否用起来？", lead: part(1), situation: part(1), issue: part(2), watch: part(2) };
}
function writerCalls(calls) {
  return calls.filter(c => c.url.endsWith("/chat/completions") && JSON.parse(c.body.messages[1].content).sources);
}
const ready = { decision: "ready", findings: [{ claim: "资料披露了交付情况", refs: ["S1.1"] }], gap: "", query: "" };
const direct = { mode: "direct", candidates: [{ question: "原题", why: "核实交付规模", refs: ["S1.1"] }], query: "" };
const challenge = { objection: "到货就能训练吗？", test: "看实际利用率", refs: [], query: "交付 项目 利用率" };
const pass = { focus: "ok", lead: "ok", situation: "ok", issue: "ok", watch: "ok", challenge: "ok" };
function setup({ select = () => direct, question = () => challenge, audit = () => pass, search = () => [a,b], plan = { queries: ["算力 实测"] }, review = () => ready, write = () => draft(), finish = () => "stop", settings = config } = {}) {
  const calls = [], steps = [];
  let writes = 0, reviews = 0;
  async function post(url, key, body) {
    calls.push({ url, key, body });
    if (url.endsWith("/tools/search")) return { results: await search(body) };
    const input = JSON.parse(body.messages[1].content);
    const output = input.draft ? audit(input) : input.sources ? write(++writes, input) :
      !input.materials ? plan : input.review ? question(input) :
      "previousGap" in input ? review(++reviews, input) : select(input);
    return { choices: [{ finish_reason: input.sources ? finish(writes) : "stop", message: { content: typeof output === "string" ? output : JSON.stringify(output) } }] };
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
  assert.ok(r.chars >= 300 && r.chars <= 2000);
  const searches = f.calls.filter(c => c.url.endsWith("/search"));
  assert.equal(searches.length, 3);
  assert.ok(searches.every(c => c.body.need_content && c.key === config.searchKey));
  assert.ok(searches.slice(0, 2).every(c => c.body.query.endsWith("after:2026-09-03")));
  assert.ok(searches[2].body.query.endsWith("after:2025-12-02"));
  assert.ok(f.calls[0].url.endsWith("/chat/completions"));
  assert.equal(f.calls[0].body.thinking.type, "enabled");
  assert.equal(r.effort, "max");
  assert.equal(r.sections[0].refs[0].quote, a.content);
  assert.equal(r.sections[2].refs[0].quote, b.summary);
  const provided = JSON.parse(writerCalls(f.calls)[0].body.messages[1].content).sources;
  assert.equal(provided[0].excerpts[0].text, a.content);
  assert.equal(provided[0].excerpts[0].id, "S1.1");
  assert.equal(r.sources[0].date, "2026-11-05");
  assert.ok(!JSON.stringify(r).includes("fixture"));
});

test("sparse recent results widen once, label the date range, and retain the original topic after a malformed plan", async () => {
  const f = setup({ plan: "invalid", search: body => body.query.includes("after:2025") ? [{ ...b, date: "2026-03-01" }] : [a] });
  const r = await f.run();
  assert.equal(r.windowDays, 365);
  assert.deepEqual(f.calls.filter(c => c.url.endsWith("/search")).map(c => c.body.query.split(" after:")[0]), [topic, topic, challenge.query]);
});

test("insufficient dated evidence never calls the report writer", async () => {
  const f = setup({ search: () => [a, { ...b, date: "2020-01-01" }, { ...b, date: null }] });
  await assert.rejects(f.run(), /资料不足/);
  assert.equal(writerCalls(f.calls).length, 0);
});

test("unknown excerpt IDs and model-supplied quote objects fail with the name of the affected section", async () => {
  for (const badRef of ["S52.1", "S1.999", { id: 1, quote: "模型抄写的内容" }]) {
    const f = setup({ write: () => { const r = draft(); r.lead.refs = [badRef]; return r; } });
    await assert.rejects(f.run(), /修订后.*核心判断.*摘录编号/);
    assert.equal(writerCalls(f.calls).length, 2);
  }
});

test("a repaired response can succeed but a single-site article or excessively long report cannot", async () => {
  const f = setup({ write: i => i === 1 ? {} : draft() });
  assert.equal((await f.run()).sections.length, 4);
  for (const write of [
    () => { const r = draft(); r.issue = r.watch = r.lead; return r; },
    () => { const r = draft(); r.issue.text = "字".repeat(2001); return r; }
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
      assert.ok(!("reasoning_effort" in c.body));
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
  assert.equal(writerCalls(f.calls).length, 0);
});

test("each supported level applies to DeepSeek planning, evidence review, drafting and repair; the default is max", async () => {
  for (const requested of [undefined, "low", "high", "max", "off"]) {
    const expected = ["low","high","max"].includes(requested) ? requested : "max";
    const f = setup({ settings: { ...config, effort: requested }, write: i => i === 1 ? {} : draft() });
    assert.equal((await f.run()).effort, expected);
    const chats = f.calls.filter(c => c.url.endsWith("/chat/completions"));
    assert.equal(chats.length, 7);
    assert.ok(chats.every(c => c.body.thinking.type === "enabled" && c.body.reasoning_effort === expected));
    assert.ok(f.calls.filter(c => c.url.endsWith("/search")).every(c => !("reasoning_effort" in c.body)));
  }
});

test("repair receives the previous draft and actual length; persistent length errors report the observed count", async () => {
  const short = draft();
  for (const key of ["lead", "situation", "issue", "watch"]) short[key].text = "太短了";
  const f = setup({ write: (i, data) => {
    if (i === 1) return short;
    assert.deepEqual(JSON.parse(data.previousDraft), short);
    assert.match(data.correction, /共 12 字/);
    return draft();
  } });
  assert.equal((await f.run()).sections.length, 4);
  await assert.rejects(setup({ write: () => short }).run(), /修订后.*12 字.*300–2000/);
});

test("1007 and 2000 characters pass on the first attempt and 2001 triggers repair", async () => {
  const report = draft();
  for (const key of ["lead", "situation", "issue", "watch"]) report[key].text = "字".repeat(250);
  for (const chars of [1007, 2000]) {
    report.watch.text = "字".repeat(chars - 750);
    const accepted = setup({ write: () => report });
    assert.equal((await accepted.run()).chars, chars);
    assert.equal(writerCalls(accepted.calls).length, 1);
  }

  report.watch.text += "字";
  const overLimit = setup({ write: () => report });
  await assert.rejects(overLimit.run(), /修订后.*2001 字.*300–2000/);
  assert.equal(writerCalls(overLimit.calls).length, 2);
});

test("truncated, blank, malformed JSON and single-site drafts have distinct final diagnostics", async () => {
  const truncated = setup({ finish: () => "length" });
  await assert.rejects(truncated.run(), /被截断/);
  const [first, second] = writerCalls(truncated.calls);
  assert.ok(second.body.max_tokens > first.body.max_tokens);
  await assert.rejects(setup({ write: () => "  " }).run(), /没有返回可读取的正文/);
  await assert.rejects(setup({ write: () => "{…" }).run(), /JSON 格式不完整/);
  await assert.rejects(setup({ write: () => {
    const r = draft(); r.issue = r.watch = r.lead; return r;
  } }).run(), /两个不同站点/);
});

test("selected excerpts preserve punctuation and English text exactly, including a non-first passage", async () => {
  const original = "第一组数据的口径仍待复核。".repeat(16) + "后续调查指出，单位有别；请参阅表３。 English evidence, version 3.";
  const f = setup({ search: () => [{ ...a, content: original }, b], write: (_, data) => {
    const item = data.sources.find(s => s.host === "alpha.example");
    const excerpt = item.excerpts.find(e => e.text.includes("English evidence"));
    assert.ok(excerpt);
    assert.notEqual(excerpt.id, "S1.1");
    const r = draft(); r.lead.refs = [excerpt.id]; return r;
  } });
  const r = await f.run();
  assert.ok(original.includes(r.sections[0].refs[0].quote));
  assert.match(r.sections[0].refs[0].quote, /表３。 English evidence, version 3/);
});

test("the review, writer and displayed citations retain the ends of long bodies and summaries", async () => {
  const cases = [
    { row: a, field: "content", tail: "仅适用于本次测试。", kind: "网页正文" },
    { row: b, field: "summary", tail: "仍待复核。", kind: "检索摘要" }
  ];
  const prefix = "文".repeat(10800);
  const rows = cases.map(({ row, field, tail }) => ({ ...row, [field]: prefix + tail }));
  function verify(materials) {
    return cases.map(({ row, kind, tail }) => {
      const source = materials.find(s => s.title === row.title);
      assert.equal(source.kind, kind);
      assert.equal(source.excerpts.map(e => e.text).join(""), prefix + tail);
      return source.excerpts.at(-1).id;
    });
  }
  let reviewed;
  const f = setup({
    search: () => rows,
    review: (_, data) => { reviewed = verify(data.materials); return ready; },
    write: (_, data) => {
      const refs = verify(data.sources);
      assert.deepEqual(refs, reviewed);
      const report = draft();
      report.lead.refs = refs;
      return report;
    }
  });
  const result = await f.run();
  assert.deepEqual(result.sections[0].refs.map(entry => entry.quote), cases.map(c => c.tail));
});

test("when older material is added, the report must still use an available recent source", async () => {
  const oldB = { ...b, date: "2026-05-04" };
  const oldC = { ...b, title: "另一份材料", url: "https://gamma.example/c", date: "2026-05-01" };
  const f = setup({ search: body => body.query.includes("after:2025") ? [oldB,oldC] : [a],
    write: (_, data) => {
      const ids = data.sources.filter(s => s.date < "2026-09").map(s => s.excerpts[0].id);
      const r = draft();
      for (const key of ["lead","situation","issue","watch"]) r[key].refs = ids;
      return r;
    } });
  await assert.rejects(f.run(), /近 90 天/);
});

const missing = (gap, query) => ({ decision: "follow_up", findings: [], gap, query });
const extraSource = n => ({ ...a, url: "https://lab" + n + ".example/report", title: "补查报告 " + n });
const searchCalls = f => f.calls.filter(c => c.url.endsWith("/search"));

test("a targeted search can recover a second site and supports the final report with its original excerpt", async () => {
  const query = "实际利用率 原始测试";
  const f = setup({
    search: body => body.query.startsWith(query) ? [b] : [a],
    review: (n, data) => {
      if (n === 1) return missing("缺少原始测试条件", query);
      assert.equal(data.previousGap, "缺少原始测试条件");
      assert.equal(data.materials[0].excerpts[0].id, "S1.1");
      return { ...ready, findings: [{ claim: "利用率有条件", refs: ["S2.1"] }] };
    },
    write: (_, data) => {
      assert.deepEqual(data.review, { findings: [{ claim: "利用率有条件", refs: ["S2.1"] }], gap: "" });
      return draft();
    }
  });
  const r = await f.run();
  assert.equal(searchCalls(f).length, 5); // Two recent, one expanded, one targeted, one counter-search.
  assert.equal(r.windowDays, 365);
  assert.equal(r.sections[2].refs[0].quote, b.summary);
  assert.ok(f.steps.some(s => s.includes("1/2") && s.includes("原始测试条件")));
});

test("two follow-ups bound costs, keep excerpt IDs stable even with a full first batch, and pass the final gap to writing", async () => {
  const f = setup({
    plan: { queries: [] },
    search: body => body.query.startsWith(challenge.query) ? [] : body.query.startsWith(topic) ? Array.from({length: 8}, (_, i) => extraSource(i)) :
      [20, 30, 40].map(i => extraSource(i + Number(body.query.charAt(2)))),
    review: (n, data) => {
      assert.equal(data.materials.length, 8 + 2 * (n - 1));
      assert.equal(data.materials[0].title, "补查报告 0");
      return missing("缺口" + n, "补查" + n);
    },
    write: (_, data) => {
      assert.equal(data.review.gap, "缺口3");
      assert.equal(data.sources.length, 12);
      const r = draft();
      r.issue.refs = ["S12.1"];
      return r;
    }
  });
  const r = await f.run();
  assert.equal(searchCalls(f).length, 4);
  assert.ok(r.sources.some(s => s.id === 12));
});

test("repeated queries, unchanged search results and invalid review citations stop without certifying the evidence", async () => {
  for (const [review, searches, gap] of [
    [missing("缺少口径", "  算力  实测 "), 2, "缺少口径"],
    [missing("缺少出处", "寻找原始公告"), 3, "缺少出处"],
    [{ ...ready, findings: [{ claim: "无依据", refs: ["S99.1"] }] }, 2, "未能完成"],
    ["malformed", 2, "未能完成"]
  ]) {
    const f = setup({ review: () => review, write: (_, data) => {
      assert.ok(data.review.gap.includes(gap));
      assert.deepEqual(data.review.findings, []);
      return draft();
    } });
    await f.run();
    assert.equal(searchCalls(f).length, searches + 1); // independent counter-search
  }
});

const explore = {
  mode: "explore", query: "实测可用算力",
  candidates: ["实际交付后能用多少？", "采购成本如何变化？", "哪些地区在扩建？"]
    .map(question => ({ question, why: "交付与实际使用有差异", refs: ["S1.1"] }))
};

test("ranked focus directs the search, review, challenge, writing and audit even on early readiness", async () => {
  const first = explore.candidates[0].question;
  const counter = { ...extraSource(4), date: "2026-03-12", content: "独立测试表明高负载运行仍受限制。".repeat(4) };
  const f = setup({
    select: input => {
      assert.equal(input.materials[0].excerpts[0].text, a.content);
      return explore;
    },
    search: body => body.query.startsWith(explore.query) ? [extraSource(3)] :
      body.query.startsWith(challenge.query) ? [counter] : [a, b],
    review: (_, input) => {
      assert.equal(input.question, first);
      assert.equal(input.materials.length, 3);
      return ready;
    },
    question: input => {
      assert.equal(input.question, first);
      assert.deepEqual(input.review.findings, ready.findings);
      return { ...challenge, refs: ["S2.1"] };
    },
    write: (_, input) => {
      assert.equal(input.question, first);
      assert.deepEqual(input.challenge.addedIds, [4]);
      assert.deepEqual(input.challenge.refs, ["S2.1"]);
      assert.equal(input.sources[3].excerpts[0].text, counter.content);
      const r = draft(); r.issue.refs = ["S4.1"]; return r;
    },
    audit: input => {
      assert.equal(input.question, first);
      assert.equal(input.materials[3].id, 4);
      assert.deepEqual(input.draft.issue.refs, ["S4.1"]);
      assert.equal(input.challenge.objection, challenge.objection);
      return pass;
    }
  });
  const report = await f.run();
  assert.equal(report.research.question, first);
  assert.equal(report.topic, topic);
  assert.deepEqual(report.research.alternatives, explore.candidates.slice(1).map(c => c.question));
  assert.equal(report.sections[2].refs[0].quote, counter.content);
  assert.equal(report.windowDays, 365);
  assert.equal(searchCalls(f).length, 4);
  assert.equal(f.calls.filter(c => c.body.model === "deepseek-flash" && c.body.reasoning_effort === "max").length, 6);
});

test("direct mode keeps original scope and a repeated counter-query never counts as new evidence", async () => {
  const f = setup({
    question: () => ({ ...challenge, query: " 算力   实测 " }),
    write: (_, data) => {
      assert.equal(data.question, topic);
      assert.deepEqual(data.challenge.addedIds, []);
      return draft();
    }
  });
  const report = await f.run();
  assert.equal(report.research.question, topic);
  assert.match(report.research.search, /重复/);
  assert.equal(searchCalls(f).length, 2);
});

test("invalid candidate or challenge cannot trigger searches using unverified notes", async () => {
  for (const bad of [
    { ...explore, candidates: explore.candidates.slice(0, 2) },
    { ...explore, candidates: Array(3).fill(explore.candidates[0]) },
    { ...direct, candidates: [{ ...direct.candidates[0], refs: ["S9.1"] }] }
  ]) {
    const f = setup({ select: () => bad });
    await assert.rejects(f.run(), /选题失败/);
    assert.equal(searchCalls(f).length, 2);
  }
  const f = setup({ question: () => ({ ...challenge, refs: ["S10.1"] }) });
  await assert.rejects(f.run(), /提出质疑失败/);
  assert.equal(writerCalls(f.calls).length, 0);
  assert.equal(searchCalls(f).length, 2);
});

test("a substantive objection triggers a targeted revision and a second audit of the revised draft", async () => {
  let audits = 0;
  const f = setup({
    audit: input => {
      if (++audits === 1) return { ...pass, lead: "S1.1 只涉及交付", challenge: "未回应网络约束" };
      assert.match(input.draft.lead.text, /^交付不保证可用/);
      return pass;
    },
    write: (n, data) => {
      const r = draft();
      if (n === 2) {
        assert.match(data.correction, /只涉及交付.*未回应网络约束/);
        assert.deepEqual(JSON.parse(data.previousDraft), draft());
        r.lead.text = "交付不保证可用。" + text;
      }
      return r;
    }
  });
  assert.match((await f.run()).sections[0].text, /^交付不保证可用/);
  assert.equal(audits, 2);
  assert.equal(searchCalls(f).length, 3);
});

test("persistent unsupported claims and missing audit fields never pass silently", async () => {
  const f = setup({ audit: () => ({ ...pass, issue: "引用不支持因果关系" }) });
  await assert.rejects(f.run(), /修订后.*关键问题.*因果关系/);
  assert.equal(writerCalls(f.calls).length, 2);
  let attempts = 0;
  const malformed = setup({ audit: () => { attempts++; return { lead: "ok" }; } });
  await assert.rejects(malformed.run(), /成稿核查失败.*缺项/);
  assert.equal(attempts, 2);
  assert.equal(writerCalls(malformed.calls).length, 1);
});

test("valid retry recovers from malformed selection without repeating the initial search", async () => {
  let attempts = 0;
  const f = setup({ select: data => {
    if (++attempts === 1) return "bad";
    assert.match(data.correction, /JSON/);
    return direct;
  } });
  const r = await f.run();
  assert.match(r.research.search, /新增 0/);
  assert.equal(searchCalls(f).length, 3);
});
