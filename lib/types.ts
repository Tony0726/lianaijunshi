export type Reply = {
  tone: "推荐版" | "幽默版" | "克制版";
  text: string;
  recommended: boolean;
};

export type Analysis = {
  interpretation: string;
  status: {
    interest: "偏积极" | "中性" | "偏弱" | "明确拒绝";
    atmosphere: string;
    stage: string;
    risk: "低" | "中" | "高";
  };
  strategy: string;
  replies: Reply[];
  recommendationReason: string;
  nextStep: string;
  avoid: string;
  evidenceNote: string;
};

export type AnalysisResponse = {
  analysis: Analysis;
  demo: boolean;
  suggestedContactName?: string;
};

export type HistoryItem = {
  id: string;
  at: string;
  message: string;
  analysis: Analysis;
};

export type Contact = {
  id: string;
  name: string;
  stage: string;
  style: string;
  history: HistoryItem[];
};
