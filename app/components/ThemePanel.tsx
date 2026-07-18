"use client";

import { Check, ChevronDown, Focus, PanelLeftClose, PanelLeftOpen, Settings2, Volume2, VolumeX, Waves } from "lucide-react";
import { JournalTheme, journalThemes, MotionLevel, ThemeId } from "../theme/theme-config";

type Props = {
  open: boolean;
  currentTheme: ThemeId;
  motion: MotionLevel;
  ambient: boolean;
  volume: number;
  collapsed: boolean;
  activeTheme: JournalTheme;
  onToggleOpen: () => void;
  onThemeChange: (theme: ThemeId) => void;
  onMotionChange: (motion: MotionLevel) => void;
  onAmbientChange: (enabled: boolean) => void;
  onVolumeChange: (volume: number) => void;
  onToggleSidebar: () => void;
  onFocus: () => void;
};

export function ThemePanel(props: Props) {
  const hasAudio = Boolean(props.activeTheme.soundscape);
  return (
    <div className={`theme-control${props.open ? " open" : ""}`}>
      <button className="theme-trigger" type="button" onClick={props.onToggleOpen} aria-expanded={props.open} aria-label="打开主题与氛围设置">
        <span className="theme-trigger-swatch" style={{ background: `linear-gradient(135deg, ${props.activeTheme.palette[0]}, ${props.activeTheme.palette[2]})` }} />
        <span><small>当前主题</small><strong>{props.activeTheme.name}</strong></span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {props.open && (
        <section className="theme-popover" aria-label="主题与氛围设置">
          <header><div><small>沉浸式主题</small><h2>换一种心境书写</h2></div><Settings2 size={19} /></header>
          <div className="theme-grid">
            {journalThemes.map((theme) => (
              <button key={theme.id} type="button" className={props.currentTheme === theme.id ? "selected" : ""} onClick={() => props.onThemeChange(theme.id)}>
                <span className="theme-preview" style={{ background: `linear-gradient(135deg, ${theme.palette[0]} 0 45%, ${theme.palette[1]} 45% 74%, ${theme.palette[2]} 74%)` }}><i>{theme.ornament === "leaf" ? "⌁" : theme.ornament === "star" ? "✦" : theme.ornament === "firefly" ? "·" : theme.ornament === "cloud" ? "〰" : "❖"}</i></span>
                <span><strong>{theme.name}</strong><small>{theme.subtitle}</small></span>
                {props.currentTheme === theme.id && <Check size={14} aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div className="setting-block">
            <div className="setting-label"><Waves size={16} /><span><strong>动效强度</strong><small>跟随你的书写节奏</small></span></div>
            <div className="segmented-control">
              {(["off", "gentle", "standard"] as MotionLevel[]).map((level) => <button type="button" key={level} className={props.motion === level ? "active" : ""} onClick={() => props.onMotionChange(level)}>{level === "off" ? "关闭" : level === "gentle" ? "轻柔" : "标准"}</button>)}
            </div>
          </div>
          <div className="setting-block sound-setting">
            <div className="setting-label">{props.ambient ? <Volume2 size={16} /> : <VolumeX size={16} />}<span><strong>环境音</strong><small>{hasAudio ? "离开页面会自动暂停" : "音源尚未添加，设置会保留"}</small></span></div>
            <button className={`switch${props.ambient ? " on" : ""}`} type="button" onClick={() => props.onAmbientChange(!props.ambient)} aria-label="开关环境音"><i /></button>
            <input type="range" min="0" max="1" step="0.05" value={props.volume} onChange={(event) => props.onVolumeChange(Number(event.target.value))} aria-label="环境音音量" disabled={!props.ambient || !hasAudio} />
          </div>
          <div className="panel-actions">
            <button type="button" onClick={props.onToggleSidebar}>{props.collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}{props.collapsed ? "展开侧栏" : "收起侧栏"}</button>
            <button type="button" onClick={props.onFocus}><Focus size={16} />专注书写</button>
          </div>
        </section>
      )}
    </div>
  );
}
