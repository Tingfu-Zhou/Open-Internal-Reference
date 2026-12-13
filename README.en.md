# Open Internal Reference · Android Demo 0.5.0

[简体中文](README.md) | **English**

Enter a topic such as “China’s AI compute bottlenecks.” The app uses your DeepSeek API key to search recent sources and write a Chinese-language briefing you can read or listen to in a few minutes. Expand any paragraph to see the supporting excerpts and open the original pages. You can reach the developer on QQ at 3247499719.

## Download for Android 8.0 and later

[Download the Open Internal Reference 0.5.0 APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/raw/refs/heads/main/demo/open-reference-0.5.0.apk)

**Upgrading from 0.4.4** The debug certificates differ, so you cannot install this APK over 0.4.4. To keep the old version, [download the 0.5.0 side-by-side preview APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/raw/refs/heads/main/demo/open-reference-0.5.0-preview.apk). It has the same features but separate data and settings. Enter your key again in the preview. Uninstalling erases local briefings, queue and settings. Save anything you need first.

[Build and signature verification](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/49143214648) · [Android 15 emulator test](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/49143214674) · Main APK SHA-256 `a1fbb22c73fceb6ab3bf6800e3df4850cca37c393eaa755a0a24560f6e4d8c89`

## How 0.5.0 produces a briefing

The default model is DeepSeek V4.1 Flash (`deepseek-flash`) with thinking enabled and `max` effort. The app remembers manual effort changes. Expand **选题与质疑** in the reader to inspect the selected question, alternatives, rationale, challenge, test and search outcome. These notes stay out of narration.

| Stage | What happens |
|---|---|
| 1. Search and select sources | Search the original topic and up to two planned queries over 90 days, five results per query. If fewer than two sites qualify, retry the original topic over 365 days. Require dates, deduplicate URLs and titles, keep at most two pages per host and eight initially. Split the returned text into stable excerpt IDs. Label summary-only results. |
| 2. Choose the question | For broad topics, the model ranks 3–5 distinct questions by impact, timeliness, new information, relevance and verifiability. Each needs a rationale and 1–3 valid excerpt IDs. The first question guides research. For specific requests or sparse evidence, direct mode retains the original wording. One optional search can add two sources. |
| 3. Establish a preliminary view | Assess the selected question alongside the original request. Record up to three cited findings. If a missing fact could change the answer, allow two targeted rounds, each adding at most two sources. Stop on readiness, repetition, no new material or budget exhaustion. Keep open gaps. |
| 4. Test the preliminary view | Even after a ready verdict, a separate call proposes the strongest objection or alternative explanation and a test that could change the conclusion. Search once over 365 days for independent evidence, adding up to two sources. Skip repeated queries. Finding no new material does not confirm the original view. |
| 5. Write for listening | Weigh all evidence and retain, narrow, reverse or withhold judgment. Answer the question, describe recent changes, address the objection, and identify what would change the assessment. Usually 450–700 Chinese characters, up to 2,000. |
| 6. Check and revise | Code checks 300–2,000 characters, 1–3 valid excerpt references per section, at least two cited sites and a recent citation when available. A fresh model call reviews scope, all four sections and the treatment of counterevidence. A failed check permits one revision with specific feedback. Check again before saving. |
| 7. Save and listen | Archive the briefing, cited excerpts and research notes locally. Android TTS reads the title and four sections, individually or in queue order. Older briefings still open without notes. |

### Tuning and evaluation

- [research.js](app/src/main/assets/research.js) contains the prompts. Adjust `focusPrompt` and `parseFocus` for topic selection, `reviewPrompt` and `maxFollowUps` for gaps, `challengePrompt` and `extend` for counterevidence, and `writer`, `checkReport` and `auditPrompt` for drafting and review.
- The shortest successful path uses six model calls. Up to eight search requests can supply at most 16 selected sources. Malformed selection, challenge or audit output gets one retry per stage invocation. A second failure stops generation. A malformed preliminary review leaves an explicit gap. Extra calls can increase latency and cost.
- Run `node --test tests/*.test.cjs` with Node.js 18+. Mock tests verify control flow and citation IDs. The same model can miss errors during review. For a real comparison, run identical topics on both versions, inspect the original sources and track useful questions, unsupported claims, missed counterexamples, latency and cost.

## Run the app

1. To build from source, open the repository root in Android Studio, select JDK 17, and install Android SDK Platform 35 and Build Tools 34.0.0. Sync Gradle, then run `app` on Android 8.0 or later.
2. Enter a topic on the home screen. Open **API 设置** (API settings), enter a DeepSeek API key, and tap **生成研报** (Generate briefing). The default model ID is `deepseek-flash`. Choose low, high, or max reasoning effort. The app starts at the recommended max setting and remembers your last choice for all DeepSeek reasoning steps. Search and model calls are billed to your account. Saving the settings or generating a briefing encrypts the key on the device for reuse. Custom endpoints, model IDs, and keys are saved together. Editing an endpoint clears its key. Tap **清除已存设置** (Clear saved settings) to remove saved credentials. Android Keystore manages the encryption key.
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
