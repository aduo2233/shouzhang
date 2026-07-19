"use client";

import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { PenLine, X } from "lucide-react";
import {
  addDays,
  builtInTags,
  compressPhoto,
  dateFromKey,
  dateKey,
  type EditDraft,
  type Entry,
  localDate,
  moods,
  readableDate,
  startOfWeek,
  weekDayNames,
} from "../lib/journal";
import { NewPhotoPreviews, TagInput } from "./tag-input";

export type WorkspaceView = "write" | "memories" | "month" | "week";

export function MemoriesWorkspace({ entries, loading, view, onSwitchView, onEntryUpdated, onEntryDeleted }: {
  entries: Entry[];
  loading: boolean;
  view: Exclude<WorkspaceView, "write">;
  onSwitchView: (view: WorkspaceView) => void;
  onEntryUpdated: (entry: Entry) => void;
  onEntryDeleted: (id: string) => void;
}) {
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [calendarAnchor, setCalendarAnchor] = useState(localDate());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [editMessage, setEditMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [processingPhotos, setProcessingPhotos] = useState(false);

  const availableTags = useMemo(() => Array.from(new Set([...builtInTags, ...entries.flatMap((entry) => entry.tags)])), [entries]);
  const filteredEntries = useMemo(() => filterTags.length === 0 ? entries : entries.filter((entry) => filterTags.every((tag) => entry.tags.includes(tag))), [entries, filterTags]);
  const entriesByDate = useMemo(() => {
    const grouped = new Map<string, Entry[]>();
    filteredEntries.forEach((entry) => grouped.set(entry.entryDate, [...(grouped.get(entry.entryDate) ?? []), entry]));
    return grouped;
  }, [filteredEntries]);

  const monthAnchor = dateFromKey(calendarAnchor);
  const monthStart = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1, 12);
  const monthGridStart = addDays(monthStart, -monthStart.getDay());
  const monthDays = Array.from({ length: 42 }, (_, index) => addDays(monthGridStart, index));
  const weekStart = startOfWeek(dateFromKey(calendarAnchor));
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  function shiftCalendar(amount: number) {
    const anchor = dateFromKey(calendarAnchor);
    if (view === "month") anchor.setMonth(anchor.getMonth() + amount, 1);
    else anchor.setDate(anchor.getDate() + amount * 7);
    setCalendarAnchor(dateKey(anchor));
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

  async function removeEntry(id: string) {
    if (!window.confirm("确定删除这篇记录吗？")) return;
    const response = await fetch(`/api/entries/${id}`, { method: "DELETE" });
    if (response.ok) onEntryDeleted(id);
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
      setEditingId(null);
      setEditDraft(null);
      onEntryUpdated(data.entry);
    } catch {
      setEditMessage("修改没有保存成功，请再试一次。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="memories-view">
      <div className="memory-toolbar">
        <div>
          <p>共收藏了 <strong>{entries.length}</strong> 个日常片段</p>
          <small>{view === "memories" ? "全部日记" : view === "month" ? "月历视图" : "周视图"}</small>
        </div>
        <button onClick={() => onSwitchView("write")}><PenLine size={15} aria-hidden="true" /> 写下今天</button>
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
  );
}
