# 择题内参 · Android Demo 0.2.1

输入一个具体主题，例如「中国 AI 算力瓶颈」。应用用你的 API Key 检索近期资料，写成一篇可以在几分钟内读完的中文研报。每段都能展开依据、查看摘录并打开原文。

## 运行和试用

1. 用 Android Studio 打开仓库根目录，选择 JDK 17，安装 Android SDK Platform 35 和 Build Tools 34.0.0。同步 Gradle 后，在 Android 8.0 及以上设备运行 `app`。
2. 在首页填写研究主题，在「API 设置」填入可用的 DeepSeek API Key，然后点「生成研报」。默认模型 ID 为 `deepseek-flash`。首页可选择 low、high 或 max 推理等级，首次使用推荐并预选 max。应用记住你最近选择的档位，检索规划、写作及自动修订都使用该档位。检索和模型调用都计入该账户。密钥仅保留在当前会话，应用不会将它写入本地存储。
3. 成稿依次展示核心判断、近期变化、关键问题、后续观察。展开任一段的「查看依据」，可核对来源标题、发布日期、支持该段的短摘录及链接。返回首页可以再次打开上次成功生成的文章。
4. 如需更换写作模型，展开「API 设置」并勾选「使用其他模型写作」，单独填写 HTTPS Base URL、模型 ID 和该服务的 Key。模型须支持 OpenAI Chat Completions 及 JSON 输出。网页检索仍使用 DeepSeek Key。主题和选中的材料会发给所选模型。

在根目录运行 `./gradlew :app:assembleDebug` 也可构建。Windows 使用 `.\gradlew.bat :app:assembleDebug`。生成文件位于 `app/build/outputs/apk/debug/app-debug.apk`。最新源码构建成功后，可从 [Build Android demo](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/workflows/build-android.yml) 对应运行的 Artifacts 下载调试包。

## 研报如何生成

- 模型从主题提取检索方向。应用用原主题及最多两个补充查询调用 DeepSeek Search，请求带正文的结果。先查近 90 天，只采用有日期的资料。材料未覆盖两个站点时补查近 365 天，在成稿上显示扩展范围及实际引用日期。
- 应用按网址和标题去重，单一站点最多保留两篇，最多八篇进入写作。模型根据这些材料组织四段正文，目标 450–700 字，解释术语，并说明仍待确认的问题。
- 应用先将检索材料切为带编号的摘录，模型逐段选择支持判断的摘录编号，阅读页按编号从检索材料取出原句。检索仅返回摘要时，界面标明「检索摘要摘录」。程序检查摘录编号、跨站点引用、时效和篇幅，不通过时把草稿和具体原因交给模型修订一次。若仍失败，页面会指出具体段落、实际字数或模型输出异常。引文匹配只能证明摘录存在，结论是否恰当由读者对照原文判断。
- 本版只为新生成的研报提供文字阅读。正文旁的预计收听时长按每分钟约 200 字估算。

官方接口说明见 [模型与计费](https://api-docs.deepseek.com/quick_start/pricing/)、[推理模式](https://api-docs.deepseek.com/guides/thinking_mode/) 和 [Search & Fetch](https://api-docs.deepseek.com/guides/search/)。

## 代码与验证

- `app/src/main/assets/research.js` 负责检索规划、来源筛选、提示词和引文核对。`research-ui.js` 负责输入、进度、成稿与逐段依据。
- `ResearchHttp.java` 通过 Android 原生 HTTPS 发送请求，阅读页从随包资源加载，原文在系统浏览器打开。应用无需自建后端。
- Node.js 18 及以上可运行 `node --test tests/*.test.cjs`。检索与成稿测试使用模拟接口，覆盖正常生成、日期窗口扩展、资料不足、引文失配修订及自定义服务密钥分流。
- 首页「浏览离线样刊」保留 0.1.0 的九篇固定简报、兴趣匹配和待听单。仓库中的 `demo/open-reference-0.1.0.apk` 是这一历史版本，仅供体验离线样刊。
