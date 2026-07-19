"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Archive, BookOpenText, CalendarDays, Castle, CloudRain, CloudSnow, Columns3, Feather, MapPin, Moon, PenLine, RefreshCw, SlidersHorizontal, Sparkles, Sun, Volume2, VolumeX, X } from "lucide-react";
import { SaveEffect } from "./theme/theme-config";
import { soundscapeManager } from "./theme/soundscape-manager";
import { WorldSceneView } from "./components/world-scene";
import { JournalEditor } from "./components/journal-editor";
import { MemoriesWorkspace, type WorkspaceView } from "./components/memories-workspace";
import { addDays, dateFromKey, dateKey, type Entry, localDate } from "./lib/journal";

export type WeatherKind = "off" | "snow" | "rain";
export type WorldScene = "grounds" | "hall" | "classroom" | "archive" | "bedroom" | "desk";
type PaperStyle = "soft" | "crumpled";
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

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<WorkspaceView>("write");
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [paperStyle, setPaperStyle] = useState<PaperStyle>("soft");
  const [currentScene, setCurrentScene] = useState<WorldScene>("grounds");
  const [worldTime, setWorldTime] = useState<"day" | "night">("day");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(0.34);
  const [weatherKind, setWeatherKind] = useState<WeatherKind>("snow");
  const [weatherSize, setWeatherSize] = useState(5);
  const [weatherDensity, setWeatherDensity] = useState(16);
  const [weatherSpeed, setWeatherSpeed] = useState(5);
  const [weatherPanelOpen, setWeatherPanelOpen] = useState(false);
  const [weatherLocation, setWeatherLocation] = useState<WeatherLocation | null>(null);
  const [liveWeather, setLiveWeather] = useState<LiveWeather | null>(null);
  const [weatherSyncing, setWeatherSyncing] = useState(false);
  const [weatherError, setWeatherError] = useState("");
  const [backdropReady, setBackdropReady] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [lowPerformance, setLowPerformance] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [saveBurst, setSaveBurst] = useState<SaveEffect | null>(null);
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

  // Persist local-only settings. Audio sync lives in separate effects below so
  // changing paper style or weather does not restart the soundscape.
  useEffect(() => {
    if (!settingsHydrated.current) return;
    localStorage.setItem("magic-academy-settings-v1", JSON.stringify({ worldTime, soundEnabled, ambientVolume, weatherKind, weatherSize, weatherDensity, weatherSpeed, paperStyle }));
  }, [worldTime, soundEnabled, ambientVolume, weatherKind, weatherSize, weatherDensity, weatherSpeed, paperStyle]);

  useEffect(() => {
    soundscapeManager.setWorldTime(worldTime);
  }, [worldTime]);

  useEffect(() => {
    soundscapeManager.setWorkspaceOpen(workspaceOpen);
  }, [workspaceOpen]);

  useEffect(() => {
    soundscapeManager.setVolume(ambientVolume);
  }, [ambientVolume]);

  useEffect(() => {
    void soundscapeManager.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (!backdropReady) return;
    const timer = window.setTimeout(() => setIntroComplete(true), 420);
    return () => window.clearTimeout(timer);
  }, [backdropReady]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const device = navigator as Navigator & { deviceMemory?: number };
      setLowPerformance((device.deviceMemory ?? 8) <= 4 || navigator.hardwareConcurrency <= 4);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const update = () => setPageHidden(document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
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

  const handleEntryCreated = useCallback((entry: Entry) => {
    setEntries((current) => [entry, ...current]);
    celebrateSave();
  }, []);

  const handleEntryUpdated = useCallback((entry: Entry) => {
    setEntries((current) => current.map((item) => item.id === entry.id ? entry : item).sort((a, b) => b.entryDate.localeCompare(a.entryDate) || b.createdAt.localeCompare(a.createdAt)));
    celebrateSave();
  }, []);

  const handleEntryDeleted = useCallback((id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const handleBackdropReady = useCallback(() => setBackdropReady(true), []);

  function openWorkspace(nextView: WorkspaceView) {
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

  async function loadEntries() {
    try {
      const response = await fetch("/api/entries", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { entries: Entry[] };
      setEntries(data.entries);
    } catch {
      // The workspace surfaces its own empty state; nothing else to do here.
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void loadEntries(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const recentToday = localDate();
  const recentWeekStart = dateKey(addDays(dateFromKey(recentToday), -6));
  const recentEntries = entries.filter((entry) => entry.entryDate >= recentWeekStart && entry.entryDate <= recentToday);

  const loadingProgress = backdropReady ? 100 : 42;
  const activeScene = worldScenes[currentScene];
  const weatherVisibleHere = currentScene === "grounds" || currentScene === "desk";

  return (
    <main
      className={`app-shell magic-world${workspaceOpen ? " workspace-open" : ""}${introComplete ? " scene-ready" : ""}${lowPerformance ? " low-performance" : ""}${pageHidden ? " page-hidden" : ""}`}
      data-time={worldTime}
      data-scene={currentScene}
    >
      <WorldSceneView
        scene={currentScene}
        sceneImage={activeScene.image}
        sceneAlt={activeScene.alt}
        sceneLabel={activeScene.title.join("，")}
        worldTime={worldTime}
        weatherKind={weatherKind}
        weatherSize={weatherSize}
        weatherDensity={weatherDensity}
        weatherSpeed={weatherSpeed}
        lowPerformance={lowPerformance}
        onBackdropReady={handleBackdropReady}
      />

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
        <p><span /> JOURNAL OF THE WEEK</p>
        <h2>最近记录</h2>
        <div className="recent-journal">
          <div><span>近七天</span><small>{recentEntries.length} 篇手帐</small></div>
          {loading ? (
            <p>正在翻阅记忆……</p>
          ) : recentEntries.length > 0 ? recentEntries.map((entry) => (
            <button type="button" key={entry.id} onClick={() => openWorkspace("memories")}>
              <span>{entry.mood}</span>
              <span><strong>{entry.title || "无题日常"}</strong><small>{entry.content || "用一张照片记住了这一天"}</small></span>
              <time>{entry.entryDate.slice(5).replace("-", ".")}</time>
            </button>
          )) : (
            <p>最近七天还没有记录，写下今天的第一篇吧。</p>
          )}
        </div>
        <button className="today-course-link" type="button" onClick={() => openWorkspace("memories")}>翻阅全部记录 <span>→</span></button>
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
          <JournalEditor entries={entries} onEntrySaved={handleEntryCreated} onOpenMemories={() => setView("memories")} />
        ) : (
          <MemoriesWorkspace
            entries={entries}
            loading={loading}
            view={view}
            onSwitchView={setView}
            onEntryUpdated={handleEntryUpdated}
            onEntryDeleted={handleEntryDeleted}
          />
        )}
      </section>
    </main>
  );
}
