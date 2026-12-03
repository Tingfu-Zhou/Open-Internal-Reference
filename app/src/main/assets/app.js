"use strict";
const page = document.getElementById("page");
const player = document.getElementById("player");
const byId = new Map(catalog.briefs.map((b) => [b.id, b]));
const topicName = (id) => catalog.topics.find((t) => t.id === id).name;
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const read = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem("ref." + key));
    return value == null ? fallback : value;
  } catch {
    return fallback;
  }
};
const save = (key, value) =>
  localStorage.setItem("ref." + key, JSON.stringify(value));
let queue = read("queue", []);
queue = Array.isArray(queue)
  ? [...new Set(queue.filter((id) => byId.has(id)))]
  : [];
let last = read("last", "");
let draft = read("interest", "");
let trail;
try {
  trail = JSON.parse(sessionStorage.getItem("trail"));
} catch {}
if (!Array.isArray(trail) || !trail.length) trail = [{ screen: "home" }];
let noticeTimer;
const here = () => trail[trail.length - 1];
const chips = () =>
  '<div class="chips">' +
  catalog.topics
    .map(
      (t) =>
        '<button class="chip" data-topic="' +
        t.id +
        '">' +
        t.name +
        "</button>",
    )
    .join("") +
  "</div>";
const back = (label) =>
  '<div class="backline"><button class="back" data-back>← ' +
  label +
  "</button></div>";
