"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";

type Photo = { id: string; url: string; name: string };
type Entry = {
  id: string;
  entryDate: string;
  title: string;
  content: string;
  mood: string;
  tags: string[];
  photos: Photo[];
  createdAt: string;
};

const moods = [
  { emoji: "☀️", label: "明朗" },
  { emoji: "🌿", label: "平静" },
  { emoji: "✨", label: "惊喜" },
  { emoji: "🌧️", label: "低落" },
  { emoji: "🌙", label: "疲惫" },
];

function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function readableDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date(`${value}T12:00:00`));
}

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [date, setDate] = useState(localDate());
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("🌿");
  const [tags, setTags] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [message, setMessage] = useState("");
  const [view, setView] = useState<"write" | "memories">("write");
  const fileInput = useRef<HTMLInputElement>(null);

  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );

  useEffect(() => {
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [previews]);

  async function loadEntries() {
    try {
      const response = await fetch("/api/entries", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { entries: Entry[] };
      setEntries(data.entries);
    } catch {
      setMessage("暂时没能读取手帐，请稍后再试。");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEntries();
  }, []);

  async function compressPhoto(file: File) {
    if (!file.type.startsWith("image/")) return null;
    const bitmap = await createImageBitmap(file);
    const maxEdge = 1280;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    let quality = 0.78;
    let blob: Blob | null = null;
    do {
      blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      quality -= 0.12;
    } while (blob && blob.size > 125_000 && quality >= 0.3);
    if (!blob) return null;
    const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 80) || "photo";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  }

  async function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    setProcessingPhotos(true);
    try {
      const images = (await Promise.all(selected.map(compressPhoto))).filter((file): file is File => Boolean(file));
      setFiles((current) => [...current, ...images].slice(0, 6));
      if (images.length < selected.length) setMessage("有照片未能读取，已跳过。");
    } finally {
      setProcessingPhotos(false);
    }
  }

  async function saveEntry(event: FormEvent) {
    event.preventDefault();
    if (!content.trim() && !title.trim() && files.length === 0) {
      setMessage("写下一句话，或放一张照片吧。");
      return;
    }

    setSaving(true);
    setMessage("");
    const form = new FormData();
    form.set("entryDate", date);
    form.set("title", title.trim());
    form.set("content", content.trim());
    form.set("mood", mood);
    form.set("tags", tags);
    files.forEach((file) => form.append("photos", file));

    try {
      const response = await fetch("/api/entries", { method: "POST", body: form });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { entry: Entry };
      setEntries((current) => [data.entry, ...current]);
      setTitle("");
      setContent("");
      setTags("");
      setFiles([]);
      setMessage("已经好好收进手帐里了。");
    } catch {
      setMessage("这次没有保存成功，请再试一次。");
    } finally {
      setSaving(false);
    }
  }

  async function removeEntry(id: string) {
    if (!window.confirm("确定删除这篇记录吗？")) return;
    const response = await fetch(`/api/entries/${id}`, { method: "DELETE" });
    if (response.ok) setEntries((current) => current.filter((entry) => entry.id !== id));
  }

  const todayEntry = entries.find((entry) => entry.entryDate === date);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="拾光手帐首页">
          <span className="brand-mark">拾</span>
          <span><strong>拾光</strong><small>我的生活手帐</small></span>
        </a>

        <nav className="main-nav" aria-label="主要导航">
          <button className={view === "write" ? "active" : ""} onClick={() => setView("write")}>
            <span>✎</span> 写手帐
          </button>
          <button className={view === "memories" ? "active" : ""} onClick={() => setView("memories")}>
            <span>▦</span> 时光簿
          </button>
        </nav>

        <div className="sidebar-quote">
          <span>“</span>
          <p>日子不是过去了，<br />而是被我们收藏了。</p>
        </div>

        <div className="sidebar-foot">
          <span className="avatar">我</span>
          <span><strong>我的手帐</strong><small>{entries.length} 篇生活记录</small></span>
        </div>
      </aside>

      <section className="content" id="top">
        <header className="topbar">
          <div>
            <p className="eyebrow">MY LITTLE MOMENTS</p>
            <h1>{view === "write" ? "今天，想记住什么？" : "沿着时光慢慢翻阅"}</h1>
          </div>
          <div className="date-chip">
            <span>{new Date().toLocaleDateString("zh-CN", { month: "short" })}</span>
            <strong>{new Date().getDate()}</strong>
          </div>
        </header>

        {view === "write" ? (
          <div className="write-layout">
            <form className="journal-card" onSubmit={saveEntry}>
              <div className="paper-top">
                <label className="date-field">
                  <span>记录日期</span>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </label>
                <div className="mood-picker" aria-label="选择心情">
                  <span>此刻心情</span>
                  <div>
                    {moods.map((item) => (
                      <button
                        type="button"
                        key={item.emoji}
                        className={mood === item.emoji ? "selected" : ""}
                        onClick={() => setMood(item.emoji)}
                        aria-label={item.label}
                        title={item.label}
                      >{item.emoji}</button>
                    ))}
                  </div>
                </div>
              </div>

              <input
                className="title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="给今天起个小标题……"
                aria-label="手帐标题"
              />
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="写下今天发生的事、一个念头，或者此刻的感受……"
                aria-label="手帐内容"
              />

              {previews.length > 0 && (
                <div className="preview-grid">
                  {previews.map(({ file, url }, index) => (
                    <figure key={`${file.name}-${index}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={file.name} />
                      <button type="button" onClick={() => setFiles(files.filter((_, i) => i !== index))} aria-label={`移除 ${file.name}`}>×</button>
                    </figure>
                  ))}
                </div>
              )}

              <div className="paper-bottom">
                <div className="tag-photo-row">
                  <button className="photo-button" type="button" disabled={processingPhotos} onClick={() => fileInput.current?.click()}>
                    <span>＋</span> {processingPhotos ? "正在整理照片…" : "添加照片"}
                  </button>
                  <input ref={fileInput} hidden type="file" accept="image/*" multiple onChange={selectFiles} />
                  <label className="tag-field">
                    <span>#</span>
                    <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="旅行, 家人, 小确幸" />
                  </label>
                </div>
                <div className="save-row">
                  <span className={message ? "form-message show" : "form-message"}>{message}</span>
                  <button className="save-button" disabled={saving || processingPhotos} type="submit">
                    {saving ? "正在珍藏…" : "珍藏这一刻"}
                  </button>
                </div>
              </div>
            </form>

            <aside className="right-rail">
              <section className="today-card">
                <div className="section-heading"><span>今日一页</span><i /></div>
                {todayEntry ? (
                  <button className="mini-entry" onClick={() => setView("memories")}>
                    <span>{todayEntry.mood}</span>
                    <div><strong>{todayEntry.title || "今日随记"}</strong><p>{todayEntry.content || "用照片记住了今天"}</p></div>
                  </button>
                ) : (
                  <div className="empty-today"><span>◌</span><p>这一页还空着<br />等你落下第一笔</p></div>
                )}
              </section>
              <section className="prompt-card">
                <span className="tape" />
                <p>今日灵感</p>
                <strong>今天有什么小事，<br />让你偷偷开心了一下？</strong>
                <small>不必写得完整，真实就很好。</small>
              </section>
            </aside>
          </div>
        ) : (
          <section className="memories-view">
            <div className="memory-toolbar">
              <p>共收藏了 <strong>{entries.length}</strong> 个日常片段</p>
              <button onClick={() => setView("write")}>＋ 写下今天</button>
            </div>
            {loading ? (
              <div className="loading-note">正在翻开你的手帐…</div>
            ) : entries.length === 0 ? (
              <div className="empty-book"><span>✦</span><h2>时光簿还是空的</h2><p>去记录今天吧，哪怕只是一句话。</p></div>
            ) : (
              <div className="entry-list">
                {entries.map((entry) => (
                  <article className="entry-card" key={entry.id}>
                    <div className="entry-date"><strong>{entry.entryDate.slice(8)}</strong><span>{readableDate(entry.entryDate)}</span></div>
                    <div className="entry-body">
                      <div className="entry-title"><span>{entry.mood}</span><h2>{entry.title || "无题日常"}</h2></div>
                      {entry.content && <p>{entry.content}</p>}
                      {entry.photos.length > 0 && <div className={`entry-photos count-${Math.min(entry.photos.length, 3)}`}>
                        {entry.photos.map((photo) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={photo.id} src={photo.url} alt={photo.name} loading="lazy" />
                        ))}
                      </div>}
                      {entry.tags.length > 0 && <div className="tags">{entry.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>}
                    </div>
                    <button className="delete-button" onClick={() => removeEntry(entry.id)} aria-label="删除这篇记录">×</button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
