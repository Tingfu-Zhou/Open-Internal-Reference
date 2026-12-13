# Open Internal Reference · Deep Research 0.6.0-deep

[简体中文](README.md) | **English** | [Main version](https://github.com/Tingfu-Zhou/Open-Internal-Reference/tree/main)

Generate a Chinese briefing you can listen to and verify against its sources. This branch tests whether investigating again after a counterexample changes the final judgment. Version 0.5.0 on main drafts the briefing after one search for contrary evidence. This experiment reassesses the evidence after every challenge, can repeat the research cycle, and synthesizes the findings in a separate call before drafting. The final review covers individual claims.

## Android 8.0+ download

**[Download the Deep Research APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/raw/refs/heads/experiment/deep-research/demo/open-reference-0.6.0-deep.apk)**

The debug build on `experiment/deep-research` uses the app ID `tech.openreference.app.deep` and the name **择题内参·深研**. It installs alongside the main and 0.5.0 preview apps. Each has separate settings, briefings and playback queues. Enter your key in the new app. Uninstalling this app erases its local data.

[Source for this APK](https://github.com/Tingfu-Zhou/Open-Internal-Reference/tree/c472380921fcfd2ddf972711a3a122adb79b4250) · [Build and signature check](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/49145419084) · [Android 15 emulator test](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/runs/49145419179)

SHA-256 `f39700656c7e2958363072f6280737a03f14c17d07b4e829f1a189063a57e7a1`

The default is **DeepSeek V4.1 Flash** (`deepseek-flash`) with thinking enabled and **max** effort. The selected effort applies across DeepSeek reasoning calls. Search, Fetch and model requests use your API account.

## How a briefing is produced

```mermaid
flowchart TD
    A[Topic and recent search] --> B[Rank questions and select sources]
    B --> C[Read original material]
    C --> D[Form a preliminary view]
    D --> E[Challenge it and look for counterevidence]
    E --> F{Enough evidence?}
    F -->|Yes| G[Synthesize findings and limits]
    F -->|No| H{New query and budget?}
    H -->|Yes| I[Run targeted search]
    I -->|New sources| C
    I -->|No new sources| J[Narrow or withhold judgment]
    H -->|No| J
    J --> G
    G --> K[Draft four sections]
    K --> L[Review claims and citations]
    L -->|Pass| M[Archive and narrate]
    L -->|Can revise| N[Apply targeted corrections]
    N --> L
    L -->|Limit reached| O[Report an error without saving]
```

### 1. Select a question and read the evidence

- Search the topic and up to three complementary queries for recent news, primary sources and independent checks. Request ten results per query over 90 days. If fewer than two sites qualify, repeat the original query over 365 days. Require dated usable text, rank by relevance, authority and text availability, deduplicate URLs and titles, and keep at most two pages per host and 32 candidates overall.
- The model sees a catalog with previews of up to 650 characters. It ranks 3–5 questions for broad topics by impact, timeliness, new information, relevance and verifiability. Each needs a rationale and 1–3 valid catalog IDs. The first question guides research. Direct mode preserves the exact input for specific or multi-part questions or sparse evidence.
- Read up to eight initial sources, prioritizing the chosen question’s references and the model’s recommended material. Search the past year for primary evidence on the selected question. Try Fetch for up to four summary-only pages per briefing. Unavailable bodies remain labeled as search summaries. Catalog IDs are temporary. The full available text of selected pages is split into stable excerpts of up to 180 characters each, such as `S2.3`. Additional searches append up to two sources each.

### 2. Reassess after every challenge

| Step | Decision |
|---|---|
| Preliminary view | Record up to three findings with valid excerpts. Always proceed to a challenge, even when the initial assessment looks sufficient. |
| Challenge | Identify a strong counterexample, alternative explanation or measurement problem. Specify a test and search the past year once with a fresh query. A lack of new evidence does not confirm the initial view. |
| Reassess | A separate call considers the updated evidence. A ready verdict requires 2–6 excerpt IDs covering two or more sites and at least one page with body text. The model still needs to check whether articles share the same underlying source. |
| Follow up | Allow up to two targeted follow-ups. New material starts another reading, challenge and reassessment cycle. Stop on a missing or repeated query, unchanged results or exhausted budget. |
| Synthesize | Weigh findings and counterevidence, state uncertainty and identify a future test. Retain, narrow, reverse or withhold the preliminary judgment. An unresolved gap permits only narrowing or withholding. Fewer than two sites after research stops generation. |

### 3. Write, check and save

1. Write a main judgment, recent changes, the central issue and what to watch. Usually 450–700 Chinese characters. Explain meaningful counterevidence, limitations and what would change the conclusion.
2. Validate 300–2,000 characters, 1–3 existing excerpt IDs per section, two or more cited sites, and a citation from the last 90 days when available.
3. Number the title and sentences. A separate call splits them into claims marked as supported, inference, needs correction or no factual claim. Every unit must be covered. Supported statements and inferences must cite excerpts from their own section. The title may draw from the full set of cited excerpts. Check scope, counterevidence and caveats as well.
4. Merge only the fields affected by the review. An off-topic draft may require a full rewrite. Recheck the entire draft after each revision. Allow one format repair and at most two revisions in total. Unresolved errors prevent archiving.
5. Save the final briefing, evidence, research history and checks locally. Expand **选题与研究过程** for each cycle, stop reason and request counts. **查看依据** shows claim checks alongside cited excerpts. Android TTS reads only the title and body.

## Limits and iteration

- Up to 11 searches, four Fetch calls and 20 selected pages in total. One to three research cycles normally take 8, 11 or 14 model calls before retries and revisions. The maximum is 29. Long sources can raise cost and latency.
- Invalid planning falls back to the original query. Invalid preliminary findings leave an explicit gap. Selection, challenge, reassessment, synthesis and audit each permit one retry per malformed response, then stop. The same model can repeat an error across stages. Check important claims against original sources.
- In [research.js](app/src/main/assets/research.js), change `budget` for caps, `focusPrompt` and `readingList` for selection, `reviewPrompt`, `challengePrompt` and `parseAssessment` for research, `synthesisPrompt` and `writer` for writing, and `auditUnits` and `parseAudit` for verification. [research-ui.js](app/src/main/assets/research-ui.js) renders the research history and evidence.
- Compare the two versions on the same topics and effort. Track useful questions, missed counterevidence, unsupported claims, listening experience, elapsed time and actual billing. The [mock tests](tests/research.test.cjs) verify control flow and reference integrity. They do not measure real-world research quality.

## Run the app

1. To build from source, open the repository root in Android Studio, select JDK 17, and install Android SDK Platform 35 and Build Tools 34.0.0. Sync Gradle, then run `app` on Android 8.0 or later.
2. Enter a topic on the home screen. Open **API 设置** (API settings), enter a DeepSeek API key, and tap **生成研报** (Generate briefing). The default model ID is `deepseek-flash`. Choose low, high, or max reasoning effort. The app starts at the recommended max setting and remembers your last choice for all DeepSeek reasoning steps. Search and model calls are billed to your account. Saving the settings or generating a briefing encrypts the key on the device for reuse. Custom endpoints, model IDs, and keys are saved together. Editing an endpoint clears its key. Tap **清除已存设置** (Clear saved settings) to remove saved credentials. Android Keystore manages the encryption key.
3. Open **查看依据** (View evidence) under any section to see the source title, publication date, excerpt, and link. Tap **朗读本篇** (Read aloud) to hear the title and body using the phone’s Chinese text-to-speech engine.
4. To use another writing model, enable **使用其他模型写作** (Use another writing model) in API settings. Enter its HTTPS base URL, model ID, and API key. The service must support OpenAI Chat Completions and JSON output. Search and Fetch still use your DeepSeek key. The selected provider handles all model stages and receives the topic, previews, selected material and drafts.

For a command-line build, run `./gradlew :app:assembleDebug` from the repository root, or `.\gradlew.bat :app:assembleDebug` on Windows. The APK is written to `app/build/outputs/apk/debug/app-debug.apk`. Select this branch for local builds or download its debug APK under **Artifacts** in the corresponding run. [Build Android demo](https://github.com/Tingfu-Zhou/Open-Internal-Reference/actions/workflows/build-android.yml)

## Library and listening queue

- Generated briefings and their evidence are saved on the device. In **研报库** (Library), you can reread a briefing, queue it, or delete it. You can cancel before confirming deletion. Confirming also removes the briefing from the queue.
- Tap **加入待听** (Add to queue) in a briefing or the library, then open **待听单** (Listening queue). Drag an item by its left handle and release to save the order. With the handle focused, you can also use the up and down arrow keys.
- Tap **连续收听** (Play continuously) to play the queue in order. Playback supports the lock screen, pause, resume, and skip. Reordering affects upcoming items. Removing the current item advances to the next one.

DeepSeek API documentation covers [models and pricing](https://api-docs.deepseek.com/quick_start/pricing/), [thinking mode](https://api-docs.deepseek.com/guides/thinking_mode/), and [Search & Fetch](https://api-docs.deepseek.com/guides/search/).

## Code and tests

- `app/src/main/assets/research.js` handles query planning, source selection, prompts, and citation checks. `research-ui.js` handles input, progress, briefing display, and evidence for each paragraph.
- `ResearchHttp.java` sends requests over Android’s native HTTPS stack. The reading view loads bundled assets, and source links open in the system browser. No self-hosted backend is required.
- With Node.js 18 or later, run `node --test tests/*.test.cjs`. Mock services exercise generation, widening the date range, insufficient evidence, revision after a citation mismatch, and routing keys to the correct provider.
- The home screen includes one offline sample about how closely open models match closed models on real coding problems. The repository also retains the historical `demo/open-reference-0.1.0.apk`.
- `library.js` stores briefings and queue order in IndexedDB. Android emulator tests cover migration, automatic archiving, drag-to-reorder, continuous playback, and deletion.

Developer contact · QQ 3247499719