function note(text) {
  const node = document.getElementById("notice");
  node.textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    node.textContent = "";
  }, 4000);
}
function remember() {
  sessionStorage.setItem("trail", JSON.stringify(trail));
}
function show(route) {
  here().scroll = window.scrollY;
  trail.push(route);
  remember();
  render();
}
function goBack() {
  if (trail.length <= 1) return false;
  trail.pop();
  remember();
  render();
  return true;
}
window.appBack = goBack;
function queueButton(id) {
  const added = queue.includes(id);
  return (
    '<button class="queueBtn" data-queue="' +
    id +
    '" aria-pressed="' +
    added +
    '">' +
    (added ? "✓ 已加入待听" : "＋ 加入待听") +
    "</button>"
  );
}
function renderSamples() {
  const feature = byId.get("code-gap");
  return (
    back("返回首页") + '<section class="intro"><div class="label">离线样刊</div><h1>你想认真了解<br>哪个方向<span>？</span></h1><p>写下一个兴趣，从三个具体问题里选一篇内参。</p></section>' +
    '<form class="search" id="search"><input id="interest" aria-label="兴趣方向" maxlength="100" placeholder="例如：开源 AI 的本地部署" enterkeyhint="search" value="' +
    esc(draft) +
    '"><button>发现问题 →</button></form><div id="error" role="alert"></div>' +
    chips() +
    '<h2 class="section-title">编辑选读</h2><button class="feature" data-open="' +
    feature.id +
    '"><span class="kicker">开源 AI · 工程评测</span><h2>' +
    feature.title +
    '</h2><span class="read">阅读简报 ↗</span><i class="print" aria-hidden="true"></i></button>' +
    (byId.has(last)
      ? '<h2 class="section-title">上次读到</h2><button class="recent" data-open="' +
        last +
        '">' +
        byId.get(last).title +
        "　→</button>"
      : "")
  );
}
function renderResults(query) {
  const found = recommend(query);
  const head =
    back("修改兴趣") +
    '<div class="label">兴趣选题</div><h1 class="heading topic-query">' +
    esc(query) +
    "</h1>";
  if (!found.length)
    return (
      head +
      '<div class="empty"><strong>这个方向还没有收录简报</strong><p class="muted">首版可以从以下三个方向开始。</p></div>' +
      chips()
    );
  return (
    head +
    '<p class="muted">3 个候选问题，按与你输入的相关度排列</p><div class="results">' +
    found
      .map(
        (b) =>
          '<article class="result"><button class="open" data-open="' +
          b.id +
          '"><span class="kicker">' +
          topicName(b.topic) +
          " · " +
          b.focus +
          "</span><h2>" +
          b.title +
          "</h2><p>" +
          b.why +
          '</p></button><div class="actions"><button class="textBtn" data-open="' +
          b.id +
          '">阅读简报 →</button>' +
          queueButton(b.id) +
          "</div></article>",
      )
      .join("") +
    "</div>"
  );
}
function evidence(refs) {
  return (
    "<details><summary>查看依据 · " +
    refs.length +
    " 条</summary>" +
    refs
      .map((ref) => {
        const s = catalog.sources[ref];
        return (
          '<div class="source"><strong>' +
          esc(s.title) +
          "</strong><span>" +
          esc(s.publisher) +
          " · " +
          s.date +
          '</span><blockquote lang="en">“' +
          esc(s.quote) +
          "”</blockquote>" +
          (s.table
            ? "<table><thead><tr>" +
              s.table[0].map((c) => "<th>" + c + "</th>").join("") +
              "</tr></thead><tbody>" +
              s.table
                .slice(1)
                .map(
                  (row) =>
                    "<tr>" +
                    row.map((c) => "<td>" + c + "</td>").join("") +
                    "</tr>",
                )
                .join("") +
              "</tbody></table><small>" +
              esc(s.location) +
              "</small>"
            : "") +
          '<a href="' +
          esc(s.url) +
          '" rel="noreferrer">打开原文 ↗</a></div>'
        );
      })
      .join("") +
    "</details>"
  );
}
function renderBrief(b) {
  const prev = (trail[trail.length - 2] || {}).screen;
  return (
    back(
      prev === "queue"
        ? "待听单"
        : prev === "results"
          ? "候选问题"
          : "兴趣选题",
    ) +
    '<article class="detail"><div class="label">' +
    topicName(b.topic) +
    " · " +
    b.focus +
    "</div><h1>" +
    b.title +
    '</h1><p class="why">' +
    b.why +
    '</p><div class="actions"><button class="primary" data-listen="' +
    b.id +
    '">▷ 朗读本篇</button>' +
    queueButton(b.id) +
    "</div>" +
    '<section class="answer"><span class="kicker">简短回答</span><p>' +
    b.answer +
    '</p></section><h2 class="section-title">判断从何而来</h2>' +
    b.claims
      .map(
        (c) =>
          '<section class="passage"><span class="type">来源事实</span><p>' +
          c.text +
          "</p>" +
          evidence([c.ref]) +
          "</section>",
      )
      .join("") +
    '<section class="passage"><span class="type infer">编辑推断</span><p>' +
    b.inference +
    "</p>" +
    evidence(b.refs) +
    '</section><section class="passage"><span class="type limit">仍不确定</span><p>' +
    b.limit +
    "</p></section></article>"
  );
}
function renderQueue() {
  return (
    back("返回") +
    '<div class="label">连续收听</div><h1 class="heading">我的待听单</h1>' +
    (!queue.length
      ? '<div class="empty"><strong>待听单还是空的</strong><p class="muted">在候选问题或简报里点「加入待听」，出发前就能排好顺序。</p></div><button class="primary" data-samples>去选题 →</button>'
      : '<p class="muted">共 ' +
        queue.length +
        ' 篇，按加入顺序播放。</p><div class="actions queue-list"><button class="primary" data-listen="queue">▷ 连续收听</button></div><div class="queue-list">' +
        queue
          .map(
            (id) =>
              '<div class="queue-row"><button class="recent" data-open="' +
              id +
              '">' +
              byId.get(id).title +
              '</button><button class="textBtn" data-queue="' +
              id +
              '">移除</button></div>',
          )
          .join("") +
        "</div>")
  );
}
function render() {
  const route = here();
  if (route.screen === "results") page.innerHTML = renderResults(route.query);
  else if (route.screen === "brief" && byId.has(route.id))
    page.innerHTML = renderBrief(byId.get(route.id));
  else if (route.screen === "queue") page.innerHTML = renderQueue();
  else if (route.screen === "samples") page.innerHTML = renderSamples();
  else if (route.screen === "generated") page.innerHTML = researchScreen.article();
  else {
    page.innerHTML = researchScreen.homeView();
    researchScreen.mountHome();
  }
  document.getElementById("openQueue").hidden = ["home", "generated"].includes(route.screen);
  document.getElementById("count").textContent = queue.length;
  window.scrollTo(0, route.scroll || 0);
}
function submitQuery(raw) {
  const query = raw.trim().slice(0, 100);
  if (!query) {
    document.getElementById("error").innerHTML =
      '<p class="error">先写下一个你关心的方向。</p>';
    document.getElementById("interest").focus();
    return;
  }
  draft = query;
  save("interest", draft);
  if (document.activeElement) document.activeElement.blur();
  if (here().screen === "results") {
    trail.pop();
  }
  show({ screen: "results", query });
}
function home() {
  trail = [{ screen: "home" }];
  remember();
  render();
}
page.addEventListener("input", (e) => {
  if (e.target.id === "interest") draft = e.target.value;
});
page.addEventListener("submit", (e) => {
  if (e.target.id === "search") {
    e.preventDefault();
    submitQuery(document.getElementById("interest").value);
  }
});
document.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if (button.id === "brand" || "home" in data) home();
  else if ("samples" in data) show({ screen: "samples" });
  else if ("report" in data) show({ screen: "generated" });
  else if (button.id === "openQueue" && here().screen !== "queue")
    show({ screen: "queue" });
  else if ("back" in data) goBack();
  else if (data.topic) submitQuery(topicName(data.topic));
  else if (data.open) {
    last = data.open;
    save("last", last);
    show({ screen: "brief", id: last });
  } else if (data.queue) {
    const id = data.queue;
    queue = queue.includes(id)
      ? queue.filter((item) => item !== id)
      : [...queue, id];
    save("queue", queue);
    document.getElementById("count").textContent = queue.length;
    if (here().screen === "queue") {
      here().scroll = window.scrollY;
      render();
    } else button.outerHTML = queueButton(id);
  } else if (data.listen) {
    if (!window.Android) {
      note("请在 Android App 中使用系统朗读。");
      return;
    }
    const ids = data.listen === "queue" ? queue : [data.listen];
    const items = ids.map((id) => ({
      title: byId.get(id).title,
      paragraphs: spokenParagraphs(byId.get(id)),
    }));
    window.Android.play(JSON.stringify(items));
  } else if (data.control && window.Android)
    window.Android.control(data.control);
});
window.onPlayback = (status) => {
  const active = ["playing", "paused", "loading"].includes(status.state);
  player.hidden = !active;
  if (!active) {
    if (status.message) note(status.message);
    return;
  }
  player.innerHTML =
    '<div class="player-row"><div class="player-info"><small>' +
    { playing: "正在朗读", paused: "已暂停", loading: "准备语音" }[
      status.state
    ] +
    " · " +
    status.position +
    "/" +
    status.total +
    "</small><strong>" +
    esc(status.title) +
    "</strong></div>" +
    (status.state !== "loading"
      ? '<button data-control="toggle">' +
        (status.state === "paused" ? "继续" : "暂停") +
        "</button>"
      : "") +
    (status.position < status.total
      ? '<button data-control="next">下一篇</button>'
      : "") +
    '<button data-control="stop">停止</button></div>';
};
render();
if (window.Android) window.Android.refresh();
