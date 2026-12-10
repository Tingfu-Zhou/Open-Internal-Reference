# Open Internal Reference · Android Demo 0.4.4

[简体中文](README.md) | **English**

Enter a topic such as “China’s AI compute bottlenecks.” The app uses your DeepSeek API key to search recent sources and write a Chinese-language briefing you can read or listen to in a few minutes. Expand any paragraph to see the supporting excerpts and open the original pages. You can reach the developer on QQ at 3247499719.

## Download for Android 8.0 and later

[Download the Open Internal Reference 0.4.4 APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/raw/refs/heads/main/demo/open-reference-0.4.4.apk)

**Upgrading from 0.4.3** The two APKs have different debug signing certificates, so Android cannot install 0.4.4 over 0.4.3. Back up any briefings, queue, and settings you need before uninstalling the old app.

Version 0.4.4 raises the body limit from 1,000 to 2,000 Chinese characters. A 1,007-character draft can now be saved on the first attempt if the other checks pass. [Build and APK signature verification](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/48583081451)

## How a briefing is produced

The main app includes the follow-up search process from `experiment/iterative-research`.

| Stage | What the app does |
|---|---|
| 1. Plan and search | The model proposes up to two search queries. The app runs them alongside the original topic, requesting up to five results per query from the past 90 days. If fewer than two sites qualify, it searches again with the original topic over the past 365 days. |
| 2. Select sources and excerpts | The app keeps dated sources, removes duplicates by URL and title, and selects at most two articles per site and eight in the first round. It splits the usable page text returned by search into excerpts with stable IDs. When only a usable summary is available, the excerpts are labeled as a search summary. Both the evidence review and the writer receive excerpts through the end of the selected material. |
| 3. Assess evidence and follow up | The model identifies findings with citations and gaps that could change the conclusion. If the evidence is sufficient, drafting begins. Otherwise, the app runs up to two follow-up rounds, each with one targeted query and up to two new sources. It stops when a query repeats, no new sources appear, or it reaches the limit. Existing excerpt IDs stay valid. |
| 4. Draft four sections | The writer receives the excerpts, findings with validated IDs, and unresolved questions. It covers the main judgment, recent developments, the key issue, and what to watch next. It usually writes 450–700 Chinese characters and can use up to 2,000. It explains technical terms, narrows claims where evidence is thin, and identifies limitations in the final section. |
| 5. Validate and revise | The app checks for 1–3 excerpt IDs per paragraph, at least two cited sites, use of recent sources when available, and a body length of 300–2,000 characters. If a check fails, the writer receives the draft and the specific error for one revision. A second failure displays an error. Readers can inspect the excerpts and original pages to assess the conclusions. |
| 6. Save and listen | The app saves the briefing and its sources to the local library. Play it immediately or add it to a queue and drag it into position. Android text-to-speech reads the title and body. Citations are available in the reading view. |

All 19 automated tests passed, including a check for citations at the end of page text and summaries longer than 10,000 characters. Android 15 emulator checks covered restoring both services’ API settings after a force stop, clearing a key when its endpoint changes, deleting credentials, saving briefings, and continuous Chinese narration. [Emulator test run](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/47143999784)

Mock API tests cover early stopping, targeted searches, the two-round limit, stable excerpt IDs, and draft revisions. The same topic can produce different angles as search results and model output vary. Evidence quality on real topics, the value of follow-up searches, cost per briefing, and waiting time are still being evaluated.

## Run the app

