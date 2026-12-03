const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = ["catalog.js","selection.js"].map(file =>
  fs.readFileSync(path.join(__dirname,"../app/src/main/assets",file),"utf8")).join("\n");
const { sample, sampleSources, spokenParagraphs } = vm.runInNewContext(source + ";({sample,sampleSources,spokenParagraphs})");

test("the bundled sample retains its dated source links and narration", () => {
  assert.equal(sample.id,"code-gap");
  for (const ref of [...sample.refs,...sample.claims.map(c => c.ref)]) {
    const s = sampleSources[ref];
    assert.ok(s.title && s.publisher && s.quote);
    assert.match(s.date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(s.url,/^https:\/\//);
  }
  const spoken = spokenParagraphs(sample);
  assert.equal(spoken[0],sample.title);
  assert.ok(spoken.includes(sample.answer));
  assert.ok(spoken.at(-1).includes(sample.limit));
});
test("generated narration follows article order and leaves citations available for reading", () => {
  const r = { title: "研报", sections: ["判断","变化","问题","观察"].map(text => ({ text, refs:[{quote:"引文"}] })) };
  assert.deepEqual(Array.from(spokenParagraphs(r)),["研报","判断","变化","问题","观察"]);
});
