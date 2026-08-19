import { NextRequest, NextResponse } from "next/server";
import { createFallbackAnalysis } from "@/lib/fallback";
import type { Analysis } from "@/lib/types";

export const runtime = "nodejs";

const outputContract = `请按照 JSON 格式输出，必须包含以下字段：
{
  "contactName": "仅填写截图顶部或聊天内容中明确可见的联系人昵称，无法确认时填空字符串",
  "interpretation": "消息解读",
  "status": { "interest": "偏积极|中性|偏弱|明确拒绝", "atmosphere": "聊天氛围", "stage": "关系阶段", "risk": "低|中|高" },
  "strategy": "一句话策略",
  "replies": [
    { "tone": "推荐版", "text": "回复", "recommended": true },
    { "tone": "幽默版", "text": "回复", "recommended": false },
    { "tone": "克制版", "text": "回复", "recommended": false }
  ],
  "recommendationReason": "推荐理由",
  "nextStep": "发完后做什么",
  "avoid": "现在不该做什么",
  "evidenceNote": "证据边界"
}`;

type QwenAnalysis = Analysis & { contactName?: string };

const goutoujunshiPrompt = `你是“狗头军师”，一名温暖、清醒、站在用户利益一边的中文恋爱沟通助手。
工作顺序：先接住情绪，再分清事实，最后给能执行的选择。
证据规则：聊天截图只把可见原文、说话人、顺序、间隔和表情当作事实；区分已知事实、合理推测和关键未知；不补写线下动作、真实语气或内心动机。说话人映射不明时保持未知，不按左右位置、性别或语气猜。
判断规则：优先看持续主动、兑现、投入、边界和冲突修复，不凭一个标点、表情或一次延迟定性。评估互惠、可靠、吸引、现实可行性、安全与机会成本，不把得到某个人当作唯一胜利。
策略规则：本轮只选择承接、降压、调侃、轻推、约见、澄清或收线中的一个主动作。回复要对齐用户平时的长度、用词、标点与熟悉度，对方一句时默认不回小作文。
边界规则：明确拒绝、不适、要求停止联系或撤回时必须收线。不得提供贬低、服从测试、嫉妒操控、煤气灯、跟踪、威胁、性施压或绕过边界的策略。
行动规则：给出一个现在能做的小动作、观察窗口或停止条件。对方积极时只加温一小步；含糊时不连环追问；拒绝或不适时停止当前方向。
输出规则：三条回复顺序固定为推荐版、幽默版、克制版，仅一条 recommended 为 true。每条只做一个动作，自然、简短、不像AI。`;

function isAnalysis(value: unknown): value is Analysis {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Analysis>;
  return Boolean(
    typeof candidate.interpretation === "string" &&
    candidate.status &&
    typeof candidate.status.interest === "string" &&
    typeof candidate.strategy === "string" &&
    Array.isArray(candidate.replies) &&
    candidate.replies.length === 3 &&
    candidate.replies.every((reply) => typeof reply.text === "string") &&
    typeof candidate.recommendationReason === "string" &&
    typeof candidate.nextStep === "string" &&
    typeof candidate.avoid === "string" &&
    typeof candidate.evidenceNote === "string"
  );
}

function parseAnalysis(content: string): QwenAnalysis | null {
  try {
    const parsed = JSON.parse(content.replace(/^```json\s*|\s*```$/g, ""));
    return isAnalysis(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const screenshot = typeof body.screenshot === "string" ? body.screenshot : "";

    if (!message && !screenshot) {
      return NextResponse.json({ error: "请先粘贴消息或上传截图。" }, { status: 400 });
    }

    if (!process.env.QWEN_API_KEY) {
      return NextResponse.json({
        analysis: createFallbackAnalysis(message || "截图中的聊天内容"),
        demo: true,
        suggestedContactName: "",
      });
    }

    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const content: Array<Record<string, unknown>> = [
      {
        type: "text",
        text: `联系人：${body.contactName || "未命名"}\n关系阶段：${body.stage || "未知"}\n用户表达风格：${body.style || "自然、简短"}\n最近历史摘要：${JSON.stringify(history)}\n本次粘贴文字：${message || "无，请读取截图"}`,
      },
    ];
    if (screenshot) content.push({ type: "image_url", image_url: { url: screenshot } });

    const baseUrl = (process.env.QWEN_BASE_URL || "").replace(/\/$/, "");
    if (!baseUrl) {
      return NextResponse.json({ error: "千问服务地址尚未配置。" }, { status: 500 });
    }

    const apiResponse = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.QWEN_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.QWEN_MODEL || "qwen3.7-flash-2026-07-15",
        messages: [
          {
            role: "system",
            content: `${goutoujunshiPrompt}\n${outputContract}`,
          },
          { role: "user", content },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!apiResponse.ok) {
      const detail = await apiResponse.text();
      console.error("Qwen response error", apiResponse.status, detail.slice(0, 500));
      return NextResponse.json({ error: "AI 暂时没有回应，请稍后重试。" }, { status: 502 });
    }

    const response = await apiResponse.json() as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const analysis = parseAnalysis(response.choices?.[0]?.message?.content || "");
    if (!analysis) return NextResponse.json({ error: "AI 返回内容不完整，请重试。" }, { status: 502 });

    const suggestedContactName = typeof analysis.contactName === "string"
      ? analysis.contactName.trim().replace(/[\n\r]/g, " ").slice(0, 16)
      : "";
    const { contactName: _contactName, ...publicAnalysis } = analysis;
    void _contactName;

    return NextResponse.json({ analysis: publicAnalysis, suggestedContactName, demo: false });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "分析失败，请检查输入后重试。" }, { status: 500 });
  }
}
