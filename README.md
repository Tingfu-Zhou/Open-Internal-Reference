# 择题内参 · Android Demo 0.5.0

**简体中文** | [English](README.en.md)

输入一个具体主题，例如「中国 AI 算力瓶颈」。应用用你的 API Key 检索近期资料，写成一篇可以在几分钟内读完的中文研报。每段都能展开依据、查看摘录并打开原文。感兴趣的朋友可以加Q联系：3247499719

## Android 8.0+ 下载

[下载「择题内参」0.5.0 主版 APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/raw/refs/heads/main/demo/open-reference-0.5.0.apk)

**从 0.4.4 升级**　两个主版的调试签名不同，无法覆盖安装。若要保留旧版，请[下载 0.5.0 并装试用版 APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/raw/refs/heads/main/demo/open-reference-0.5.0-preview.apk)。试用版功能相同，研报库和设置独立，需重新填写 Key。卸载会清除本机研报、待听单和设置，请先保存重要内容。

[构建与签名校验](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/49143214648) · [Android 15 模拟器测试](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/49143214674) · 主版 SHA-256 `a1fbb22c73fceb6ab3bf6800e3df4850cca37c393eaa755a0a24560f6e4d8c89`

## 0.5.0 如何生成一篇研报

默认使用 **DeepSeek V4.1 Flash**（`deepseek-flash`），开启思考模式，首次预选 **max**。手动调整后沿用上次选择。阅读页可展开「选题与质疑」，查看选中的问题、选择理由、其他候选、最强质疑、判别条件和反证检索结果。研究笔记不参与朗读。

| 阶段 | 具体做法与停止条件 |
|---|---|
| 1. 初查与选材 | 用原题和最多两个规划词组搜索近 90 天材料，每次取 5 条。合格站点不足两个时，用原题补查近 365 天。只收有发布日期的材料，按网址和标题去重，每站最多两篇，首轮最多八篇。将返回的可用正文切为编号稳定的摘录，只有摘要时标明「检索摘要」。 |
| 2. 选择研究问题 | 宽泛主题由模型根据初查材料提出 3–5 个不同的问题，综合影响范围、时效、信息增量、用户相关性和可核实性排序。每个候选都要给出理由和 1–3 个有效摘录编号。选第一项深入研究。用户已有具体问题、多个子问或线索太少时，可直接沿用原题。选题后按需再搜一次，最多新增两篇。 |
| 3. 形成初判 | 同时对照核心问题和原题，提取最多三条带出处的发现。缺少足以改变判断的证据时，最多补查两轮，每轮一个词组、最多新增两篇。材料充足、无可用新词、未新增来源或用满预算时停止，保留未解决的缺口。 |
| 4. 主动查找反证 | 即使初判认为资料充足，也另起一次模型调用，找出最可能改变结论的质疑或其他解释，说明用什么观察来检验。用新词组搜索近一年内的独立数据、原始基准或反例，最多加入两篇。重复检索词会跳过。没有新增材料不能证明初判成立。 |
| 5. 写成可听研报 | 写作模型综合全部摘录与质疑，决定维持、收窄、推翻初判或暂缓判断。依次写核心判断、近期变化、关键问题与后续观察。正文要回应质疑，说明哪些变化会改变判断。通常 450–700 字，需要时可写至 2000 字。 |
| 6. 核对与修订 | 程序检查正文 300–2000 字、每段 1–3 个有效摘录编号、至少两个引用站点，有近 90 天材料时至少引用一篇。另起一次模型调用核查是否切题、四段的事实和推论是否有依据、是否遗漏反证。未通过时带原稿与具体问题修订一次，再次核查。仍未通过则报错，不归档。 |
| 7. 归档与朗读 | 在本机保存研报、引用摘录与研究笔记。可展开每段依据查看原文。系统 TTS 只读标题和四段正文，支持单篇和待听单连播。旧研报没有研究笔记也能阅读。 |

### 继续改进时从哪里入手

以下函数与提示词都在 [research.js](app/src/main/assets/research.js)。修改输出字段时要同步更新解析和[模拟测试](tests/research.test.cjs)。

| 想调整的行为 | 对应位置 |
|---|---|
| 研究角度、候选数、保留原题 | `focusPrompt`、`parseFocus` |
| 初判与补查预算 | `reviewPrompt`、`parseReview`、`maxFollowUps` |
| 质疑的质量、反证范围和新增材料数量 | `challengePrompt`、`parseChallenge`、`extend` 及其调用处 |
| 听感、引文规则、核查标准 | `writer`、`checkReport`、`auditPrompt`、`auditIssues` |

**调用与失败处理**　无额外补查、修订或重试时，成功生成一篇需 6 次模型调用。全流程最多发起 8 次网页搜索、选入 16 篇材料。选题、提出质疑、成稿核查各自在返回格式无效时可重试一次，再失败则停止。初判解析失败会标记证据缺口。新增调用可能增加等待时间和费用。

**如何评估**　使用 Node.js 18 及以上运行 `node --test tests/*.test.cjs`。模拟测试验证流程和编号，不代表真实研报的事实准确率。同一个模型分次审稿仍可能漏错。建议固定一组宽泛主题和明确问题，对比两版选题是否有信息增量、核心判断是否有原文支撑、关键反例是否遗漏，同时记录耗时和费用。

