"use strict";

function spokenParagraphs(brief) {
  if (Array.isArray(brief.sections))
    return [brief.title, ...brief.sections.map(section => section.text)];
  return [
    brief.title, brief.answer, ...brief.claims.map(c => c.text),
    "根据这些材料，我们的判断是。" + brief.inference,
    "仍需留意的是。" + brief.limit,
  ];
}
