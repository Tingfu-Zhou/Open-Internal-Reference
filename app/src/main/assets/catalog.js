// 离线样刊与可核对的来源。
const sample = {
  "id": "code-gap",
  "focus": "工程评测",
  "title": "开源模型修真实的代码问题，离闭源模型有多远？",
  "why": "如果你正考虑把编码助手搬到本地，一次同场对比能帮你决定先用哪些任务试水。",
  "answer": "在一组历史对照中，DeepSeek V3.2 和 Claude Opus 4.5 修复问题的比例相差 6.8 个百分点。这个差值只适用于这两款模型和这套测试。团队实际会少修多少个问题，还得看自己交给它们什么活。",
  "claims": [
    {
      "text": "2026 年 2 月 17 日的两条记录用了相同版本的工具，让模型修改代码并运行命令。Claude 解决了 76.8% 的问题，DeepSeek 解决了 70.0%。",
      "ref": "board"
    },
    {
      "text": "这套题也有误差。OpenAI 复查了一批模型常做错的题，发现有的测试会把功能正确的修复判错；部分公开解法还可能已经出现在训练材料里。",
      "ref": "audit"
    }
  ],
  "inference": "准备引入编码助手的团队，可以取最近一批未公开的小缺陷，在同一时间预算下让两个模型分别修一次，再由工程师盲审。这样能得到与自己项目有关的差距。",
  "refs": [
    "board",
    "audit"
  ],
  "limit": "榜单记录的是公开代码库上的通过率。它没有衡量你们项目的维护成本，也没有给出所有开源与闭源模型之间的固定差距。"
};
const sampleSources = {
  "board": {
    "publisher": "SWE-bench 项目组",
    "title": "SWE-bench Verified · mini-SWE-agent 榜单",
    "date": "2026-02-17",
    "url": "https://www.swebench.com/verified",
    "quote": "Claude 4.5 Opus high",
    "location": "选择 mini-SWE-agent，查看 2026-02-17 的两条 high 记录，版本均为 2.0.0。",
    "table": [
      [
        "模型",
        "解决率"
      ],
      [
        "Claude 4.5 Opus high",
        "76.80%"
      ],
      [
        "DeepSeek V3.2 high",
        "70.00%"
      ]
    ]
  },
  "audit": {
    "publisher": "OpenAI",
    "title": "Why SWE-bench Verified no longer measures frontier coding capabilities",
    "date": "2026-02-23",
    "url": "https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/",
    "quote": "Tests reject correct solutions"
  }
};
