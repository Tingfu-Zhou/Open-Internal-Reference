# 择题内参 · Android Demo 0.4.2

输入一个具体主题，例如「中国 AI 算力瓶颈」。应用用你的 API Key 检索近期资料，写成一篇可以在几分钟内读完的中文研报。每段都能展开依据、查看摘录并打开原文。感兴趣的朋友可以加Q联系：3247499719
## Android 8.0+ 下载

[下载「择题内参」0.4.2 主版 APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/raw/refs/heads/main/demo/open-reference-0.4.2.apk)

**0.4.2 更新**　研报正文上限从 850 字提高到 1000 字。通常写 450–700 字，需要展开证据或解释时可以写得更长。[APK 构建与签名校验](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/47832179338)

**已安装 0.4.1 主版的用户**　0.4.2 主版的调试签名与 0.4.1 不同，无法直接覆盖安装。卸载旧版会清除本机研报和设置。若要保留旧数据，可以保留旧主版，登录 GitHub 后下载试用包，解压并安装。试用包使用独立的研报库，首次使用需填写 API Key。[下载 0.4.2 并行试用包（ZIP）](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/47832179338/artifacts/16063444373)

**0.4.1 界面更新。** 首页集中输入主题、选择推理等级和生成研报。API 设置折叠收纳，首次生成缺少 Key 时自动展开。最近生成的研报或离线样刊可以在首页直接朗读。底部导航可切换首页、研报库和待听单；播放控件位于导航上方，正文仍可展开原文依据。[Android 15 界面与交互测试](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/47247290698)

## 当前核心流程 · main 0.4.2

主版已合入 `experiment/iterative-research` 的读后补查。读者输入主题后，完整流程如下。

| 阶段 | 当前行为 |
|---|---|
| 1. 规划与初查 | 模型提出最多两个检索词组，加上原主题搜索。每个请求最多五条结果，先查近 90 天。若不足两个站点，再以原主题补查近 365 天。 |
| 2. 筛选与摘录 | 只采用带发布日期的来源，按网址和标题去重，每个站点最多两篇，首轮最多八篇。每篇取正文或摘要前 3,200 个字符，切成带稳定编号的短摘录，注明来自正文还是检索摘要。 |
| 3. 判断与补查 | 模型阅读摘录，给出有出处的发现、影响判断的缺口和针对该缺口的新查询。证据充足就写稿；否则最多补查两轮，每轮一次查询，最多加入两篇。查询重复、无新增来源或达到上限时停止，已有依据的编号保持稳定。 |
| 4. 四段成稿 | 写作模型收到摘录、已核对编号的发现和未解决的缺口，依次撰写核心判断、近期变化、关键问题与后续观察。通常写 450–700 字，需要展开证据或解释时可写到 1000 字，要求解释术语、缩小证据不足的结论，在末段说明限制。 |
| 5. 核对与修订 | 程序检查每段 1–3 条摘录编号、至少两个站点、可用的近期来源和 300–1000 字的篇幅。校验失败时带着原稿及具体原因修订一次，仍失败则显示错误。读者可以展开摘录并打开原文，核实推论是否成立。 |
| 6. 归档与朗读 | 成功后连同来源存入本机研报库。可朗读单篇，或加入待听单拖动排序，用 Android 系统 TTS 顺序朗读标题和正文；引文在阅读页展开。 |

**当前验证范围。** 18 项自动化测试通过。Android 15 模拟器已验证强制停止后恢复两个服务的 API 设置、更换地址时清空对应 Key、删除凭据、研报归档及中文连续朗读。[模拟器记录](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/47143999784)

模拟接口测试覆盖提前停止、定向补查、两轮预算、原文编号及写作修订。相同主题可能因检索结果和模型输出不同而生成不同角度的文章。真实选题的结论支持度、补查带来的新增证据、单篇费用和等待时间仍待持续评估。

## 运行和试用

1. 用 Android Studio 打开仓库根目录，选择 JDK 17，安装 Android SDK Platform 35 和 Build Tools 34.0.0。同步 Gradle 后，在 Android 8.0 及以上设备运行 `app`。
2. 在首页填写研究主题，在「API 设置」填入可用的 DeepSeek API Key，然后点「生成研报」。默认模型 ID 为 `deepseek-flash`。首页可选择 low、high 或 max 推理等级，首次使用推荐并预选 max。应用记住你最近选择的档位，检索规划、证据评估、写作及自动修订都使用该档位。检索和模型调用都计入该账户。点「保存 API 设置」或「生成研报」会把 Key 加密保存在本机，下次启动自动填入。自定义服务的地址、模型 ID 和 Key 一并保存。编辑服务地址会清空该服务的 Key；要删除本机凭据，点「清除已存设置」。加密密钥由 Android Keystore 管理。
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
