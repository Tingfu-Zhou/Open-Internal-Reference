# 择题内参 · Android 深度研究实验版

输入一个具体主题，例如「中国 AI 算力瓶颈」。应用用你的 API Key 检索近期资料，写成一篇可以在几分钟内读完的中文研报。每段都能展开依据、查看摘录并打开原文。

## 下载安装

在 Android 8.0 或以上手机上打开 [下载研究版 APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/raw/refs/heads/experiment/iterative-research/demo/open-reference-0.3.0-research.apk)，下载后点开文件安装。如系统提示，可为本次使用的浏览器或文件管理器允许安装应用。

桌面名称为「择题内参·研究版」，版本为 `0.3.0-research`。实验版使用独立包名 `tech.openreference.app.research`，可以和原版同时安装。两者的研报库、待听单和设置分别保存。首次体验可直接阅读离线样刊；生成自己的研报需要在首页填写 DeepSeek API Key。

## 实验分支状态 · 2026-12-03

- **研究流程**：首轮检索后，模型对照摘录评估能否作答。若存在影响判断的证据缺口，每轮发起一次定向查询，最多两轮。证据充足、查询重复或没有新增来源时提前写稿。四段听稿保留逐段原文依据，未解决的缺口会交给写作模型在末段说明。
- **已验证**：17 项自动化测试通过。GitHub Actions 成功构建 debug APK，APK v2 签名验证通过，并逐字节核对了包内的研究脚本与构建源码。[构建记录](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/47130331843)
- **Android 15 模拟器**：同版源码构建的 APK 已通过安装与启动测试。使用测试研报验证了归档、展开来源、待听单拖动排序、中文 TTS 播放和自动切到下一篇。[模拟器测试记录](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/47130961534)
- **待验证**：真实 DeepSeek API 调用的等待时间、单篇费用和补查效果，以及用户手机上的安装、联网生成与朗读体验。自动化研究测试使用模拟接口。
- **下载校验**：APK 大小为 50,686 字节，SHA-256 为 `c30f532b7f170b72c41a309594ece1de1fc3dc4c2ca6a7ac715cf9b5bde9f725`。

## 源码构建与试用

1. 用 Android Studio 打开仓库根目录，选择 JDK 17，安装 Android SDK Platform 35 和 Build Tools 34.0.0。同步 Gradle 后，在 Android 8.0 及以上设备运行 `app`。
2. 在首页填写研究主题，在「API 设置」填入可用的 DeepSeek API Key，然后点「生成研报」。默认模型 ID 为 `deepseek-flash`。首页可选择 low、high 或 max 推理等级，首次使用推荐并预选 max。应用记住你最近选择的档位，检索规划、证据评估、写作及自动修订都使用该档位。检索和模型调用都计入该账户。密钥仅保留在当前会话，应用不会将它写入本地存储。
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

## 研报如何生成

- 模型从主题提取检索方向。应用用原主题及最多两个补充查询调用 DeepSeek Search，请求带正文的结果。先查近 90 天，只采用有日期的资料。材料未覆盖两个站点时补查近 365 天，在成稿上显示扩展范围及实际引用日期。
- 应用按网址和标题去重，单一站点最多保留两篇，首轮最多八篇。模型阅读带编号的摘录，判断核心问题是否已有依据，并指出可能改变判断的缺口。证据充分时直接写稿；否则每轮只为一个缺口定向补查，最多两轮，每轮最多追加两篇。补查沿用当前日期窗口，重复查询或无新增来源时提前结束。仍待核实的问题交给写作模型在末段说明。证据评估和补查按实际 API 调用计费。模型根据这些材料组织四段正文，目标 450–700 字，解释术语，并说明仍待确认的问题。
- 应用先将检索材料切为带编号的摘录，模型逐段选择支持判断的摘录编号，阅读页按编号从检索材料取出原句。检索仅返回摘要时，界面标明「检索摘要摘录」。程序检查摘录编号、跨站点引用、时效和篇幅，不通过时把草稿和具体原因交给模型修订一次。若仍失败，页面会指出具体段落、实际字数或模型输出异常。引文匹配只能证明摘录存在，结论是否恰当由读者对照原文判断。
- 正文旁的预计收听时长按每分钟约 200 字估算，实际时长取决于系统语速。

官方接口说明见 [模型与计费](https://api-docs.deepseek.com/quick_start/pricing/)、[推理模式](https://api-docs.deepseek.com/guides/thinking_mode/) 和 [Search & Fetch](https://api-docs.deepseek.com/guides/search/)。

## 代码与验证

- `app/src/main/assets/research.js` 负责检索规划、来源筛选、提示词和引文核对。`research-ui.js` 负责输入、进度、成稿与逐段依据。
- `ResearchHttp.java` 通过 Android 原生 HTTPS 发送请求，阅读页从随包资源加载，原文在系统浏览器打开。应用无需自建后端。
- Node.js 18 及以上可运行 `node --test tests/*.test.cjs`。检索与成稿测试使用模拟接口，覆盖正常生成、日期窗口扩展、资料不足、引文失配修订及自定义服务密钥分流。
- 首页仅保留一篇离线样刊《开源模型修真实的代码问题，离闭源模型有多远？》。仓库中的 `demo/open-reference-0.1.0.apk` 是历史版本。
- `library.js` 使用 IndexedDB 保存研报与播放顺序。Android 模拟器测试覆盖旧数据迁移、生成后自动归档、手势排序、连续朗读和删除。
