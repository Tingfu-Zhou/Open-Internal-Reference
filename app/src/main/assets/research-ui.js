"use strict";

const researchScreen = (() => {
  const fields = { topic: "", key: "", custom: false, base: "", model: "", modelKey: "", effort: null };
  let busy = false, status = "", error = "";
  if (window.Android && window.Android.readApiSettings) {
    try {
      const stored = JSON.parse(window.Android.readApiSettings());
      for (const name of ["key", "base", "model", "modelKey"])
        if (typeof stored[name] === "string") fields[name] = stored[name];
      fields.custom = stored.custom === true;
    } catch (_) {
      error = "未能读取本机 API 设置，请重新填写并保存。";
    }
  }
  let serial = Math.floor(Math.random() * 1000000000);
  const pending = new Map();

  window.researchReply = (id, failed, message) => {
    const request = pending.get(id);
    if (!request) return;
    pending.delete(id);
    if (failed) return request.reject(new Error(message));
    try { request.resolve(JSON.parse(message)); }
    catch (_) { request.reject(new Error("接口未返回有效 JSON，请检查 API 设置。")); }
  };
  function post(url, key, body) {
    return new Promise((resolve, reject) => {
      const id = ++serial;
      pending.set(id, { resolve, reject });
      try { window.Android.researchPost(id, url, key, JSON.stringify(body)); }
      catch (_) {
        pending.delete(id);
        reject(new Error("请在新版 Android App 中使用联网生成。"));
      }
    });
  }

  function homeView() {
    const saved = reports[0];
    const featured = saved || sample;
    return '<section class="intro"><h1>今天想研究什么？</h1><p>深研实验版会多轮查证、逐句审稿，耗时和费用可能高于主版。</p></section>' +
      '<form id="researchForm" autocomplete="off"><fieldset id="researchFields"><div class="composer">' +
      '<label class="field-title" for="researchTopic">研究主题</label>' +
      '<textarea id="researchTopic" maxlength="100" required rows="2" placeholder="例如：中国 AI 模型的竞争焦点发生了哪些变化？"></textarea>' +
      '<div class="compose-bar"><div id="effortField"><label for="researchEffort">推理等级</label><select id="researchEffort">' +
      '<option value="low">low</option><option value="high">high</option><option value="max" selected>max</option></select></div>' +
      '<button class="primary generate" type="submit">' + icon("pen") + '<span>生成研报</span></button></div></div>' +
      '<details id="apiSettings"><summary>' + icon("settings") + 'API 设置<span id="providerName"></span></summary>' +
      '<label for="dsKey">DeepSeek API Key</label><input required id="dsKey" type="password" autocomplete="off" spellcheck="false" placeholder="sk-…">' +
      '<p class="muted">默认用这把 Key 检索和写作，费用计入你的账户。点击保存或生成研报后，本机会加密记住 API 设置。</p>' +
      '<label class="switch-model"><input type="checkbox" id="customProvider"> 使用其他模型写作</label>' +
      '<div id="customFields" hidden><label for="modelBase">兼容 OpenAI 的 Base URL</label><input id="modelBase" type="url" placeholder="https://服务地址/v1">' +
      '<label for="modelId">模型 ID</label><input id="modelId" spellcheck="false">' +
      '<label for="modelKey">该服务的 API Key</label><input type="password" id="modelKey" autocomplete="off" spellcheck="false">' +
      '<p class="muted">主题与检索材料会发给该模型。网页检索仍使用上面的 DeepSeek Key。</p></div>' +
      '<button class="textBtn" type="button" id="saveApi">保存 API 设置</button> ' +
      '<button class="textBtn" type="button" id="forgetApi">清除已存设置</button>' +
      '</details></fieldset></form>' +
      '<p id="researchStatus" class="muted" role="status" aria-live="polite"></p><p id="researchError" class="error" role="alert"></p>' +
      '<section class="shelf"><h2 class="section-title">' + (saved ? '最近生成' : '离线样刊') + '</h2>' +
      '<div class="cover"><i class="record" aria-hidden="true"></i><button class="cover-title" data-open="' + featured.id + '"><small>' +
      (saved ? esc(saved.today) : esc(sample.focus)) + '</small><strong>' + esc(featured.title) + '</strong></button>' +
      '<div class="cover-actions"><button class="cover-play" data-listen="' + featured.id + '">' + icon("play") + '朗读本篇</button>' +
      '<button class="cover-open" data-open="' + featured.id + '">查看全文 ' + icon("arrow") + '</button></div></div>' +
      (saved ? '<button class="textBtn sample-link" data-open="' + sample.id + '">阅读离线样刊 →</button>' : '') + '</section>';
  }

  function updateStatus() {
    const form = document.getElementById("researchForm");
    if (!form) return;
    document.getElementById("researchFields").disabled = busy;
    form.setAttribute("aria-busy", String(busy));
    form.querySelector(".generate span").textContent = busy ? "生成中…" : "生成研报";
    document.getElementById("researchStatus").textContent = status;
    document.getElementById("researchError").textContent = error;
  }
  function mountHome() {
    const el = id => document.getElementById(id);
    const preferred = fields.effort || read("reasoningEffort", Research.defaultEffort);
    const effort = el("researchEffort");
    effort.value = Research.efforts.includes(preferred) ? preferred : Research.defaultEffort;
    effort.addEventListener("change", () => {
      fields.effort = effort.value;
      try { save("reasoningEffort", fields.effort); } catch (_) { /* Keep the session preference. */ }
    });
    function updateEffortVisibility() {
      el("effortField").hidden = fields.custom && !Research.isDeepSeek(el("modelBase").value.trim());
    }
    const inputs = { researchTopic: "topic", dsKey: "key", modelBase: "base", modelId: "model", modelKey: "modelKey" };
    for (const [id, field] of Object.entries(inputs)) {
      el(id).value = fields[field];
      el(id).addEventListener("input", () => {
        fields[field] = el(id).value;
        // A credential entered for one endpoint must not follow an edit to another.
        if (field === "base") {
          fields.modelKey = ""; el("modelKey").value = "";
          updateEffortVisibility();
        }
      });
    }
    el("apiSettings").open = !!error;
    el("customProvider").checked = fields.custom;
    function toggleProvider() {
      fields.custom = el("customProvider").checked;
      el("customFields").hidden = !fields.custom;
      updateEffortVisibility();
      el("providerName").textContent = fields.key ? (fields.custom ? "自定义模型" : "DeepSeek Flash") : "首次使用请配置";
      for (const id of ["modelBase", "modelId", "modelKey"]) el(id).required = fields.custom;
    }
    toggleProvider();
    el("customProvider").addEventListener("change", toggleProvider);
    function collectApiSettings() {
      const base = el("modelBase").value.trim();
      const modelKey = el("modelKey").value.trim();
      // Autofill can change the URL without dispatching input.
      if (base !== fields.base.trim() && modelKey && modelKey === fields.modelKey.trim()) {
        el("modelKey").value = "";
        fields.modelKey = "";
        throw new Error("模型地址已变更，请重新输入该服务的 API Key。");
      }
      const settings = { key: el("dsKey").value.trim(), custom: el("customProvider").checked,
        base, model: el("modelId").value.trim(), modelKey };
      if (!settings.key) throw new Error("请输入 DeepSeek API Key。");
      if (settings.custom) {
        Research.chatEndpoint(base);
        if (!settings.model || !modelKey) throw new Error("请补全自定义模型 ID 和 API Key。");
      }
      Object.assign(fields, settings);
      return settings;
    }
    function persist(settings) {
      return window.Android && window.Android.writeApiSettings &&
        window.Android.writeApiSettings(JSON.stringify(settings));
    }
    el("saveApi").addEventListener("click", () => {
      try {
        if (!persist(collectApiSettings())) throw new Error("未能保存 API 设置，请重试。");
        error = "";
        toggleProvider();
        el("apiSettings").open = false;
        note("API 设置已保存到本机");
      } catch (e) { error = e.message; }
      updateStatus();
    });
    el("forgetApi").addEventListener("click", () => {
      if (!window.Android || !window.Android.clearApiSettings || !window.Android.clearApiSettings()) {
        error = "未能清除 API 设置，请重试。";
      } else {
        for (const id of ["dsKey", "modelBase", "modelId", "modelKey"]) {
          fields[inputs[id]] = ""; el(id).value = "";
        }
        el("customProvider").checked = false;
        toggleProvider();
        error = "";
        note("已清除本机 API 设置");
      }
      updateStatus();
    });
    el("researchForm").addEventListener("invalid", event => {
      if (el("apiSettings").contains(event.target)) el("apiSettings").open = true;
    }, true);
    el("researchForm").addEventListener("submit", async event => {
      event.preventDefault();
      if (busy) return;
      // Read inputs on submit as well, including values filled by the OS.
      fields.topic = el("researchTopic").value.trim();
      let settings;
      try { settings = collectApiSettings(); }
      catch (e) { error = e.message; el("apiSettings").open = true; updateStatus(); return; }
      if (!persist(settings)) note("本次可继续生成，API 设置未能保存");
      const config = { base: fields.custom ? fields.base : Research.api, model: fields.custom ? fields.model : Research.model,
        modelKey: fields.custom ? fields.modelKey : fields.key, searchKey: fields.key, effort: effort.value };
      if (document.activeElement) document.activeElement.blur();
      el("apiSettings").open = false;
      busy = true;
      error = ""; status = "";
      updateStatus();
      try {
        const result = await Research.generate(fields.topic, config, post, message => {
          status = message; updateStatus();
        });
        const id = await saveGenerated(result);
        status = "";
        if (here().screen === "home") show({ screen: "generated", id });
        else if (here().screen === "library") render();
      } catch (e) {
        error = e.message;
        status = "";
        if (here().screen === "home" && /Key|余额|API|HTTP/.test(error)) el("apiSettings").open = true;
      } finally {
        busy = false;
        updateStatus();
      }
    });
    updateStatus();
  }

  function researchDetails(notes) {
    if (!notes) return "";
    const row = (label, value) => '<p><strong>' + label + '</strong>　' + esc(value) + '</p>';
    const labels = { retain: "维持初判", narrow: "收窄判断", reverse: "推翻初判", uncertain: "暂缓判断" };
    const stats = notes.usage;
    const trail = (notes.rounds || []).map((round, index) =>
      '<div class="research-round"><strong>第 ' + (index + 1) + ' 轮</strong>' +
      (round.preliminary ? row("暂定判断", round.preliminary) : "") +
      row("质疑", round.objection) + row("判别条件", round.test) +
      row("检索", round.search) + row("复判", round.reason) +
      (round.gap ? row("证据缺口", round.gap) : "") +
      (round.followUp ? row("补查", round.followUp) : "") + '</div>').join("");
    return '<details class="research-notes"><summary>选题与研究过程' +
      (stats ? ' · ' + notes.rounds.length + ' 轮' : '') + '</summary>' +
      row("核心问题", notes.question) + row("选题理由", notes.why) +
      (notes.alternatives.length ? row("其他候选", notes.alternatives.join("　")) : "") +
      (trail || row("待检验的质疑", notes.objection) + row("如何判断", notes.test) + row("查证范围", notes.search)) +
      (notes.stop ? row("停止原因", notes.stop) : "") +
      (notes.verdict ? row("综合判断", labels[notes.verdict]) : "") +
      (notes.limit ? row("局限", notes.limit) : "") +
      claimDetails(notes, "title") +
      (stats ? row("本次用量", stats.candidates + ' 篇候选，选入 ' + stats.read + ' 篇。搜索 ' +
        stats.searches + ' 次，补读 ' + stats.fetches + ' 次，模型调用 ' + stats.modelCalls +
        ' 次，修订 ' + notes.revisions + ' 次。') : "") +
      '<small>这些是模型生成的研究笔记，原文摘录可在各段「查看依据」中核对。</small></details>';
  }

  function claimDetails(notes, key) {
    if (!notes || !notes.checks) return "";
    const checks = notes.checks.filter(item => item.id.split(".")[0] === key && item.verdict !== "neutral");
    if (!checks.length) return "";
    return '<div class="claim-checks"><strong>模型核查记录</strong><ul>' + checks.map(item =>
      '<li><span>' + (item.verdict === "inference" ? "推论" : "有据") + '</span> ' +
      esc(item.claim) + ' <small>' + esc(item.refs.join("、")) + '</small></li>').join("") +
      '</ul></div>';
  }

  function article(r) {
    const previous = (trail[trail.length - 2] || {}).screen;
    const cited = new Map(r.sources.map(s => [s.id, s]));
    const dates = r.sources.map(s => s.date).sort();
    const passages = r.sections.map(p => {
      const refs = p.refs.map(ref => {
        const s = cited.get(ref.id);
        return '<div class="source"><strong>[' + esc(ref.excerpt || String(s.id)) + '] ' + esc(s.title) + '</strong><span>' +
          esc(s.publisher) + ' · ' + esc(s.date) + '</span><small>' + esc(s.kind) + '摘录</small><blockquote>' +
          esc(ref.quote) + '</blockquote><a rel="noreferrer" href="' + esc(s.url) + '">打开原文 ↗</a></div>';
      }).join("");
      return '<section class="' + (p.key === "lead" ? "answer" : "passage") + '"><h2 class="type">' +
        esc(p.label) + '</h2><p>' + esc(p.text) + '</p><details><summary>查看依据 · ' + p.refs.length +
        ' 条</summary>' + claimDetails(r.research, p.key) + refs + '</details></section>';
    }).join("");
    return back(previous === "library" ? "研报库" : previous === "queue" ? "待听单" : "返回首页") + '<article class="detail generated"><div class="label">深研实验版 · ' +
      esc(r.today) + '</div><h1>' + esc(r.title) + '</h1><p class="why">' + esc(r.topic) + (Research.efforts.includes(r.effort) ? ' · 推理 ' + esc(r.effort) : '') + ' · 正文 ' + r.chars +
      ' 字 · 预计收听 ' + Math.max(1, Math.round(r.chars / 200)) + ' 分钟</p>' + listenActions(r.id) +
      '<p class="coverage">引用 ' + r.sources.length + ' 篇资料，发布于 ' + esc(dates[0]) + ' 至 ' + esc(dates[dates.length-1]) +
      (r.windowDays > 90 ? '。部分检索覆盖近一年。' : '。') + '</p>' + researchDetails(r.research) + passages + '</article>';
  }
  return { homeView, mountHome, article };
})();
