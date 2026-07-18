"use client";

import { ChangeEvent, FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { BookOpenText, CalendarDays, Columns3, Feather, ImagePlus, PenLine, X } from "lucide-react";
import { ThemePanel } from "./components/ThemePanel";
import { defaultThemeId, getTheme, MotionLevel, SaveEffect, ThemeId } from "./theme/theme-config";
import { soundscapeManager } from "./theme/soundscape-manager";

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
type EditDraft = Pick<Entry, "entryDate" | "title" | "content" | "mood" | "tags"> & {
  keptPhotos: Photo[];
  newFiles: File[];
};

const moods = [
  { emoji: "☀️", label: "明朗" },
  { emoji: "🌿", label: "平静" },
  { emoji: "✨", label: "惊喜" },
  { emoji: "🌧️", label: "低落" },
  { emoji: "🌙", label: "疲惫" },
];
const builtInTags = ["日常", "家人", "美食", "旅行", "工作", "阅读", "运动", "宅家", "小确幸", "纪念日"];
const weekDayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function dateKey(value: Date) {
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 10);
}

function dateFromKey(value: string) {
  return new Date(`${value}T12:00:00`);
}

function startOfWeek(value: Date) {
  const result = new Date(value);
  const day = result.getDay() || 7;
  result.setDate(result.getDate() - day + 1);
  result.setHours(12, 0, 0, 0);
  return result;
}

function addDays(value: Date, amount: number) {
  const result = new Date(value);
  result.setDate(result.getDate() + amount);
  return result;
}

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

