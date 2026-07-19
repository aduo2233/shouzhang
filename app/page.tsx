"use client";

import Image from "next/image";
import { ChangeEvent, CSSProperties, FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { Archive, BookOpenText, CalendarDays, Castle, CloudRain, CloudSnow, Columns3, Feather, ImagePlus, MapPin, Moon, PenLine, RefreshCw, SlidersHorizontal, Sparkles, Sun, Volume2, VolumeX, X } from "lucide-react";
import { SaveEffect } from "./theme/theme-config";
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
type WeatherKind = "off" | "snow" | "rain";
type WorldScene = "grounds" | "hall" | "classroom" | "archive" | "bedroom" | "desk";
type PaperStyle = "soft" | "crumpled";
type ParticleStyle = CSSProperties & Record<`--${string}`, string>;
type WeatherLocation = { latitude: number; longitude: number };
type LiveWeather = {
  timezone: string;
  observedAt: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  rain: number;
  snowfall: number;
  weatherCode: number;
  description: string;
  cloudCover: number;
  windSpeed: number;
  windGusts: number;
  isDay: boolean;
};

const worldScenes: Record<WorldScene, { image: string | null; alt: string; kicker: string; title: [string, string]; description: string }> = {
  grounds: {
    image: null,
    alt: "湖畔英伦魔法学院与远处群山",
    kicker: "THE WORLD OF ELDENHALL",
    title: ["艾尔登霍尔", "英伦魔法学院"],
    description: "沿湖畔石阶前行，或从上方入口进入学院。",
  },
  hall: {
    image: "/assets/themes/magic-academy/images/interior-hall.avif",
    alt: "有漂浮灯球、室内植物和中央楼梯的魔法学院大厅",
    kicker: "THE LANTERN HALL",
    title: ["浮光门厅", "城堡大厅"],
    description: "跟随蓝金导向符文，开始今日的学院生活。",
  },
  classroom: {
    image: "/assets/themes/magic-academy/images/interior-classroom.avif",
    alt: "有悬浮天象仪、魔法植物和黄铜仪器的学院课程室",
    kicker: "THE CELESTIAL CLASSROOM",
    title: ["天象与草木", "魔法课程室"],
    description: "观察星辰运行，然后展开你的本月课程表。",
  },
  archive: {
    image: "/assets/themes/magic-academy/images/interior-archive.avif",
    alt: "有环形书架、记忆光球和水镜台的学院记忆藏馆",
    kicker: "THE MEMORY ROTUNDA",
    title: ["时光与回声", "记忆藏馆"],
    description: "每颗光球都守着一段日常，等你重新翻阅。",
  },
  bedroom: {
    image: "/assets/themes/magic-academy/images/interior-bedroom.avif",
    alt: "有舒适的床、壁炉和面向湖畔学院窗景书桌的私人卧室",
    kicker: "MY ROOM AT ELDENHALL",
    title: ["月窗与墨水", "我的私人卧室"],
    description: "关上房门，坐到窗前的书桌旁，只把今晚留给自己。",
  },
  desk: {
    image: "/assets/themes/magic-academy/images/interior-bedroom-desk.avif",
    alt: "坐在书桌前看向展开的本子、魔法杖、笔墨和窗外湖畔学院",
    kicker: "THE WINDOW DESK",
    title: ["窗前书桌", "坐下来写日记"],
    description: "本子已经摊开，墨水和魔法杖都在手边。",
  },
};

function presetFromLiveWeather(weather: LiveWeather) {
  const snowCodes = [71, 73, 75, 77, 85, 86];
  const rainCodes = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
  const kind: WeatherKind = weather.snowfall > 0 || snowCodes.includes(weather.weatherCode)
    ? "snow"
    : weather.rain > 0 || weather.precipitation > 0 || rainCodes.includes(weather.weatherCode)
      ? "rain"
      : "off";
  const amount = Math.max(weather.precipitation, kind === "snow" ? weather.snowfall : weather.rain);
  const density = Math.min(80, Math.max(16, Math.round((24 + amount * 28) / 4) * 4));
  const size = Math.min(10, Math.max(3, Math.round((kind === "snow" ? 4.5 : 3.5) + amount * 1.2)));
  const speed = Math.min(10, Math.max(2, Math.round(3 + amount * 1.4 + weather.windSpeed / 18)));
  return { kind, density, size, speed };
}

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
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [paperStyle, setPaperStyle] = useState<PaperStyle>("soft");
  const [currentScene, setCurrentScene] = useState<WorldScene>("grounds");
  const [worldTime, setWorldTime] = useState<"day" | "night">("day");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(0.34);
  const [weatherKind, setWeatherKind] = useState<WeatherKind>("snow");
  const [weatherSize, setWeatherSize] = useState(5);
  const [weatherDensity, setWeatherDensity] = useState(28);
  const [weatherSpeed, setWeatherSpeed] = useState(5);
  const [weatherPanelOpen, setWeatherPanelOpen] = useState(false);
  const [weatherLocation, setWeatherLocation] = useState<WeatherLocation | null>(null);
  const [liveWeather, setLiveWeather] = useState<LiveWeather | null>(null);
  const [weatherSyncing, setWeatherSyncing] = useState(false);
  const [weatherError, setWeatherError] = useState("");
  const [assetsReady, setAssetsReady] = useState(0);
  const [introComplete, setIntroComplete] = useState(false);
  const [lowPerformance, setLowPerformance] = useState(false);
  const [saveBurst, setSaveBurst] = useState<SaveEffect | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const contentInput = useRef<HTMLTextAreaElement>(null);
  const settingsHydrated = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem("magic-academy-settings-v1") ?? "null") as Partial<{ worldTime: "day" | "night"; soundEnabled: boolean; ambientVolume: number; weatherKind: WeatherKind; weatherSize: number; weatherDensity: number; weatherSpeed: number; paperStyle: PaperStyle }> | null;
        settingsHydrated.current = true;
        if (!saved) return;
        if (saved.worldTime) setWorldTime(saved.worldTime);
        if (typeof saved.soundEnabled === "boolean") setSoundEnabled(saved.soundEnabled);
        if (typeof saved.ambientVolume === "number") setAmbientVolume(saved.ambientVolume);
        if (saved.weatherKind) setWeatherKind(saved.weatherKind);
        if (typeof saved.weatherSize === "number") setWeatherSize(saved.weatherSize);
        if (typeof saved.weatherDensity === "number") setWeatherDensity(saved.weatherDensity);
        if (typeof saved.weatherSpeed === "number") setWeatherSpeed(saved.weatherSpeed);
        if (saved.paperStyle === "soft" || saved.paperStyle === "crumpled") setPaperStyle(saved.paperStyle);
      } catch { /* Ignore invalid local-only preferences. */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!settingsHydrated.current) return;
    localStorage.setItem("magic-academy-settings-v1", JSON.stringify({ worldTime, soundEnabled, ambientVolume, weatherKind, weatherSize, weatherDensity, weatherSpeed, paperStyle }));
    soundscapeManager.setWorldTime(worldTime);
    soundscapeManager.setWorkspaceOpen(workspaceOpen);
    soundscapeManager.setVolume(ambientVolume);
    void soundscapeManager.setEnabled(soundEnabled);
  }, [worldTime, soundEnabled, ambientVolume, workspaceOpen, weatherKind, weatherSize, weatherDensity, weatherSpeed, paperStyle]);

  useEffect(() => {
    if (assetsReady < 2) return;
    const timer = window.setTimeout(() => setIntroComplete(true), 420);
    return () => window.clearTimeout(timer);
  }, [assetsReady]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const device = navigator as Navigator & { deviceMemory?: number };
      setLowPerformance((device.deviceMemory ?? 8) <= 4 || navigator.hardwareConcurrency <= 4);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const location = weatherLocation;
    if (!location) return;
    let active = true;

    async function syncWeather() {
      setWeatherSyncing(true);
      setWeatherError("");
      try {
        const response = await fetch(`/api/weather?lat=${location.latitude}&lon=${location.longitude}`, { cache: "no-store" });
        if (!response.ok) throw new Error("weather unavailable");
        const data = await response.json() as { weather: LiveWeather };
        if (!active) return;
        const preset = presetFromLiveWeather(data.weather);
        setLiveWeather(data.weather);
        setWeatherKind(preset.kind);
        if (preset.kind !== "off") {
          setWeatherDensity(preset.density);
          setWeatherSize(preset.size);
          setWeatherSpeed(preset.speed);
        }
        setWorldTime(data.weather.isDay ? "day" : "night");
      } catch {
        if (active) setWeatherError("暂时没能读取当地天气，手动设置仍可使用。");
      } finally {
        if (active) setWeatherSyncing(false);
      }
    }

    void syncWeather();
    const timer = window.setInterval(() => void syncWeather(), 15 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [weatherLocation]);

  function requestLocalWeather() {
    setWeatherError("");
    if (!navigator.geolocation) {
      setWeatherError("当前浏览器不支持位置服务。");
      return;
    }
    setWeatherSyncing(true);
    navigator.geolocation.getCurrentPosition(
      (position) => setWeatherLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => {
        setWeatherSyncing(false);
        setWeatherError("未获得位置权限，你可以继续使用手动天气。");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60 * 1000 },
    );
  }

  function celebrateSave() {
    setSaveBurst("spark");
    soundscapeManager.playUi("save", 1.1);
    window.setTimeout(() => setSaveBurst(null), 1200);
  }

  function openWorkspace(nextView: typeof view) {
    if (nextView === "write") setCurrentScene("desk");
    setView(nextView);
    setWorkspaceOpen(true);
    soundscapeManager.playUi(workspaceOpen ? "page" : "unroll", workspaceOpen ? 0.7 : 1);
  }

  function closeWorkspace() {
    setWorkspaceOpen(false);
    soundscapeManager.playUi("page", 0.7);
  }

  function changeWorldScene(nextScene: WorldScene) {
    setWorkspaceOpen(false);
    setWeatherPanelOpen(false);
    setCurrentScene(nextScene);
    soundscapeManager.playUi("open", 0.72);
  }

  function toggleWorldTime() {
    const next = worldTime === "day" ? "night" : "day";
    setWorldTime(next);
    soundscapeManager.playUi("time", 0.9);
  }

  async function toggleSound() {
    const next = !soundEnabled;
    setSoundEnabled(next);
    await soundscapeManager.setEnabled(next);
    if (next) {
      soundscapeManager.playUi("theme", 0.4);
      window.setTimeout(() => soundscapeManager.playUi("bell", 0.12), 650);
    }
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
  const recentEntries = entries.slice(0, 2);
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

  const loadingProgress = Math.min(100, 18 + assetsReady * 41);
  const activeScene = worldScenes[currentScene];
  const weatherVisibleHere = currentScene === "grounds" || currentScene === "desk";
  const particleCount = weatherKind === "off" ? 0 : Math.min(weatherDensity, lowPerformance ? 24 : 80);
  const weatherParticles = Array.from({ length: particleCount }, (_, index) => {
    const duration = (11 - weatherSpeed) * (weatherKind === "rain" ? 0.42 : 1.18) * (0.82 + (index % 7) * 0.045);
    return {
      id: index,
      style: {
        "--particle-left": `${(index * 37 + 11) % 101}%`,
        "--particle-size": `${weatherSize * (0.72 + (index % 5) * 0.11)}px`,
        "--particle-rain-width": `${Math.max(1, weatherSize * .18)}px`,
        "--particle-rain-length": `${weatherSize * 5.5}px`,
        "--particle-delay": `${-((index * 0.67) % Math.max(duration, 1))}s`,
        "--particle-duration": `${Math.max(weatherKind === "rain" ? .55 : 2.2, duration)}s`,
        "--particle-drift": `${((index * 29) % 82) - 41}px`,
        "--particle-opacity": `${0.38 + (index % 6) * 0.075}`,
      } as ParticleStyle,
    };
  });

  return (
    <main
      className={`app-shell magic-world${workspaceOpen ? " workspace-open" : ""}${introComplete ? " scene-ready" : ""}${lowPerformance ? " low-performance" : ""}`}
      data-time={worldTime}
      data-scene={currentScene}
    >
      <div className="world-scene" aria-label={`${activeScene.title.join("，")}场景`}>
        <div
          className="world-backdrop poster-layer"
          aria-hidden="true"
          style={activeScene.image ? { backgroundImage: `linear-gradient(rgba(8,14,18,.1),rgba(8,14,18,.1)),url('${activeScene.image}')` } : undefined}
        />
        {currentScene === "grounds" ? (
          <>
            <Image
              className="world-backdrop day-backdrop"
              src="/assets/themes/magic-academy/images/castle-day.avif"
              alt="湖畔英伦魔法学院与晴空远山"
              fill
              priority
              unoptimized
              sizes="100vw"
              onLoad={() => setAssetsReady((current) => Math.min(2, current + 1))}
              onError={() => setAssetsReady((current) => Math.min(2, current + 1))}
            />
            <Image
              className="world-backdrop night-backdrop"
              src="/assets/themes/magic-academy/images/castle-night.avif"
              alt="有飞行学员、灯船和魔法光迹的湖畔学院夜景"
              fill
              priority
              unoptimized
              sizes="100vw"
              onLoad={() => setAssetsReady((current) => Math.min(2, current + 1))}
              onError={() => setAssetsReady((current) => Math.min(2, current + 1))}
            />
          </>
        ) : activeScene.image ? (
          <Image
            key={currentScene}
            className="world-backdrop interior-backdrop"
            src={activeScene.image}
            alt={activeScene.alt}
            fill
            unoptimized
            sizes="100vw"
          />
        ) : null}
        <div className="sky-grade" aria-hidden="true" />
        <div className="moon-orb" aria-hidden="true" />
        <div className="cloud-bank cloud-bank-far" aria-hidden="true" />
        <div className="cloud-bank cloud-bank-near" aria-hidden="true" />
        <div className="castle-window-lights" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
        <div className="lake-haze" aria-hidden="true" />
        <div className="star-field" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} />)}</div>
        <div className={`weather-layer ${weatherKind}`} aria-hidden="true">
          {weatherParticles.map((particle) => <i key={particle.id} style={particle.style} />)}
        </div>
        <div className="foreground-trees foreground-left" aria-hidden="true" />
        <div className="foreground-trees foreground-right" aria-hidden="true" />
        <div className="stone-balustrade" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      </div>

      {!introComplete && (
        <div className="world-loader" role="status" aria-live="polite">
          <span className="loader-sigil"><Sparkles size={24} /></span>
          <p>正在穿过学院结界</p>
          <div><i style={{ width: `${loadingProgress}%` }} /></div>
          <small>{loadingProgress}% · 正在点亮远塔</small>
        </div>
      )}

      <header className="world-topbar">
        <button className="world-mark" type="button" onClick={() => changeWorldScene("grounds")} onMouseEnter={() => soundscapeManager.playUi("hover", 0.5)}>
          <span><Castle size={19} /></span>
          <strong>ELDENHALL</strong>
          <small>艾尔登霍尔学院</small>
        </button>
        <nav className="world-nav" aria-label="学院世界导航">
          <button className={!workspaceOpen && currentScene === "hall" ? "active" : ""} aria-current={!workspaceOpen && currentScene === "hall" ? "page" : undefined} type="button" onClick={() => changeWorldScene("hall")} onMouseEnter={() => soundscapeManager.playUi("hover", 0.45)}><Castle size={16} />城堡大厅</button>
          <button className={!workspaceOpen && currentScene === "classroom" ? "active" : ""} aria-current={!workspaceOpen && currentScene === "classroom" ? "page" : undefined} type="button" onClick={() => changeWorldScene("classroom")} onMouseEnter={() => soundscapeManager.playUi("hover", 0.45)}><CalendarDays size={16} />魔法课程表</button>
          <button className={!workspaceOpen && currentScene === "archive" ? "active" : ""} aria-current={!workspaceOpen && currentScene === "archive" ? "page" : undefined} type="button" onClick={() => changeWorldScene("archive")} onMouseEnter={() => soundscapeManager.playUi("hover", 0.45)}><Archive size={16} />记忆藏馆</button>
          <button className={!workspaceOpen && (currentScene === "bedroom" || currentScene === "desk") ? "active" : ""} aria-current={!workspaceOpen && (currentScene === "bedroom" || currentScene === "desk") ? "page" : undefined} type="button" onClick={() => changeWorldScene("bedroom")} onMouseEnter={() => soundscapeManager.playUi("hover", 0.45)}><Feather size={16} />魔法日记</button>
        </nav>
        <div className="world-controls">
          <button className="theme-gate" type="button" aria-label="当前世界：英伦魔法学院" onClick={() => soundscapeManager.playUi("theme", 0.5)}><Sparkles size={14} /><span>英伦魔法学院</span></button>
          <div className="weather-control">
            <button type="button" onClick={() => setWeatherPanelOpen((current) => !current)} aria-label="调节天气效果" aria-expanded={weatherPanelOpen} title={currentScene === "desk" ? "调节窗外天气" : currentScene === "grounds" ? "天气效果" : "当前室内场景不显示天气"} disabled={!weatherVisibleHere}>
              {weatherKind === "rain" ? <CloudRain size={17} /> : weatherKind === "snow" ? <CloudSnow size={17} /> : <SlidersHorizontal size={17} />}
            </button>
            {weatherPanelOpen && (
              <section className="weather-popover" aria-label="天气效果设置">
                <header><span><small>WORLD WEATHER</small><strong>天气效果</strong></span><button type="button" onClick={() => setWeatherPanelOpen(false)} aria-label="关闭天气设置"><X size={15} /></button></header>
                <div className="live-weather-card" aria-live="polite">
                  {liveWeather ? (
                    <>
                      <div className="live-weather-main">
                        <span><MapPin size={13} />当前位置</span>
                        <strong>{Math.round(liveWeather.temperature)}<sup>℃</sup></strong>
                        <b>{liveWeather.description}</b>
                        <small>体感 {Math.round(liveWeather.apparentTemperature)}℃ · {liveWeather.observedAt.slice(11, 16)} 更新</small>
                      </div>
                      <div className="live-weather-metrics">
                        <span><b>{Math.round(liveWeather.humidity)}%</b>湿度</span>
                        <span><b>{liveWeather.windSpeed.toFixed(1)}</b>km/h 风</span>
                        <span><b>{liveWeather.precipitation.toFixed(1)}</b>mm 降水</span>
                      </div>
                    </>
                  ) : (
                    <p>允许定位后，可用当地实时天气驱动学院的昼夜和雨雪。</p>
                  )}
                  <button className="sync-weather-button" type="button" onClick={requestLocalWeather} disabled={weatherSyncing}>
                    <RefreshCw size={13} className={weatherSyncing ? "syncing" : ""} />{weatherSyncing ? "正在读取当地天气…" : liveWeather ? "刷新当地天气" : "同步当地实时天气"}
                  </button>
                  {weatherError && <p className="weather-error">{weatherError}</p>}
                  <small className="location-note">位置只用于当前会话查询，不会写入手帐。<br /><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">天气数据 Open-Meteo</a></small>
                </div>
                <div className="weather-modes">
                  {(["off", "snow", "rain"] as WeatherKind[]).map((kind) => (
                    <button type="button" key={kind} className={weatherKind === kind ? "active" : ""} onClick={() => setWeatherKind(kind)}>{kind === "off" ? "关闭" : kind === "snow" ? "下雪" : "下雨"}</button>
                  ))}
                </div>
                <label><span>颗粒大小 <b>{weatherSize}</b></span><input type="range" min="2" max="10" step="1" value={weatherSize} onChange={(event) => setWeatherSize(Number(event.target.value))} disabled={weatherKind === "off"} /></label>
                <label><span>密集程度 <b>{weatherDensity}</b></span><input type="range" min="8" max="80" step="4" value={weatherDensity} onChange={(event) => setWeatherDensity(Number(event.target.value))} disabled={weatherKind === "off"} /></label>
                <label><span>下落速度 <b>{weatherSpeed}</b></span><input type="range" min="1" max="10" step="1" value={weatherSpeed} onChange={(event) => setWeatherSpeed(Number(event.target.value))} disabled={weatherKind === "off"} /></label>
              </section>
            )}
          </div>
          <button type="button" onClick={toggleWorldTime} aria-label={`切换为${worldTime === "day" ? "夜晚" : "白昼"}`} title={currentScene === "grounds" ? "昼夜切换" : "室内场景不受昼夜影响"} disabled={currentScene !== "grounds"}>{worldTime === "day" ? <Moon size={17} /> : <Sun size={17} />}</button>
          <button type="button" onClick={() => void toggleSound()} aria-label={soundEnabled ? "关闭声音" : "开启声音"} title={soundEnabled ? "关闭声音" : "开启声音"}>{soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>
          <input className="world-volume" type="range" min="0" max="1" step="0.05" value={ambientVolume} onChange={(event) => setAmbientVolume(Number(event.target.value))} aria-label="环境声音音量" disabled={!soundEnabled} />
        </div>
      </header>

      {!workspaceOpen && currentScene !== "bedroom" && currentScene !== "desk" && <aside className="today-float">
        <p><span /> TODAY AT ELDENHALL</p>
        <h2>今日安排</h2>
        <ol>
          <li><time>09:30</time><span><strong>星象与潮汐</strong><small>北塔 · 观星室</small></span></li>
          <li><time>14:00</time><span><strong>古代符文研习</strong><small>旧图书馆</small></span></li>
          <li><time>19:20</time><span><strong>学院晚钟</strong><small>湖畔回廊</small></span></li>
        </ol>
        <div className="recent-journal">
          <div><span>最近记录</span><small>{entries.length} 篇手帐</small></div>
          {loading ? (
            <p>正在翻阅记忆……</p>
          ) : recentEntries.length > 0 ? recentEntries.map((entry) => (
            <button type="button" key={entry.id} onClick={() => openWorkspace("memories")}>
              <span>{entry.mood}</span>
              <span><strong>{entry.title || "无题日常"}</strong><small>{entry.content || "用一张照片记住了这一天"}</small></span>
              <time>{entry.entryDate.slice(5).replace("-", ".")}</time>
            </button>
          )) : (
            <p>还没有记录，今晚写下第一篇吧。</p>
          )}
        </div>
        <button className="today-course-link" type="button" onClick={() => openWorkspace("month")}>查看本月课程 <span>→</span></button>
      </aside>}

      {!workspaceOpen && <section className="world-title">
        <p>{activeScene.kicker}</p>
        <h1>{activeScene.title[0]}<br />{activeScene.title[1]}</h1>
        <span>{activeScene.description}</span>
        {currentScene === "hall" && <button type="button" onClick={() => changeWorldScene("grounds")}>返回湖畔 <b>→</b></button>}
        {currentScene === "classroom" && <button type="button" onClick={() => openWorkspace("month")}>展开魔法课程表 <b>→</b></button>}
        {currentScene === "archive" && <button type="button" onClick={() => openWorkspace("memories")}>翻阅我的记忆 <b>→</b></button>}
        {currentScene === "bedroom" && <button type="button" onClick={() => changeWorldScene("desk")}>坐到桌前 <b>→</b></button>}
        {currentScene === "desk" && <button type="button" onClick={() => openWorkspace("write")}>展开日记纸张 <b>→</b></button>}
      </section>}

      {!workspaceOpen && <div className="world-hint"><i>{weatherVisibleHere ? "☁" : "✦"}</i><span>{currentScene === "desk" ? "右上角可同步实时天气，雨雪只会落在窗外" : currentScene === "grounds" ? "右上角可调节雨雪、大小、密度与速度" : "点击右下角入口，展开这个空间的功能"}</span></div>}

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

      <section className="content" id="top" data-paper-style={paperStyle}>
        <header className="topbar">
          <div>
            <p className="eyebrow">THE ELDENHALL JOURNAL</p>
            <h1>{view === "write" ? "今天，想记住什么？" : view === "memories" ? "沿着时光慢慢翻阅" : view === "month" ? "把日子铺成一页月历" : "这一周，发生了什么？"}</h1>
          </div>
          <div className="topbar-actions">
            <div className="workspace-tabs" aria-label="日记工作区视图">
              <button className={view === "write" ? "active" : ""} type="button" onClick={() => { setView("write"); setCurrentScene("desk"); soundscapeManager.playUi("page", .6); }}>书写</button>
              <button className={view === "memories" ? "active" : ""} type="button" onClick={() => { setView("memories"); soundscapeManager.playUi("page", .6); }}>时光簿</button>
              <button className={view === "month" ? "active" : ""} type="button" onClick={() => { setView("month"); soundscapeManager.playUi("page", .6); }}>月视图</button>
              <button className={view === "week" ? "active" : ""} type="button" onClick={() => { setView("week"); soundscapeManager.playUi("page", .6); }}>周视图</button>
            </div>
            <div className="paper-style-picker" aria-label="纸张样式">
              <button className={paperStyle === "soft" ? "active" : ""} type="button" aria-pressed={paperStyle === "soft"} onClick={() => setPaperStyle("soft")}>柔雾纸</button>
              <button className={paperStyle === "crumpled" ? "active" : ""} type="button" aria-pressed={paperStyle === "crumpled"} onClick={() => setPaperStyle("crumpled")}>褶皱纸</button>
            </div>
            <button className="workspace-close" type="button" onClick={closeWorkspace} aria-label="合上魔法日记，返回学院"><X size={19} /> 返回世界</button>
          </div>
        </header>

        {view === "write" ? (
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