## 运行和试用

1. 用 Android Studio 打开仓库根目录，选择 JDK 17，安装 Android SDK Platform 35 和 Build Tools 34.0.0。同步 Gradle 后，在 Android 8.0 及以上设备运行 `app`。
2. 在首页填写研究主题，在「API 设置」填入可用的 DeepSeek API Key，然后点「生成研报」。默认模型 ID 为 `deepseek-flash`。首页可选择 low、high 或 max 推理等级，首次使用推荐并预选 max。应用记住你最近选择的档位，包括选题、质疑与审稿在内的各次 DeepSeek 推理均使用该档位。检索和模型调用都计入该账户。点「保存 API 设置」或「生成研报」会把 Key 加密保存在本机，下次启动自动填入。自定义服务的地址、模型 ID 和 Key 一并保存。编辑服务地址会清空该服务的 Key；要删除本机凭据，点「清除已存设置」。加密密钥由 Android Keystore 管理。
3. 成稿依次展示核心判断、近期变化、关键问题、后续观察。展开任一段的「查看依据」，可核对来源标题、发布日期、支持该段的短摘录及链接。点「朗读本篇」即可调用手机的中文文字转语音引擎，朗读标题和正文。
4. 如需更换写作模型，展开「API 设置」并勾选「使用其他模型写作」，单独填写 HTTPS Base URL、模型 ID 和该服务的 Key。模型须支持 OpenAI Chat Completions 及 JSON 输出。网页检索仍使用 DeepSeek Key。主题和选中的材料会发给所选模型。

在根目录运行 `./gradlew :app:assembleDebug` 也可构建。Windows 使用 `.\gradlew.bat :app:assembleDebug`。生成文件位于 `app/build/outputs/apk/debug/app-debug.apk`。最新源码构建成功后，可从 [Build Android demo](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/workflows/build-android.yml) 对应运行的 Artifacts 下载调试包。

## 研报库与待听单

- 生成成功后，每篇研报连同依据自动保存在本机。点顶部「研报库」即可重读、加入待听或删除。删除前可取消，确认删除会同时清理待听单中的对应篇目。
- 在正文或研报库点「加入待听」，再打开顶部「待听单」。按住左侧手柄上下拖动，松手即保存顺序。聚焦手柄时也可使用上下方向键。
- 点「连续收听」按列表顺序播完各篇，支持锁屏、暂停、继续和下一篇。在播放中调整顺序会更新后续篇目。移除当前正在连播的文章会切至下一篇。
- 同签名覆盖安装时，0.2.x 留在本机的“上次生成”会自动迁入研报库。旧版曾被后续生成覆盖的文章无法恢复。卸载会清除本机数据。

<a id="apk-migration"></a>
### 两个调试包签名不同时，如何保留上篇研报

GitHub Actions 构建的 0.2.1 和 0.3.0 使用了不同的调试签名。若需要保留旧包中的“上次生成”，请先备份这篇文章。以下步骤适用于允许 WebView 调试的测试包。

1. 手机开启 USB 调试并连接电脑，打开旧版 App 的首页。电脑 Chrome 打开 `chrome://inspect/#devices`，在「择题内参」的 WebView 下点 **inspect**。在 Console 执行以下命令，它会把当前研报复制为 JSON。把剪贴板保存到电脑上的文本文件，确认能看到标题、正文和来源后再换装新版。

   ```js
   const previous = localStorage.getItem("ref.generated.v1");
   if (!previous || !JSON.parse(previous).title) throw new Error("没有找到上次生成的研报");
   copy(previous);
   ```

2. 在新版首页打开同一个调试入口，在 Console 输入 `const restored = `，在等号后粘贴刚保存的整份 JSON，然后按回车。接着执行下面一行，即可在研报库核对标题与依据。

   ```js
   await saveGenerated(restored); show({ screen: "library" });
   ```

官方接口说明见 [模型与计费](https://api-docs.deepseek.com/quick_start/pricing/)、[推理模式](https://api-docs.deepseek.com/guides/thinking_mode/) 和 [Search & Fetch](https://api-docs.deepseek.com/guides/search/)。

## 代码与验证

- `app/src/main/assets/research.js` 负责检索规划、来源筛选、提示词和引文核对。`research-ui.js` 负责输入、进度、成稿与逐段依据。
- `ResearchHttp.java` 通过 Android 原生 HTTPS 发送请求，阅读页从随包资源加载，原文在系统浏览器打开。应用无需自建后端。
- Node.js 18 及以上可运行 `node --test tests/*.test.cjs`。检索与成稿测试使用模拟接口，覆盖正常生成、日期窗口扩展、资料不足、引文失配修订及自定义服务密钥分流。
- 首页仅保留一篇离线样刊《开源模型修真实的代码问题，离闭源模型有多远？》。仓库中的 `demo/open-reference-0.1.0.apk` 是历史版本。
- `library.js` 使用 IndexedDB 保存研报与播放顺序。Android 模拟器测试覆盖旧数据迁移、生成后自动归档、手势排序、连续朗读和删除。
