"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { compressPhoto, type Entry, localDate, moods } from "../lib/journal";
import { soundscapeManager } from "../theme/soundscape-manager";
import { TagInput } from "./tag-input";

export function JournalEditor({ entries, onEntrySaved, onOpenMemories }: {
  entries: Entry[];
  onEntrySaved: (entry: Entry) => void;
  onOpenMemories: () => void;
}) {
  const [date, setDate] = useState(localDate());
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("🌿");
  const [tags, setTags] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const contentInput = useRef<HTMLTextAreaElement>(null);

  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );

  useEffect(() => {
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [previews]);

  const todayEntry = entries.find((entry) => entry.entryDate === date);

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
      setTitle("");
      setContent("");
      setTags([]);
      setFiles([]);
      setMessage("已经好好收进手帐里了。");
      onEntrySaved(data.entry);
    } catch {
      setMessage("这次没有保存成功，请再试一次。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="write-layout">
      <form className="journal-card" onSubmit={saveEntry}>
        <span className="journal-paper-texture" aria-hidden="true" />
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
          onFocus={() => soundscapeManager.playUi("write", 0.5)}
          placeholder="写下今天发生的事、一个念头，或者此刻的感受……"
          aria-label="手帐内容"
        />

        {previews.length > 0 && (
          <div className={`preview-grid count-${Math.min(previews.length, 3)}`}>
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
            <button className="mini-entry" onClick={onOpenMemories}>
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
  );
}
