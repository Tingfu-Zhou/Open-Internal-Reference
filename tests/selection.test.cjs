const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const dir = path.join(__dirname, "../app/src/main/assets");
const scripts = ["catalog.js", "selection.js"].map((file) =>
  fs.readFileSync(path.join(dir, file), "utf8"),
);
const { catalog, recommend, spokenParagraphs } = vm.runInNewContext(
  scripts.join("\n") + "\n;({catalog,recommend,spokenParagraphs})",
);

test("three distinct relevant questions for every supported direction", () => {
  for (const topic of catalog.topics) {
    const items = recommend(topic.name);
    assert.equal(new Set(items.map((b) => b.id)).size, 3);
    assert(items.every((b) => b.topic === topic.id && b.why));
  }
});

test("free text and specific interests change the first question", () => {
  for (const [input, id] of [
    ["我关注开源 AI 在代码工程上的表现", "code-gap"],
    ["我关心 DeepSeek 的显存和本地部署", "moe-memory"],
    ["资料引用能核对吗", "citation"],
    ["长文档中间的材料", "long-context"],
    ["在团队上线多用户推理服务", "throughput"],
    ["储能电站的放电时长", "battery-hours"],
  ])
    assert.equal(recommend(input)[0].id, id, input);
  for (const query of ["", "   ", "文艺复兴绘画", "train schedules"])
    assert.equal(recommend(query).length, 0);
});

test("every fact and inference links to a dated, quoted source", () => {
  assert.equal(
    new Set(catalog.briefs.map((b) => b.id)).size,
    catalog.briefs.length,
  );
  for (const b of catalog.briefs) {
    assert(b.claims.length && b.refs.length && b.answer && b.limit);
    for (const ref of [...b.refs, ...b.claims.map((c) => c.ref)]) {
      const s = catalog.sources[ref];
      assert(s && s.title && s.publisher && s.quote, ref);
      assert.match(s.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.match(s.url, /^https:\/\//);
    }
    const body = spokenParagraphs(b);
    assert.equal(body[1], b.answer);
    assert(body[body.length - 1].includes(b.limit));
    assert(body.every((text) => text.length > 0 && text.length < 4000));
  }
});