function TagInput({ value, onChange, compact = false }: { value: string[]; onChange: (tags: string[]) => void; compact?: boolean }) {
  const [draft, setDraft] = useState("");

  function addTags(raw: string) {
    const next = raw.split(/[,，\n]/).map((tag) => tag.trim().replace(/^#/, "")).filter(Boolean);
    if (next.length > 0) onChange(Array.from(new Set([...value, ...next])).slice(0, 12));
    setDraft("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === "," || event.key === "，") {
      event.preventDefault();
      addTags(draft);
    } else if (event.key === "Backspace" && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className={`multi-tag-input${compact ? " compact" : ""}`}>
      {value.map((tag) => (
        <span key={tag}>#{tag}<button type="button" onClick={() => onChange(value.filter((item) => item !== tag))} aria-label={`删除标签 ${tag}`}>×</button></span>
      ))}
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => draft.trim() && addTags(draft)}
        onPaste={(event) => {
          const text = event.clipboardData.getData("text");
          if (/[,，\n]/.test(text)) { event.preventDefault(); addTags(text); }
        }}
        placeholder={value.length ? "继续添加…" : "输入标签，按回车添加"}
        aria-label="添加标签"
      />
      <div className="suggested-tags" aria-label="常用标签">
        {builtInTags.filter((tag) => !value.includes(tag)).map((tag) => (
          <button type="button" key={tag} onClick={() => onChange([...value, tag].slice(0, 12))}>＋{tag}</button>
        ))}
      </div>
    </div>
  );
}

function NewPhotoPreviews({ files, onRemove }: { files: File[]; onRemove: (index: number) => void }) {
  const items = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files]);
  useEffect(() => () => items.forEach((item) => URL.revokeObjectURL(item.url)), [items]);
  return (
    <div className="preview-grid edit-preview-grid">
      {items.map(({ file, url }, index) => (
        <figure key={`${file.name}-${index}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={file.name} />
          <button type="button" onClick={() => onRemove(index)} aria-label={`移除 ${file.name}`}>×</button>
        </figure>
      ))}
    </div>
  );
}

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [date, setDate] = useState(localDate());
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("🌿");
  const [tags, setTags] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [message, setMessage] = useState("");
  const [view, setView] = useState<"write" | "memories" | "month" | "week">("write");
  const [calendarAnchor, setCalendarAnchor] = useState(localDate());
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [editMessage, setEditMessage] = useState("");
  const [themeId, setThemeId] = useState<ThemeId>(defaultThemeId);
  const [motion, setMotion] = useState<MotionLevel>("gentle");
  const [ambient, setAmbient] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(0.35);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [themePanelOpen, setThemePanelOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [saveBurst, setSaveBurst] = useState<SaveEffect | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const contentInput = useRef<HTMLTextAreaElement>(null);
  const settingsHydrated = useRef(false);
  const activeTheme = getTheme(themeId);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem("shiguang-theme-settings-v1") ?? "null") as Partial<{ themeId: ThemeId; motion: MotionLevel; ambient: boolean; ambientVolume: number; sidebarCollapsed: boolean }> | null;
        settingsHydrated.current = true;
        if (!saved) return;
        if (saved.themeId) setThemeId(saved.themeId);
        if (saved.motion) setMotion(saved.motion);
        if (typeof saved.ambient === "boolean") setAmbient(saved.ambient);
        if (typeof saved.ambientVolume === "number") setAmbientVolume(saved.ambientVolume);
        if (typeof saved.sidebarCollapsed === "boolean") setSidebarCollapsed(saved.sidebarCollapsed);
      } catch { /* Ignore invalid local-only preferences. */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!settingsHydrated.current) return;
    localStorage.setItem("shiguang-theme-settings-v1", JSON.stringify({ themeId, motion, ambient, ambientVolume, sidebarCollapsed }));
    soundscapeManager.setSource(activeTheme.soundscape);
    soundscapeManager.setVolume(ambientVolume);
    void soundscapeManager.setEnabled(ambient);
  }, [themeId, motion, ambient, ambientVolume, sidebarCollapsed, activeTheme.soundscape]);

  useEffect(() => {
    const handleFullscreen = () => setFocusMode(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => document.removeEventListener("fullscreenchange", handleFullscreen);
  }, []);

  function celebrateSave() {
    setSaveBurst(activeTheme.saveEffect);
    window.setTimeout(() => setSaveBurst(null), motion === "standard" ? 1600 : 1100);
  }

  async function toggleFocus() {
    setThemePanelOpen(false);
    const entering = !document.fullscreenElement;
    if (entering) await document.documentElement.requestFullscreen?.().catch(() => undefined);
    else await document.exitFullscreen().catch(() => undefined);
    setFocusMode(entering);
  }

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
    const timer = window.setTimeout(() => void loadEntries(), 0);
    return () => window.clearTimeout(timer);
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
    form.set("tags", tags.join(","));
    files.forEach((file) => form.append("photos", file));

    try {
      const response = await fetch("/api/entries", { method: "POST", body: form });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { entry: Entry };
      setEntries((current) => [data.entry, ...current]);
      setTitle("");
      setContent("");
      setTags([]);
      setFiles([]);
      setMessage("已经好好收进手帐里了。");
      celebrateSave();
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

  function beginEdit(entry: Entry) {
    setEditingId(entry.id);
    setEditDraft({
      entryDate: entry.entryDate,
      title: entry.title,
      content: entry.content,
      mood: entry.mood,
      tags: [...entry.tags],
      keptPhotos: [...entry.photos],
      newFiles: [],
    });
    setEditMessage("");
  }

  async function selectEditFiles(event: ChangeEvent<HTMLInputElement>) {
    if (!editDraft) return;
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    setProcessingPhotos(true);
    try {
      const images = (await Promise.all(selected.map(compressPhoto))).filter((file): file is File => Boolean(file));
      setEditDraft((current) => current ? { ...current, newFiles: [...current.newFiles, ...images].slice(0, Math.max(0, 6 - current.keptPhotos.length)) } : current);
    } finally {
      setProcessingPhotos(false);
    }
  }

  async function updateEntry(event: FormEvent, id: string) {
    event.preventDefault();
    if (!editDraft) return;
    if (!editDraft.title.trim() && !editDraft.content.trim() && editDraft.keptPhotos.length + editDraft.newFiles.length === 0) {
      setEditMessage("至少保留一句话或一张照片。");
      return;
    }
    setSaving(true);
    setEditMessage("");
    const form = new FormData();
    form.set("entryDate", editDraft.entryDate);
    form.set("title", editDraft.title.trim());
    form.set("content", editDraft.content.trim());
    form.set("mood", editDraft.mood);
    form.set("tags", editDraft.tags.join(","));
    form.set("keepPhotoIds", JSON.stringify(editDraft.keptPhotos.map((photo) => photo.id)));
    editDraft.newFiles.forEach((file) => form.append("photos", file));
    try {
      const response = await fetch(`/api/entries/${id}`, { method: "PUT", body: form });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { entry: Entry };
      setEntries((current) => current.map((entry) => entry.id === id ? data.entry : entry).sort((a, b) => b.entryDate.localeCompare(a.entryDate) || b.createdAt.localeCompare(a.createdAt)));
      setEditingId(null);
      setEditDraft(null);
      celebrateSave();
    } catch {
      setEditMessage("修改没有保存成功，请再试一次。");
    } finally {
      setSaving(false);
    }
  }

  const todayEntry = entries.find((entry) => entry.entryDate === date);
  const availableTags = useMemo(() => Array.from(new Set([...builtInTags, ...entries.flatMap((entry) => entry.tags)])), [entries]);
  const filteredEntries = useMemo(() => filterTags.length === 0 ? entries : entries.filter((entry) => filterTags.every((tag) => entry.tags.includes(tag))), [entries, filterTags]);
  const entriesByDate = useMemo(() => {
    const grouped = new Map<string, Entry[]>();
    filteredEntries.forEach((entry) => grouped.set(entry.entryDate, [...(grouped.get(entry.entryDate) ?? []), entry]));
    return grouped;
  }, [filteredEntries]);

  function shiftCalendar(amount: number) {
    const anchor = dateFromKey(calendarAnchor);
    if (view === "month") anchor.setMonth(anchor.getMonth() + amount, 1);
    else anchor.setDate(anchor.getDate() + amount * 7);
    setCalendarAnchor(dateKey(anchor));
  }

  const monthAnchor = dateFromKey(calendarAnchor);
  const monthStart = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1, 12);
  const monthGridStart = addDays(monthStart, -monthStart.getDay());
  const monthDays = Array.from({ length: 42 }, (_, index) => addDays(monthGridStart, index));
  const weekStart = startOfWeek(dateFromKey(calendarAnchor));
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  return (
    <main className={`app-shell${sidebarCollapsed ? " sidebar-collapsed" : ""}${focusMode ? " focus-mode" : ""}`} data-theme={themeId} data-motion={motion}>
      <div className="ambient-scene" aria-hidden="true">
        <span /><span /><span /><span /><span /><span />
      </div>
      {saveBurst && <div className="save-burst" data-effect={saveBurst} aria-hidden="true"><span>✦</span><span>·</span><span>⌁</span><span>✧</span><span>·</span></div>}
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="拾光手帐首页">
          <span className="brand-mark"><Feather size={22} aria-hidden="true" /><b>拾</b></span>
          <span><strong>拾光</strong><small>我的生活手帐</small></span>
        </a>

        <nav className="main-nav" aria-label="主要导航">
          <button className={view === "write" ? "active" : ""} onClick={() => setView("write")}>
            <PenLine className="nav-icon" aria-hidden="true" /> 写手帐
          </button>
          <button className={view === "memories" ? "active" : ""} onClick={() => setView("memories")}>
            <BookOpenText className="nav-icon" aria-hidden="true" /> 时光簿
          </button>
          <button className={view === "month" ? "active" : ""} onClick={() => setView("month")}>
            <CalendarDays className="nav-icon" aria-hidden="true" /> 月视图
          </button>
          <button className={view === "week" ? "active" : ""} onClick={() => setView("week")}>
            <Columns3 className="nav-icon" aria-hidden="true" /> 周视图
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
            <h1>{view === "write" ? "今天，想记住什么？" : view === "memories" ? "沿着时光慢慢翻阅" : view === "month" ? "把日子铺成一页月历" : "这一周，发生了什么？"}</h1>
          </div>
          <div className="topbar-actions">
            <ThemePanel
              open={themePanelOpen}
              currentTheme={themeId}
              motion={motion}
              ambient={ambient}
              volume={ambientVolume}
              collapsed={sidebarCollapsed}
              activeTheme={activeTheme}
              onToggleOpen={() => setThemePanelOpen((current) => !current)}
              onThemeChange={setThemeId}
              onMotionChange={setMotion}
              onAmbientChange={setAmbient}
              onVolumeChange={setAmbientVolume}
              onToggleSidebar={() => setSidebarCollapsed((current) => !current)}
              onFocus={toggleFocus}
            />
            <div className="date-chip">
              <span>{new Date().toLocaleDateString("zh-CN", { month: "short" })}</span>
              <strong>{new Date().getDate()}</strong>
            </div>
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
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    contentInput.current?.focus();
                  }
                }}
                placeholder="给今天起个小标题……"
                aria-label="手帐标题"
              />
              <textarea
                ref={contentInput}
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
                    <ImagePlus size={17} aria-hidden="true" /> {processingPhotos ? "正在整理照片…" : "添加照片"}
                  </button>
                  <input ref={fileInput} hidden type="file" accept="image/*" multiple onChange={selectFiles} />
                  <TagInput value={tags} onChange={setTags} compact />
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
              <div>
                <p>共收藏了 <strong>{entries.length}</strong> 个日常片段</p>
                <small>{view === "memories" ? "全部日记" : view === "month" ? "月历视图" : "周视图"}</small>
              </div>
              <button onClick={() => setView("write")}><PenLine size={15} aria-hidden="true" /> 写下今天</button>
            </div>
            <div className="tag-filter-panel">
              <span>按标签筛选</span>
              <div>
                <button className={filterTags.length === 0 ? "active" : ""} onClick={() => setFilterTags([])}>全部</button>
                {availableTags.map((tag) => <button key={tag} className={filterTags.includes(tag) ? "active" : ""} onClick={() => setFilterTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag])}>#{tag}</button>)}
              </div>
            </div>
            {(view === "month" || view === "week") && <div className="calendar-nav">
              <button onClick={() => shiftCalendar(-1)} aria-label="上一段时间">‹</button>
              <strong>{view === "month"
                ? `${monthAnchor.getFullYear()} 年 ${monthAnchor.getMonth() + 1} 月`
                : `${weekStart.getMonth() + 1}月${weekStart.getDate()}日 — ${weekDays[6].getMonth() + 1}月${weekDays[6].getDate()}日`}</strong>
              <button onClick={() => setCalendarAnchor(localDate())}>今天</button>
              <button onClick={() => shiftCalendar(1)} aria-label="下一段时间">›</button>
            </div>}
            {loading ? (
              <div className="loading-note">正在翻开你的手帐…</div>
            ) : entries.length === 0 ? (
              <div className="empty-book"><span>✦</span><h2>时光簿还是空的</h2><p>去记录今天吧，哪怕只是一句话。</p></div>
            ) : filteredEntries.length === 0 ? (
              <div className="empty-book"><span>⌕</span><h2>没有符合标签的记录</h2><p>换一个标签组合看看吧。</p></div>
            ) : view === "memories" ? (
              <div className="entry-list">
                {filteredEntries.map((entry) => editingId === entry.id && editDraft ? (
                  <form className="entry-card entry-edit-card" key={entry.id} onSubmit={(event) => updateEntry(event, entry.id)}>
                    <div className="edit-top-row">
                      <label><span>日期</span><input type="date" value={editDraft.entryDate} onChange={(event) => setEditDraft({ ...editDraft, entryDate: event.target.value })} /></label>
                      <div className="mood-picker edit-moods">
                        <span>心情</span>
                        <div>{moods.map((item) => <button type="button" key={item.emoji} className={editDraft.mood === item.emoji ? "selected" : ""} onClick={() => setEditDraft({ ...editDraft, mood: item.emoji })} aria-label={item.label}>{item.emoji}</button>)}</div>
                      </div>
                    </div>
                    <input
                      className="edit-title-input"
                      value={editDraft.title}
                      onChange={(event) => setEditDraft({ ...editDraft, title: event.target.value })}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          event.currentTarget.form?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
                        }
                      }}
                      placeholder="记录标题"
                    />
                    <textarea className="edit-content-input" value={editDraft.content} onChange={(event) => setEditDraft({ ...editDraft, content: event.target.value })} placeholder="记录内容" />

                    {editDraft.keptPhotos.length > 0 && <div className="edit-photo-grid">
                      {editDraft.keptPhotos.map((photo) => <figure key={photo.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photo.url} alt={photo.name} />
                        <button type="button" onClick={() => setEditDraft({ ...editDraft, keptPhotos: editDraft.keptPhotos.filter((item) => item.id !== photo.id) })} aria-label={`删除照片 ${photo.name}`}>×</button>
                      </figure>)}
                    </div>}
                    {editDraft.newFiles.length > 0 && <NewPhotoPreviews files={editDraft.newFiles} onRemove={(index) => setEditDraft({ ...editDraft, newFiles: editDraft.newFiles.filter((_, itemIndex) => itemIndex !== index) })} />}

                    <TagInput value={editDraft.tags} onChange={(nextTags) => setEditDraft({ ...editDraft, tags: nextTags })} />
                    <div className="edit-actions">
                      <label className={editDraft.keptPhotos.length + editDraft.newFiles.length >= 6 ? "edit-add-photo disabled" : "edit-add-photo"}>
                        ＋ 添加照片
                        <input hidden type="file" accept="image/*" multiple disabled={processingPhotos || editDraft.keptPhotos.length + editDraft.newFiles.length >= 6} onChange={selectEditFiles} />
                      </label>
                      <span>{editMessage}</span>
                      <button type="button" className="cancel-edit" onClick={() => { setEditingId(null); setEditDraft(null); }}>取消</button>
                      <button type="submit" className="confirm-edit" disabled={saving || processingPhotos}>{saving ? "保存中…" : "保存修改"}</button>
                    </div>
                  </form>
                ) : (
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
                    <div className="entry-actions">
                      <button onClick={() => beginEdit(entry)} aria-label="修改这篇记录"><PenLine size={15} /></button>
                      <button onClick={() => removeEntry(entry.id)} aria-label="删除这篇记录"><X size={16} /></button>
                    </div>
                  </article>
                ))}
              </div>
            ) : view === "month" ? (
              <div className="month-calendar">
                <div className="calendar-weekdays">{weekDayNames.map((name) => <span key={name}>{name}</span>)}</div>
                <div className="month-grid">
                  {monthDays.map((day) => {
                    const key = dateKey(day);
                    const dayEntries = entriesByDate.get(key) ?? [];
                    const photo = dayEntries.flatMap((entry) => entry.photos)[0];
                    const isCurrentMonth = day.getMonth() === monthAnchor.getMonth();
                    return <article className={`calendar-day${isCurrentMonth ? "" : " muted"}${key === localDate() ? " today" : ""}`} key={key}>
                      <div className="calendar-day-number"><span>{day.getDate()}</span>{dayEntries.length > 0 && <small>{dayEntries.length} 篇</small>}</div>
                      {photo ? <div className="calendar-photo">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photo.url} alt={`${key} 的手帐照片`} loading="lazy" />
                        <span>{dayEntries[0].mood}</span>
                      </div> : dayEntries.length > 0 ? <div className="calendar-note-preview"><span>{dayEntries[0].mood}</span><p>{dayEntries[0].title || dayEntries[0].content || "今日随记"}</p></div> : <div className="calendar-empty-mark">·</div>}
                    </article>;
                  })}
                </div>
              </div>
            ) : (
              <div className="week-view">
                <div className="vertical-week-board">
                  {weekDays.map((day) => {
                    const key = dateKey(day);
                    const dayEntries = entriesByDate.get(key) ?? [];
                    const photos = dayEntries.flatMap((entry) => entry.photos);
                    return <article className={`vertical-day-column${key === localDate() ? " today" : ""}`} key={key}>
                      <header className="vertical-day-header"><span>{weekDayNames[day.getDay()]}</span><strong>{day.getDate()}</strong><small>{day.getMonth() + 1}月</small></header>
                      <div className="vertical-day-photo">
                        {photos[0] ? <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photos[0].url} alt={`${key} 的手帐照片`} loading="lazy" />
                          {photos.length > 1 && <span>＋{photos.length - 1}</span>}
                        </> : <div><span>◌</span><small>今日无照片</small></div>}
                      </div>
                      <div className="vertical-day-entries">
                        {dayEntries.length > 0 ? dayEntries.map((entry) => <div className="vertical-week-entry" key={entry.id}>
                          <div><span>{entry.mood}</span><strong>{entry.title || "无题日常"}</strong></div>
                          {entry.content && <p>{entry.content}</p>}
                          {entry.tags.length > 0 && <div className="tags">{entry.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>}
                        </div>) : <p className="vertical-empty-day">这一天<br />留白了</p>}
                      </div>
                    </article>;
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
