"use strict";
const page = document.getElementById("page");
const player = document.getElementById("player");
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function icon(name) {
  return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '" xlink:href="#i-' + name + '"></use></svg>';
}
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
let library;
let reports = [];
let queue = [];
let unsaved = new Map();
let confirmingDelete = null;
const findReport = id => reports.find(r => r.id === id) || unsaved.get(id);
const findItem = id => id === sample.id ? sample : findReport(id);
async function refreshLibrary() {
  const state = await library.snapshot();
  reports = state.reports;
  queue = state.queue;
}
async function saveGenerated(result) {
  const id = "report-" + Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, "0")).join("");
  const report = { ...result, id, savedAt: Date.now() };
  try {
    await library.add(report);
    await refreshLibrary();
  } catch (_) {
    unsaved.set(id, report);
    note("设备未能保存研报，你仍可在本次打开期间阅读并重试保存。");
  }
  return id;
}
let trail;
try {
  trail = JSON.parse(sessionStorage.getItem("trail"));
} catch {}
if (!Array.isArray(trail) || !trail.length) trail = [{ screen: "home" }];
let noticeTimer;
const here = () => trail[trail.length - 1];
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
  confirmingDelete = null;
  here().scroll = window.scrollY;
  trail.push(route);
  remember();
  render();
}
function goBack() {
  confirmingDelete = null;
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
function listenActions(id) {
  return '<div class="actions"><button class="primary" data-listen="' + id +
    '">' + icon("play") + '朗读本篇</button>' + (unsaved.has(id) ? '<button class="outline" data-save="' + id +
    '">重试保存</button>' : queueButton(id)) + '</div>';
}
function evidence(refs) {
  return (
    "<details><summary>查看依据 · " +
    refs.length +
    " 条</summary>" +
    refs
      .map((ref) => {
        const s = sampleSources[ref];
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
    back(prev === "queue" ? "待听单" : "返回首页") +
    '<article class="detail"><div class="label">离线样刊 · ' +
    b.focus +
    "</div><h1>" +
    b.title +
    '</h1><p class="why">' +
    b.why +
    '</p>' + listenActions(b.id) +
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
function libraryRow(r) {
  const id = r.id;
  return '<article class="result"><button class="open" data-open="' + id + '"><span class="kicker">' +
    esc(r.today) + ' · ' + r.chars + ' 字</span><h2>' + esc(r.title) + '</h2></button><div class="actions">' +
    (unsaved.has(id) ? '<button class="outline" data-save="' + id + '">重试保存</button>' : queueButton(id)) +
    '<button class="textBtn" data-delete="' + id + '">删除</button></div>' +
    (confirmingDelete === id ? '<div class="delete-confirm" role="group" aria-label="确认删除">' +
      '<p>从研报库和待听单删除这篇研报？</p><button class="outline" data-cancel>取消</button> ' +
      '<button class="primary danger" data-confirm="' + id + '">确认删除</button></div>' : '') + '</article>';
}
function renderLibrary() {
  const entries = [...unsaved.values(), ...reports.filter(r => !unsaved.has(r.id))];
  return '<h1 class="heading">研报库</h1>' + (entries.length
    ? '<p class="muted">共 ' + entries.length + ' 篇</p><div class="results">' + entries.map(libraryRow).join("") + '</div>'
    : '<div class="empty"><strong>还没有研报</strong><p class="muted">生成后的研报会保存在这里。</p></div><button class="primary" data-home>去生成研报 →</button>');
}
function renderQueue() {
  return '<h1 class="heading">待听单</h1>' + (!queue.length
    ? '<div class="empty"><strong>待听单还是空的</strong><p class="muted">在研报库或正文中点「加入待听」。</p></div><button class="primary" data-library>打开研报库 →</button>'
    : '<p class="muted">共 ' + queue.length + ' 篇 · 拖动左侧手柄排序</p>' +
      '<div class="actions queue-list"><button class="primary" data-listen="queue">' + icon("play") + '连续收听</button></div>' +
      '<ol class="queue-list playlist">' + queue.map(id => {
        const title = esc(findItem(id).title);
        return '<li class="queue-row" data-row="' + id + '"><button class="grip" data-grip="' + id +
          '" aria-label="拖动排序：' + title + '，也可使用上下方向键">' + icon("grip") + '</button>' +
          '<button class="recent" data-open="' + id + '">' + title + '</button>' +
          '<button class="textBtn" data-queue="' + id + '">移除</button></li>';
      }).join("") + '</ol>');
}
function render() {
  const route = here();
  if (route.screen === "library") page.innerHTML = renderLibrary();
  else if (route.screen === "queue") page.innerHTML = renderQueue();
  else if (route.screen === "samples" || route.screen === "results" || (route.screen === "brief" && route.id === sample.id))
    page.innerHTML = renderBrief(sample);
  else if (route.screen === "generated") {
    const r = route.id ? findReport(route.id) : reports[0];
    page.innerHTML = r ? researchScreen.article(r) : back("返回") + '<p>这篇研报已不在研报库中。</p>';
  } else {
    page.innerHTML = researchScreen.homeView();
    researchScreen.mountHome();
  }
  const parent = trail.slice().reverse().find(r => ["home", "library", "queue"].includes(r.screen));
  for (const tab of document.querySelectorAll("[data-tab]")) {
    if (tab.dataset.tab === (parent ? parent.screen : "home")) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  document.getElementById("issueDate").textContent = new Date().toLocaleDateString("zh-CN", { month: "short", day: "numeric", weekday: "short" });
  const count = document.getElementById("count");
  count.textContent = queue.length;
  count.hidden = !queue.length;
  window.scrollTo(0, route.scroll || 0);
}
function home() {
  confirmingDelete = null;
  trail = [{ screen: "home" }];
  remember();
  render();
}
function audioItems(ids) {
  return ids.map(id => {
    const item = findItem(id);
    return { id, title: item.title, paragraphs: spokenParagraphs(item) };
  });
}
async function editShelf(action, deletedId = "") {
  try {
    await action();
    await refreshLibrary();
    if (window.Android) window.Android.queueChanged(JSON.stringify(audioItems(queue)), deletedId);
    here().scroll = window.scrollY;
    render();
  } catch (_) { note("未能更新本机存储，请重试。"); render(); }
}

document.addEventListener("click", async e => {
  const button = e.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if (button.id === "brand" || "home" in data) home();
  else if ("library" in data) {
    if (here().screen !== "library") show({ screen: "library" });
  } else if (button.id === "openQueue") {
    if (here().screen !== "queue") show({ screen: "queue" });
  } else if ("back" in data) goBack();
  else if (data.open === sample.id) show({ screen: "brief", id: sample.id });
  else if (data.open && findReport(data.open)) show({ screen: "generated", id: data.open });
  else if (data.queue) await editShelf(() => library.toggle(data.queue));
  else if (data.delete || "cancel" in data) {
    confirmingDelete = data.delete || null;
    here().scroll = window.scrollY;
    render();
  } else if (data.confirm && confirmingDelete === data.confirm) {
    const id = data.confirm;
    confirmingDelete = null;
    await editShelf(async () => { await library.remove(id); unsaved.delete(id); }, id);
  } else if (data.save && unsaved.has(data.save)) {
    const id = data.save;
    await editShelf(async () => {
      // A previous save may have committed even if the following read failed.
      await refreshLibrary();
      if (!reports.some(r => r.id === id)) await library.add(unsaved.get(id));
      unsaved.delete(id);
    });
  } else if (data.listen) {
    if (!window.Android) return note("请在 Android App 中使用系统朗读。");
    if (data.listen === "queue") window.Android.playQueue(JSON.stringify(audioItems(queue)));
    else window.Android.play(JSON.stringify(audioItems([data.listen])));
  } else if (data.control && window.Android) window.Android.control(data.control);
});

// Pointer events handle touch, pen and mouse. Moving the preview never writes storage.
function beginDrag(event) {
  const handle = event.target.closest("[data-grip]");
  if (!handle || !event.isPrimary || event.button !== 0) return;
  const row = handle.closest("[data-row]"), list = row.parentNode;
  const pointer = event.pointerId;
  let y = event.clientY, frame = 0;
  list.setPointerCapture(pointer);
  row.classList.add("dragging");
  function preview() {
    const siblings = Array.from(list.children).filter(node => node !== row);
    const before = siblings.find(node => {
      const rect = node.getBoundingClientRect();
      return y < rect.top + rect.height / 2;
    });
    if (row.nextElementSibling !== (before || null)) list.insertBefore(row, before || null);
  }
  function scroll() {
    if (!list.isConnected) { cleanup(); return; }
    const dock = player.hidden ? document.querySelector(".tabbar") : player;
    const bottom = dock.getBoundingClientRect().top - 54;
    const dy = y < 54 ? -12 : y > bottom ? 12 : 0;
    if (dy) { window.scrollBy(0, dy); preview(); }
    frame = requestAnimationFrame(scroll);
  }
  function move(e) {
    if (e.pointerId === pointer) { y = e.clientY; preview(); }
  }
  function cleanup() {
    cancelAnimationFrame(frame);
    list.removeEventListener("pointermove", move);
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) list.removeEventListener(type, finish);
    if (list.hasPointerCapture(pointer)) list.releasePointerCapture(pointer);
    row.classList.remove("dragging");
  }
  function finish(e) {
    if (e.pointerId !== pointer) return;
    cleanup();
    if (e.type !== "pointerup") { here().scroll = window.scrollY; render(); return; }
    const target = row.nextElementSibling || row.previousElementSibling;
    if (target) editShelf(() => library.move(handle.dataset.grip, target.dataset.row, !row.nextElementSibling));
  }
  list.addEventListener("pointermove", move);
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) list.addEventListener(type, finish);
  frame = requestAnimationFrame(scroll);
}
page.addEventListener("pointerdown", beginDrag);
page.addEventListener("keydown", async e => {
  const id = e.target.dataset.grip;
  if (!id || !["ArrowUp","ArrowDown"].includes(e.key)) return;
  e.preventDefault();
  const down = e.key === "ArrowDown", target = queue[queue.indexOf(id) + (down ? 1 : -1)];
  if (target) {
    await editShelf(() => library.move(id, target, down));
    const handle = page.querySelector('[data-grip="' + id + '"]');
    if (handle) handle.focus();
  }
});

window.onPlayback = (status) => {
  const active = ["playing", "paused", "loading"].includes(status.state);
  player.hidden = !active;
  document.body.classList.toggle("listening", active);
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
      ? '<button class="toggle" data-control="toggle" aria-label="' + (status.state === "paused" ? "继续" : "暂停") +
        '">' + icon(status.state === "paused" ? "play" : "pause") + '</button>' : "") +
    (status.position < status.total ? '<button data-control="next" aria-label="下一篇">' + icon("next") + '</button>' : "") +
    '<button data-control="stop" aria-label="停止">' + icon("stop") + '</button></div>';
};
async function startReader() {
  try {
    library = await Library.open(read("generated.v1", null), read("queue", []), sample.id);
    await refreshLibrary();
    // Only remove the old copy after the database transaction has committed.
    localStorage.removeItem("ref.generated.v1");
    localStorage.removeItem("ref.queue");
  } catch (_) {
    note("无法打开本机研报库，请检查可用空间后重新打开应用。");
  }
  render();
  if (window.Android) window.Android.refresh();
}
startReader();