1. To build from source, open the repository root in Android Studio, select JDK 17, and install Android SDK Platform 35 and Build Tools 34.0.0. Sync Gradle, then run `app` on Android 8.0 or later.
2. Enter a topic on the home screen. Open **API 设置** (API settings), enter a DeepSeek API key, and tap **生成研报** (Generate briefing). The default model ID is `deepseek-flash`. Choose low, high, or max reasoning effort. The app starts at the recommended max setting and remembers your last choice for planning, evidence review, writing, and revision. Search and model calls are billed to your account. Saving the settings or generating a briefing encrypts the key on the device for reuse. Custom endpoints, model IDs, and keys are saved together. Editing an endpoint clears its key. Tap **清除已存设置** (Clear saved settings) to remove saved credentials. Android Keystore manages the encryption key.
3. Open **查看依据** (View evidence) under any section to see the source title, publication date, excerpt, and link. Tap **朗读本篇** (Read aloud) to hear the title and body using the phone’s Chinese text-to-speech engine.
4. To use another writing model, enable **使用其他模型写作** (Use another writing model) in API settings. Enter its HTTPS base URL, model ID, and API key. The service must support OpenAI Chat Completions and JSON output. Web search still uses your DeepSeek key. The selected writing service receives the topic and selected material.

For a command-line build, run `./gradlew :app:assembleDebug` from the repository root, or `.\gradlew.bat :app:assembleDebug` on Windows. The APK is written to `app/build/outputs/apk/debug/app-debug.apk`. Successful workflow runs also provide debug APKs under **Artifacts**. [Build Android demo](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/workflows/build-android.yml)

## Library and listening queue

- Generated briefings and their evidence are saved on the device. In **研报库** (Library), you can reread a briefing, queue it, or delete it. You can cancel before confirming deletion. Confirming also removes the briefing from the queue.
- Tap **加入待听** (Add to queue) in a briefing or the library, then open **待听单** (Listening queue). Drag an item by its left handle and release to save the order. With the handle focused, you can also use the up and down arrow keys.
- Tap **连续收听** (Play continuously) to play the queue in order. Playback supports the lock screen, pause, resume, and skip. Reordering affects upcoming items. Removing the current item advances to the next one.
- When upgrading from 0.2.x with a matching app signature, the last generated briefing moves into the library automatically. Briefings overwritten by subsequent generations in older versions cannot be recovered. Uninstalling the app clears local data.

<a id="apk-migration"></a>
### Preserve the last briefing when debug APK signatures differ

The 0.2.1 and 0.3.0 APKs built by GitHub Actions used different debug signatures. To keep the last briefing from the old app, back it up before switching versions. These steps apply to test builds with WebView debugging enabled.

1. Enable USB debugging on the phone, connect it to your computer, and open the old app’s home screen. In desktop Chrome, open `chrome://inspect/#devices` and select **inspect** under the 择题内参 WebView. Run the following in the console to copy the briefing as JSON. Save the clipboard contents to a text file and confirm it contains the title, body, and sources before replacing the old app.

   ```js
   const previous = localStorage.getItem("ref.generated.v1");
   if (!previous || !JSON.parse(previous).title) throw new Error("No saved briefing found");
   copy(previous);
   ```

2. Inspect the new app’s home screen the same way. In the console, type `const restored = `, paste the full saved JSON after the equals sign, and press Enter. Then run the following and check the title and evidence in the library.

   ```js
   await saveGenerated(restored); show({ screen: "library" });
   ```

DeepSeek API documentation covers [models and pricing](https://api-docs.deepseek.com/quick_start/pricing/), [thinking mode](https://api-docs.deepseek.com/guides/thinking_mode/), and [Search & Fetch](https://api-docs.deepseek.com/guides/search/).

## Code and tests

- `app/src/main/assets/research.js` handles query planning, source selection, prompts, and citation checks. `research-ui.js` handles input, progress, briefing display, and evidence for each paragraph.
- `ResearchHttp.java` sends requests over Android’s native HTTPS stack. The reading view loads bundled assets, and source links open in the system browser. No self-hosted backend is required.
- With Node.js 18 or later, run `node --test tests/*.test.cjs`. Mock services exercise generation, widening the date range, insufficient evidence, revision after a citation mismatch, and routing keys to the correct provider.
- The home screen includes one offline sample about how closely open models match closed models on real coding problems. The repository also retains the historical `demo/open-reference-0.1.0.apk`.
- `library.js` stores briefings and queue order in IndexedDB. Android emulator tests cover migration, automatic archiving, drag-to-reorder, continuous playback, and deletion.
