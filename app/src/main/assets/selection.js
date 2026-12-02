"use strict";
function matches(input, key) {
  if (/^[a-z][a-z -]*$/.test(key)) {
    return new RegExp("(^|[^a-z0-9])" + key + "([^a-z0-9]|$)").test(input);
  }
  return input.includes(key);
}

function recommend(raw) {
  const input = raw.normalize("NFKC").trim().toLowerCase();
  if (!input) return [];
  const ranked = catalog.topics
    .map((topic) => {
      const broad = topic.keywords.filter((key) => matches(input, key)).length;
      const specific = catalog.briefs
        .filter((b) => b.topic === topic.id)
        .map((b) => b.keys.filter((key) => matches(input, key)).length);
      return { topic, score: broad + Math.max(...specific) * 2 };
    })
    .filter((row) => row.score > 0);
  const scores = new Map(ranked.map((row) => [row.topic.id, row.score]));
  return catalog.briefs
    .filter((b) => scores.has(b.topic))
    .map((brief, order) => ({
      brief,
      order,
      score:
        scores.get(brief.topic) +
        5 * brief.keys.filter((k) => matches(input, k)).length,
    }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, 3)
    .map((item) => item.brief);
}

function spokenParagraphs(brief) {
  return [
    brief.title,
    brief.answer,
    ...brief.claims.map((c) => c.text),
    "根据这些材料，我们的判断是。" + brief.inference,
    "仍需留意的是。" + brief.limit,
  ];
}
