// 摘录采用原文。论文日期为首次公开日期，榜单日期为该组结果的发布日期。
const catalog = {
  "topics": [
    {
      "id": "open",
      "name": "开源 AI",
      "keywords": [
        "开源",
        "ai",
        "人工智能",
        "大模型",
        "llm",
        "模型",
        "deepseek",
        "本地部署",
        "open source",
        "open-source",
        "编程",
        "代码",
        "显存",
        "推理服务"
      ]
    },
    {
      "id": "knowledge",
      "name": "知识库检索",
      "keywords": [
        "知识库",
        "检索",
        "文档",
        "资料",
        "rag",
        "问答",
        "长文本",
        "长上下文",
        "引用",
        "溯源",
        "幻觉",
        "搜索"
      ]
    },
    {
      "id": "energy",
      "name": "光伏与储能",
      "keywords": [
        "光伏",
        "储能",
        "电池",
        "能源",
        "电网",
        "电力",
        "太阳能",
        "新能源",
        "风电",
        "用电",
        "发电",
        "solar",
        "battery"
      ]
    }
  ],
  "sources": {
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
    },
    "moe": {
      "publisher": "DeepSeek-AI",
      "title": "DeepSeek-V2 技术报告",
      "date": "2024-05-07",
      "url": "https://arxiv.org/abs/2405.04434",
      "quote": "It comprises 236B total parameters, of which 21B are activated for each token"
    },
    "cache": {
      "publisher": "Kwon 等",
      "title": "Efficient Memory Management for Large Language Model Serving with PagedAttention",
      "date": "2023-09-12",
      "url": "https://arxiv.org/abs/2309.06180",
      "quote": "the key-value cache (KV cache) memory for each request is huge and grows and shrinks dynamically"
    },
    "middle": {
      "publisher": "Liu 等",
      "title": "Lost in the Middle: How Language Models Use Long Contexts",
      "date": "2023-07-06",
      "url": "https://arxiv.org/abs/2307.03172",
      "quote": "performance is often highest when relevant information occurs at the beginning or end of the input context"
    },
    "ruler": {
      "publisher": "Hsieh 等",
      "title": "RULER: What's the Real Context Size of Your Long-Context Language Models?",
      "date": "2024-04-09",
      "url": "https://arxiv.org/abs/2404.06654",
      "quote": "RULER introduces new task categories multi-hop tracing and aggregation to test behaviors beyond searching from context"
    },
    "rag": {
      "publisher": "Lewis 等",
      "title": "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
      "date": "2020-05-22",
      "url": "https://arxiv.org/abs/2005.11401",
      "quote": "a dense vector index of Wikipedia, accessed with a pre-trained neural retriever"
    },
    "cite": {
      "publisher": "Gao 等",
      "title": "Enabling Large Language Models to Generate Text with Citations",
      "date": "2023-05-24",
      "url": "https://arxiv.org/abs/2305.14627",
      "quote": "on the ELI5 dataset, even the best models lack complete citation support 50% of the time"
    },
    "renewable": {
      "publisher": "国际能源署（IEA）",
      "title": "Renewables 2023 · Executive summary",
      "date": "2024-01-11",
      "url": "https://www.iea.org/reports/renewables-2023/executive-summary",
      "quote": "Globally, solar PV alone accounted for three-quarters of renewable capacity additions worldwide."
    },
    "grid": {
      "publisher": "国际能源署（IEA）",
      "title": "Integrating Solar and Wind · Executive summary",
      "date": "2024-09-18",
      "url": "https://www.iea.org/reports/integrating-solar-and-wind/executive-summary",
      "quote": "by leveraging dispatchable generation, grid enhancements, increased storage and demand response"
    },
    "hours": {
      "publisher": "国际能源署（IEA）",
      "title": "Batteries and Secure Energy Transitions · Executive summary",
      "date": "2024-04-25",
      "url": "https://www.iea.org/reports/batteries-and-secure-energy-transitions/executive-summary",
      "quote": "short-term flexibility for periods of 1-8 hours continuously"
    },
    "ev": {
      "publisher": "国际能源署（IEA）",
      "title": "Batteries and Secure Energy Transitions · Executive summary",
      "date": "2024-04-25",
      "url": "https://www.iea.org/reports/batteries-and-secure-energy-transitions/executive-summary",
      "quote": "the vast majority of batteries used in the energy sector"
    }
  },
  "briefs": [
    {
      "id": "code-gap",
      "topic": "open",
      "focus": "工程评测",
      "keys": [
        "代码",
        "编程",
        "工程",
        "闭源",
        "修复",
        "开发",
        "coding"
      ],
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
    },
    {
      "id": "moe-memory",
      "topic": "open",
      "focus": "本地部署",
      "keys": [
        "显存",
        "硬件",
        "部署",
        "参数",
        "moe",
        "deepseek",
        "买卡",
        "服务器"
      ],
      "title": "每次只用一小部分参数，为什么整台机器还要这么多显存？",
      "why": "看懂“总参数”和“激活参数”，才能判断硬件报价究竟覆盖了哪部分需求。",
      "answer": "把模型想成一本分科手册。每生成一个词，只会翻到其中几章，但下一次可能翻到别的章。估算完整模型的存储需求，要看整本手册；估算一次推理的工作量，才看当次翻了多少。",
      "claims": [
        {
          "text": "DeepSeek-V2 报告列出 2360 亿个总参数，每生成一个词元会激活其中约 210 亿个。参数是学到的数值，词元是模型处理的一小段文字。",
          "ref": "moe"
        },
        {
          "text": "服务多条对话时，还需要保存每个请求的中间计算结果。这部分缓存会随请求进度改变大小。",
          "ref": "cache"
        }
      ],
      "inference": "向供应商询价时，把模型权重的存储、最长对话、同时在线的用户数分开写。只看到激活参数，很难据此判断一台服务器是否够用。",
      "refs": [
        "moe",
        "cache"
      ],
      "limit": "具体显存取决于数值精度、缓存方式和权重放在哪里。这里用 V2 解释机制，无法直接换算其他型号需要几张卡。"
    },
    {
      "id": "throughput",
      "topic": "open",
      "focus": "服务体验",
      "keys": [
        "并发",
        "吞吐",
        "速度",
        "上线",
        "延迟",
        "推理",
        "多用户",
        "服务"
      ],
      "title": "自己用起来很快的模型，为什么同事一加入就慢了？",
      "why": "单人演示很顺畅，未必能说明整个团队在上班高峰也能顺畅使用。",
      "answer": "多人聊天时，服务器要同时保留多段对话的计算结果。能把几个请求合在一起处理，会影响每分钟总共能答多少；某一个人等多久，还与排队和回答长度有关。",
      "claims": [
        {
          "text": "PagedAttention 论文指出，高吞吐需要把多个请求一起处理。每条对话的缓存大小不断变化，分配不当会留下难以利用的空隙。",
          "ref": "cache"
        },
        {
          "text": "同一篇论文在所测配置和相近延迟下，报告 vLLM 的吞吐量是对照系统的 2 至 4 倍。这个倍数对应论文里的具体实验。",
          "ref": "cache"
        }
      ],
      "inference": "试用时让几位同事同时提交长短不同的问题，分别记下首字出现的时间和所有回答完成的时间。两项指标分别对应等待感和整体处理能力。",
      "refs": [
        "cache"
      ],
      "limit": "并发变慢也可能来自输入过长或其他共享资源。论文里的倍数不能直接用于预测某台设备的速度。"
    },
    {
      "id": "long-context",
      "topic": "knowledge",
      "focus": "材料位置",
      "keys": [
        "长上下文",
        "长文本",
        "长文档",
        "长文",
        "上下文",
        "百万",
        "位置"
      ],
      "title": "资料全塞进去了，模型为什么还会漏掉中间那一条？",
      "why": "如果你想让助手审阅长报告，一处被忽略的限制条件就可能改变结论。",
      "answer": "能放入一篇长报告，只说明输入容得下。实验发现，一些模型对开头和结尾的信息更敏感。审阅时可以先找出相关段落，再要求模型用这些段落回答。",
      "claims": [
        {
          "text": "研究者把同一条关键信息移到材料的不同位置。在多文档问答等测试里，信息位于首尾时，模型的表现往往更好。",
          "ref": "middle"
        },
        {
          "text": "RULER 评测把简单查找扩展到多步追踪和汇总。例如，找到两个数字之后，还要判断它们对应的是不是同一年。后一例是对任务类型的说明。",
          "ref": "ruler"
        }
      ],
      "inference": "用你自己的报告做个小实验，把同一个限制条件分别放在前、中、后三处，再问相同的问题。这比单看模型标称能容纳多少字更贴近使用场景。",
      "refs": [
        "middle",
        "ruler"
      ],
      "limit": "实验中的模型、文档和提问方式都有范围。你使用的模型是否漏读，需要用有标准答案的材料验证。"
    },
    {
      "id": "rag-miss",
      "topic": "knowledge",
      "focus": "检索质量",
      "keys": [
        "检索",
        "知识库",
        "rag",
        "搜不到",
        "召回",
        "搜索",
        "找不到"
      ],
      "title": "知识库答错了，先查模型，还是先查它找到了哪几段？",
      "why": "定位错误发生在哪一步，能帮你判断下一笔预算该花在整理文档还是更换模型上。",
      "answer": "先打开回答时实际取回的那几段材料。答案根本没被取回，优先查检索；正确依据已经摆在眼前，再查模型有没有读对版本、例外条件和适用范围。",
      "claims": [
        {
          "text": "最初的 RAG 研究把两件事接在一起：先用检索器从维基百科索引中找材料，再让模型结合材料生成答案。",
          "ref": "rag"
        },
        {
          "text": "长上下文实验发现，相关材料确实在输入中，模型也可能因它出现的位置不同而答错。",
          "ref": "middle"
        }
      ],
      "inference": "例如员工问报销上限，先检查取回的段落是否包含本年度制度和适用部门。若命中的是去年的版本，先修正文档版本和检索条件，再考虑调整提示语。",
      "refs": [
        "rag",
        "middle"
      ],
      "limit": "这个排查顺序只能缩小范围。遇到新旧制度相互冲突，还需要知道哪份文件具有解释权。"
    },
    {
      "id": "citation",
      "topic": "knowledge",
      "focus": "引用核查",
      "keys": [
        "引用",
        "证据",
        "来源",
        "溯源",
        "幻觉",
        "核对",
        "事实"
      ],
      "title": "答案末尾挂着来源，为什么关键数字还是可能没依据？",
      "why": "要把知识库回答发给同事时，你需要知道哪一句能直接引用，哪一句还得自己核对。",
      "answer": "打开引用，逐项对照正文里的对象、数字、日期和条件。原文只说“总体增加”，就支撑不了“某地区增加一倍”。一条链接可以指对文章，同时漏掉句子里最重要的限定。",
      "claims": [
        {
          "text": "ALCE 研究专门把引文质量纳入评测。在其中一个长答案数据集 ELI5 上，表现最好的受测模型也有一半的情况没有完整的引文支撑。",
          "ref": "cite"
        }
      ],
      "inference": "检查时把一句话拆成几个最小判断。来源能支持的部分保留为事实，额外推出来的部分单独标明。本文开头的地区例子说明了这种核对方法。",
      "refs": [
        "cite"
      ],
      "limit": "50% 是该论文在特定数据集和当时模型上的观察。它不能用来估计任意一篇新回答出错的概率。"
    },
    {
      "id": "solar-output",
      "topic": "energy",
      "focus": "电网消纳",
      "keys": [
        "光伏",
        "太阳能",
        "装机",
        "发电",
        "消纳",
        "弃光"
      ],
      "title": "屋顶的光伏装得更多，为什么用到的绿电未必同比增加？",
      "why": "读到装机增长的新闻时，这能帮你判断报道里的数字离实际用电还有多远。",
      "answer": "装机统计的是设备能提供多大的发电功率。真正送到用户手里的电量，还取决于日照、线路和同一时刻有多少用电需求。午间发得最多，也可能恰好用不完。",
      "claims": [
        {
          "text": "国际能源署统计，2023 年全球新增可再生能源装机中，大约四分之三来自光伏。这里的分母是新增装机。",
          "ref": "renewable"
        },
        {
          "text": "国际能源署的并网报告列出了电网改造、储能和调整用电时间等手段，应对风光发电随天气波动。",
          "ref": "grid"
        }
      ],
      "inference": "看一个地区的光伏发展，除了问新装了多少，还可以追问实际发了多少、多少因电网或需求限制而没能利用。三项数据回答的是三个问题。",
      "refs": [
        "renewable",
        "grid"
      ],
      "limit": "这两份全球报告无法给出某座城市的弃光比例。要做本地判断，需要当地发电和并网数据。"
    },
    {
      "id": "battery-hours",
      "topic": "energy",
      "focus": "储能时长",
      "keys": [
        "储能",
        "电池",
        "时长",
        "停电",
        "小时",
        "功率",
        "容量"
      ],
      "title": "同样写着“100 兆瓦”的储能站，到底能供多久？",
      "why": "读储能项目公告时，只看兆瓦就比较规模，可能把一小时和四小时的项目看成同一种。",
      "answer": "兆瓦表示某一刻能输出多大功率。还要知道能存多少兆瓦时，才能估算持续多久。举例说，100 兆瓦时的可用电量按 100 兆瓦输出，理想情况下能用一小时。",
      "claims": [
        {
          "text": "国际能源署把电池描述为适合连续约一到八小时的短时调节手段。例如可以把午间多余的电移到晚高峰。",
          "ref": "hours"
        }
      ],
      "inference": "比较两个项目时，把功率、可用电量和承诺放电时长放在同一行。一个项目适不适合晚高峰，要看高峰缺口会持续几个小时。",
      "refs": [
        "hours"
      ],
      "limit": "一小时是理想计算。若公告只披露额定电量，实际可交付时长还取决于可用比例、损耗和运行条件。"
    },
    {
      "id": "battery-demand",
      "topic": "energy",
      "focus": "需求口径",
      "keys": [
        "电动车",
        "汽车",
        "电池市场",
        "需求",
        "销量",
        "动力电池",
        "电池"
      ],
      "title": "电池卖得好，就代表电网储能也在同样增长吗？",
      "why": "同一条产业新闻，可能把车上用的电池和电网用的电池写进了同一个增长数字。",
      "answer": "两种需求得分开读。新车装上一块动力电池，和电站多了一套晚高峰放电设备，解决的是不同问题。即使两者都在增长，各自的增速和统计单位也可能不同。",
      "claims": [
        {
          "text": "国际能源署在 2024 年的报告中指出，2023 年电动车电池部署量增长 40%，电动车用电池占当年能源领域电池使用的大部分。",
          "ref": "ev"
        },
        {
          "text": "同一报告把电力系统电池作为短时调节资源单独讨论。问它能补多大的供电缺口，还需要知道放电功率和时长。",
          "ref": "hours"
        }
      ],
      "inference": "读“电池需求增长”时先圈出用途和单位，再比较同一用途的连续年份。总量能说明行业扩张，拆开后才能判断是买车还是电网建设带动。",
      "refs": [
        "ev",
        "hours"
      ],
      "limit": "这里引用的是 2023 年的全球情况。某个厂商的订单构成和今年的市场占比都需要新的数据。"
    }
  ]
};
