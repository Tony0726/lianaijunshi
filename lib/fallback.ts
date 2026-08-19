import type { Analysis } from "./types";

export function createFallbackAnalysis(message: string): Analysis {
  const text = message.trim();
  const rejection = /(别联系|不要再|不喜欢你|没感觉|不合适|做朋友吧|别找我)/.test(text);
  const tired = /(累|困|忙|加班|先睡|改天)/.test(text);
  const light = /^(哈+|哈哈哈+|笑死|😂+|嗯嗯|好吧)[。！!～~ ]*$/.test(text);

  if (rejection) {
    return {
      interpretation: "这句话包含清楚的拒绝或停止信号。能确认的是对方不希望当前方向继续，不需要从措辞里寻找隐藏转机。",
      status: { interest: "明确拒绝", atmosphere: "需要收线", stage: "边界确认", risk: "高" },
      strategy: "确认听到边界，体面结束，不再解释或争取。",
      replies: [
        { tone: "推荐版", text: "明白了，谢谢你直接告诉我。之后我不会再打扰，祝你顺利。", recommended: true },
        { tone: "幽默版", text: "收到，这题我不加戏了。祝你之后一切顺利。", recommended: false },
        { tone: "克制版", text: "收到，我尊重你的决定。", recommended: false },
      ],
      recommendationReason: "它明确确认边界，也保留了双方体面，没有暗示对方还需要安慰你。",
      nextStep: "发出后停止联系，把注意力转回自己的生活。",
      avoid: "不要追问原因、连续道歉、换账号联系或试图用礼物改变决定。",
      evidenceNote: "判断只依据你本次提供的文字，没有推测对方未表达的动机。",
    };
  }

  if (tired) {
    return {
      interpretation: "对方更像是在表达精力不足，而不是邀请你立刻解决问题。单凭这一句，不能判断她对关系的整体兴趣。",
      status: { interest: "中性", atmosphere: "低电量", stage: "日常了解", risk: "低" },
      strategy: "先承接再降压，给她一个不用硬聊的出口。",
      replies: [
        { tone: "推荐版", text: "听着就挺累的，你先歇会儿，不用硬聊。", recommended: true },
        { tone: "幽默版", text: "今天的电量看来见底了，先充电，明天再营业。", recommended: false },
        { tone: "克制版", text: "好，你先忙，空了再聊。", recommended: false },
      ],
      recommendationReason: "长度和对方的状态匹配，既表达关心，也没有追加问题制造回复压力。",
      nextStep: "发完就收住，等她主动恢复话题；如果第二天有自然素材，再轻松开启一次。",
      avoid: "不要连发“怎么了”“是不是不想理我”，也不要借关心要求即时回应。",
      evidenceNote: "文字缺少语音语气和前后文，本分析保留了不确定性。",
    };
  }

  if (light) {
    return {
      interpretation: "她接住了情绪，但没有提供新信息。可能只是觉得好笑，也可能是在礼貌收尾，仅凭一个表情或“哈哈”无法判断兴趣。",
      status: { interest: "中性", atmosphere: "轻松但缺少延展", stage: "试探了解", risk: "中" },
      strategy: "轻松收住，不用为了延续而连续抛问题。",
      replies: [
        { tone: "推荐版", text: "看来这轮笑点到位了，我先去忙会儿。", recommended: true },
        { tone: "幽默版", text: "只笑不接球，这轮先算我半胜。", recommended: false },
        { tone: "克制版", text: "哈哈，行，那你先忙。", recommended: false },
      ],
      recommendationReason: "它保留轻松感，同时结束单方面救场，让后续主动性变得可观察。",
      nextStep: "今天先停。观察她是否会主动延展，或隔天用具体生活素材重新开启一次。",
      avoid: "不要马上再抛三四个问题，也别把简短回复直接定义为冷淡。",
      evidenceNote: "一个短回复的信息量有限，长期趋势比这一次更有参考价值。",
    };
  }

  return {
    interpretation: "这句话愿意继续交换信息，但还不足以证明明显暧昧。更稳妥的理解是：她给了你一个可以自然承接的话题入口。",
    status: { interest: "偏积极", atmosphere: "自然可聊", stage: "持续了解", risk: "低" },
    strategy: "接住她说的具体内容，轻轻向前推进一步。",
    replies: [
      { tone: "推荐版", text: "可以啊，听起来挺有意思。你最期待哪一部分？", recommended: true },
      { tone: "幽默版", text: "你这么一说，我的好奇心已经被正式调动了。", recommended: false },
      { tone: "克制版", text: "听起来不错，之后跟我讲讲。", recommended: false },
    ],
    recommendationReason: "它回应了对方的内容，也只放了一个容易回答的小问题，不会显得用力过猛。",
    nextStep: "看她是否给出具体细节或反问你。若连续两轮都有延展，再考虑顺着共同兴趣提出低压力邀约。",
    avoid: "不要马上升级暧昧，也不要把一次积极回复当成关系已经确定。",
    evidenceNote: "这是基于有限文字的暂定判断，需要结合后续投入和实际行动校正。",
  };
}
