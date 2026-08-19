"use client";

import {
  ArrowRight,
  Check,
  CheckCircle,
  ClockCounterClockwise,
  Copy,
  ChatsCircle,
  ImageSquare,
  LockKey,
  Plus,
  ShieldCheck,
  Sparkle,
  Trash,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import type { Analysis, AnalysisResponse, Contact } from "@/lib/types";

const defaultContacts: Contact[] = [];

const sampleMessage = "今天真的好累，刚到家，脑子已经不转了哈哈";

export default function AppShell() {
  const [contacts, setContacts] = useState<Contact[]>(defaultContacts);
  const [activeId, setActiveId] = useState("");
  const [draftStage, setDraftStage] = useState("刚认识");
  const [draftStyle, setDraftStyle] = useState("自然、简短");
  const [message, setMessage] = useState("");
  const [screenshot, setScreenshot] = useState("");
  const [fileName, setFileName] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(false);
  const [copied, setCopied] = useState("");
  const [memoryEnabled, setMemoryEnabled] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [newName, setNewName] = useState("");
  const [showNewContact, setShowNewContact] = useState(false);
  const [showContacts, setShowContacts] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const active = contacts.find((contact) => contact.id === activeId);

  useEffect(() => {
    const hydration = window.setTimeout(() => {
      const consent = window.localStorage.getItem("junshi-memory-consent") === "true";
      setMemoryEnabled(consent);
      if (consent) {
        const saved = window.localStorage.getItem("junshi-contacts");
        if (saved) {
          try {
            const parsed = JSON.parse(saved) as Contact[];
            const migrated = parsed
              .filter((contact) => !(contact.id === "lin" && contact.name === "林同学" && contact.history.length === 0))
              .map((contact) => contact.id === "lin" && contact.name === "林同学" ? { ...contact, name: "历史对话" } : contact);
            if (migrated.length) {
              setContacts(migrated);
              setActiveId(migrated[0].id);
            }
          } catch {
            window.localStorage.removeItem("junshi-contacts");
          }
        }
      }
    }, 0);
    return () => window.clearTimeout(hydration);
  }, []);

  useEffect(() => {
    if (memoryEnabled) window.localStorage.setItem("junshi-contacts", JSON.stringify(contacts));
  }, [contacts, memoryEnabled]);

  async function handleAnalyze() {
    if (!message.trim() && !screenshot) {
      setError("先放一条消息进来，我才好判断。");
      return;
    }
    setError("");
    setLoading(true);
    setAnalysis(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          screenshot,
          contactName: active?.name || "",
          stage: active?.stage || draftStage,
          style: active?.style || draftStyle,
          history: (active?.history || []).map((item) => ({ at: item.at, message: item.message, strategy: item.analysis.strategy })),
        }),
      });
      const data = await response.json() as AnalysisResponse & { error?: string };
      if (!response.ok) throw new Error(data.error || "分析失败");
      setAnalysis(data.analysis);
      setDemo(Boolean(data.demo));
      const targetId = active?.id || crypto.randomUUID();
      const suggestedName = screenshot && data.suggestedContactName ? data.suggestedContactName : "";
      const historyItem = { id: crypto.randomUUID(), at: new Date().toISOString(), message: message || "聊天截图", analysis: data.analysis };
      setContacts((current) => {
        const existing = current.find((contact) => contact.id === targetId);
        if (!existing) {
          return [...current, {
            id: targetId,
            name: suggestedName || "新对话",
            stage: draftStage,
            style: draftStyle,
            history: memoryEnabled ? [historyItem] : [],
          }];
        }
        return current.map((contact) => contact.id === targetId ? {
          ...contact,
          name: suggestedName && ["新对话", "未命名对话"].includes(contact.name) ? suggestedName : contact.name,
          history: memoryEnabled ? [historyItem, ...contact.history].slice(0, 20) : contact.history,
        } : contact);
      });
      setActiveId(targetId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "分析失败，请重试。");
    } finally {
      setLoading(false);
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("请上传 PNG、JPG 或其他图片格式。");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("图片请控制在 8MB 以内。");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setScreenshot(String(reader.result));
      setFileName(file.name);
      setError("");
    };
    reader.readAsDataURL(file);
  }

  async function copyReply(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(text);
    window.setTimeout(() => setCopied(""), 1600);
  }

  function toggleMemory(enabled: boolean) {
    setMemoryEnabled(enabled);
    window.localStorage.setItem("junshi-memory-consent", String(enabled));
    if (!enabled) window.localStorage.removeItem("junshi-contacts");
  }

  function addContact() {
    const name = newName.trim();
    if (!name) return;
    const contact: Contact = { id: crypto.randomUUID(), name, stage: "刚认识", style: "自然、简短", history: [] };
    setContacts((current) => [...current, contact]);
    setActiveId(contact.id);
    setNewName("");
    setShowNewContact(false);
    setAnalysis(null);
  }

  function updateContact(field: "stage" | "style", value: string) {
    if (!active) {
      if (field === "stage") setDraftStage(value);
      else setDraftStyle(value);
      return;
    }
    setContacts((current) => current.map((contact) => contact.id === active.id ? { ...contact, [field]: value } : contact));
  }

  return (
    <main className="app-frame">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="mobile-contacts-button" onClick={() => setShowContacts(true)} aria-label="打开对话列表">
            <ChatsCircle size={22} />
          </button>
          <a className="brand" href="#top" aria-label="狗头军师首页">
            <span className="brand-mark"><Sparkle weight="fill" size={18} /></span>
            <span>狗头军师</span>
          </a>
          <button className="new-chat-button" onClick={() => setShowNewContact(true)}>
            <Plus size={18} /> 新建对话
          </button>
        </div>
      </header>

      <div className="workspace" id="top">
        <aside className="contact-rail" aria-label="联系人">
          <div className="rail-heading">
            <strong>对话</strong>
            <span>{contacts.length}</span>
          </div>
          <div className="contact-list">
            {!contacts.length && <p className="contacts-empty">还没有对话<br /><span>上传截图后会自动命名</span></p>}
            {contacts.map((contact) => (
              <button key={contact.id} className={`contact-item ${contact.id === activeId ? "active" : ""}`} onClick={() => { setActiveId(contact.id); setAnalysis(null); }}>
                <span className="avatar">{contact.name.slice(0, 1)}</span>
                <span><strong>{contact.name}</strong><small>{contact.stage}</small></span>
              </button>
            ))}
          </div>
          <button className="rail-settings-button" onClick={() => setShowPrivacy(true)}>
            <ShieldCheck size={19} />
            <span><strong>设置</strong><small>{memoryEnabled ? "本机记忆已开启" : "本机记忆未开启"}</small></span>
          </button>
        </aside>

        <section className="main-stage">
          <div className="intro">
            <h1>专属你的狗头军师</h1>
          </div>

          <div className="composer" aria-label="消息分析输入">
            <div className="context-row">
              <label>
                <span>关系阶段</span>
                <select value={active?.stage || draftStage} onChange={(event) => updateContact("stage", event.target.value)}>
                  <option>刚认识</option><option>正在了解</option><option>暧昧期</option><option>约会中</option><option>关系降温</option><option>分手后</option>
                </select>
              </label>
              <label className="style-field">
                <span>你的说话风格</span>
                <input value={active?.style || draftStyle} onChange={(event) => updateContact("style", event.target.value)} aria-label="你的说话风格" />
              </label>
            </div>

            <label className="message-field" htmlFor="message">
              <span>她刚刚说了什么？</span>
              <textarea id="message" value={message} onChange={(event) => { setMessage(event.target.value); setError(""); }} placeholder="粘贴原话，越完整越好…" rows={5} />
            </label>

            {screenshot && (
              <div className="image-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={screenshot} alt="已上传的聊天截图预览" />
                <span>{fileName}</span>
                <button onClick={() => { setScreenshot(""); setFileName(""); if (fileRef.current) fileRef.current.value = ""; }} aria-label="移除截图"><X size={17} /></button>
              </div>
            )}

            {error && <p className="inline-error"><WarningCircle size={17} />{error}</p>}

            <div className="composer-actions">
              <div>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} hidden />
                <button className="secondary-button" onClick={() => fileRef.current?.click()}><ImageSquare size={19} />上传截图</button>
                {!message && !screenshot && <button className="sample-button" onClick={() => setMessage(sampleMessage)}>用示例试试</button>}
              </div>
              <button className="primary-button" onClick={handleAnalyze} disabled={loading}>
                {loading ? "正在看…" : "开始分析"}<ArrowRight size={19} />
              </button>
            </div>
          </div>

          {loading && <AnalysisSkeleton />}
          {analysis && <AnalysisResult analysis={analysis} demo={demo} copied={copied} onCopy={copyReply} />}

          {!loading && !analysis && (
            <div className="empty-result">
              <div className="empty-icon"><Sparkle size={22} weight="fill" /></div>
              <p><strong>准备好了</strong><span>粘贴消息或上传截图，开始本轮判断。</span></p>
            </div>
          )}
        </section>
      </div>

      {showPrivacy && (
        <div className="overlay" role="presentation" onMouseDown={() => setShowPrivacy(false)}>
          <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="privacy-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="sheet-close" onClick={() => setShowPrivacy(false)} aria-label="关闭"><X size={20} /></button>
            <LockKey size={26} className="sheet-icon" />
            <h2 id="privacy-title">你的聊天，不该默认被记住</h2>
            <p>开启后，我们只在这个浏览器保存联系人、关系阶段和最近 20 次分析。不会保存到云端，也不会跨设备同步。</p>
            <label className="switch-row">
              <span><strong>本机长期记忆</strong><small>{memoryEnabled ? "已开启，可随时关闭并清除" : "默认关闭"}</small></span>
              <input type="checkbox" checked={memoryEnabled} onChange={(event) => toggleMemory(event.target.checked)} aria-label="本机长期记忆" />
            </label>
            {memoryEnabled && <button className="danger-button" onClick={() => { setContacts(defaultContacts); setActiveId(""); window.localStorage.removeItem("junshi-contacts"); }}><Trash size={17} />清除全部历史</button>}
          </section>
        </div>
      )}

      {showNewContact && (
        <div className="overlay" role="presentation" onMouseDown={() => setShowNewContact(false)}>
          <section className="sheet compact" role="dialog" aria-modal="true" aria-labelledby="contact-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="sheet-close" onClick={() => setShowNewContact(false)} aria-label="关闭"><X size={20} /></button>
            <h2 id="contact-title">添加联系人</h2>
            <label className="modal-field"><span>称呼或代号</span><input autoFocus value={newName} onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addContact(); }} placeholder="例如：小鹿" /></label>
            <button className="primary-button wide" onClick={addContact} disabled={!newName.trim()}>添加</button>
          </section>
        </div>
      )}

      {showContacts && (
        <div className="drawer-overlay" role="presentation" onMouseDown={() => setShowContacts(false)}>
          <aside className="mobile-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="drawer-heading">
              <h2 id="drawer-title">对话列表</h2>
              <button className="sheet-close drawer-close" onClick={() => setShowContacts(false)} aria-label="关闭"><X size={20} /></button>
            </div>
            <div className="drawer-list">
              {!contacts.length && <p className="contacts-empty">还没有对话<br /><span>上传截图并分析后，系统会自动识别名称</span></p>}
              {contacts.map((contact) => (
                <button key={contact.id} className={`contact-item ${contact.id === activeId ? "active" : ""}`} onClick={() => { setActiveId(contact.id); setAnalysis(null); setShowContacts(false); }}>
                  <span className="avatar">{contact.name.slice(0, 1)}</span>
                  <span><strong>{contact.name}</strong><small>{contact.stage}</small></span>
                </button>
              ))}
            </div>
            <div className="drawer-actions">
              <button className="drawer-action" onClick={() => { setShowContacts(false); setShowPrivacy(true); }}><ShieldCheck size={19} />设置</button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}

function AnalysisSkeleton() {
  return <section className="result skeleton" aria-label="正在分析"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /><div className="skeleton-grid"><div /><div /><div /></div></section>;
}

function AnalysisResult({ analysis, demo, copied, onCopy }: { analysis: Analysis; demo: boolean; copied: string; onCopy: (text: string) => void }) {
  const statusItems = [
    ["兴趣信号", analysis.status.interest], ["聊天氛围", analysis.status.atmosphere], ["关系阶段", analysis.status.stage], ["风险等级", analysis.status.risk],
  ];
  return (
    <section className="result" aria-live="polite">
      <div className="result-heading">
        <div><CheckCircle size={22} weight="fill" /><h2>分析结果</h2></div>
        {demo && <span className="demo-label">演示模式</span>}
      </div>

      <div className="interpretation">
        <span>消息解读</span><p>{analysis.interpretation}</p><small>{analysis.evidenceNote}</small>
      </div>

      <div className="status-grid">
        {statusItems.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
      </div>

      <div className="strategy"><span>现在的策略</span><strong>{analysis.strategy}</strong></div>

      <div className="reply-section">
        <h3>挑一句，直接发</h3>
        <div className="reply-list">
          {analysis.replies.map((reply) => (
            <article className={`reply-card ${reply.recommended ? "recommended" : ""}`} key={reply.tone}>
              <div className="reply-meta"><span>{reply.tone}</span>{reply.recommended && <small><Sparkle size={13} weight="fill" />最推荐</small>}</div>
              <p>{reply.text}</p>
              <button onClick={() => onCopy(reply.text)} aria-label={`复制${reply.tone}`}>
                {copied === reply.text ? <Check size={17} /> : <Copy size={17} />}{copied === reply.text ? "已复制" : "复制"}
              </button>
            </article>
          ))}
        </div>
        <div className="reason"><span>为什么推荐</span><p>{analysis.recommendationReason}</p></div>
      </div>

      <div className="next-grid">
        <div><ClockCounterClockwise size={21} /><span>发完之后</span><p>{analysis.nextStep}</p></div>
        <div className="avoid"><WarningCircle size={21} /><span>现在别做</span><p>{analysis.avoid}</p></div>
      </div>
    </section>
  );
}
