"use client";

import { KeyboardEvent, useEffect, useMemo, useState } from "react";
import { builtInTags } from "../lib/journal";

export function TagInput({ value, onChange, compact = false }: { value: string[]; onChange: (tags: string[]) => void; compact?: boolean }) {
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

export function NewPhotoPreviews({ files, onRemove }: { files: File[]; onRemove: (index: number) => void }) {
  const items = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files]);
  useEffect(() => () => items.forEach((item) => URL.revokeObjectURL(item.url)), [items]);
  return (
    <div className={`preview-grid edit-preview-grid count-${Math.min(items.length, 3)}`}>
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
