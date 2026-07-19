export type ThemeId = "academy";
export type PlannedThemeId = "shanhai" | "fengyi" | "forest";
export type MotionLevel = "off" | "gentle" | "standard";
export type SaveEffect = "leaf" | "spark" | "firefly" | "ink" | "gold";

export type WorldAssetManifest = {
  poster: string;
  dayScene?: string;
  nightScene?: string;
  ambientDay?: string;
  ambientNight?: string;
};

export type WorldTheme = {
  id: ThemeId;
  name: string;
  subtitle: string;
  description: string;
  palette: [string, string, string];
  ornament: string;
  saveEffect: SaveEffect;
  soundscape: string | null;
  entrances: readonly string[];
  assets: WorldAssetManifest;
  status: "active";
};

export type JournalTheme = WorldTheme;

export type PlannedWorld = {
  id: PlannedThemeId;
  name: string;
  sceneConcept: string;
  workspaceMetaphor: string;
  entrances: readonly string[];
  status: "interface-only";
  assets: WorldAssetManifest;
};

export const journalThemes: WorldTheme[] = [{
  id: "academy",
  name: "英伦魔法学院",
  subtitle: "艾尔登霍尔",
  description: "湖畔古堡、远塔、雾气与会发光的记忆藏馆",
  palette: ["#08131d", "#c9a866", "#6b3a35"],
  ornament: "star",
  saveEffect: "spark",
  soundscape: "/assets/themes/magic-academy/audio/ambient-day-birds.mp3",
  entrances: ["城堡大厅", "魔法课程表", "记忆藏馆", "魔法日记"],
  assets: {
    poster: "/assets/themes/magic-academy/images/castle-poster.avif",
    dayScene: "/assets/themes/magic-academy/images/castle-day.avif",
    nightScene: "/assets/themes/magic-academy/images/castle-night.avif",
    ambientDay: "/assets/themes/magic-academy/audio/ambient-day-birds.mp3",
    ambientNight: "/assets/themes/magic-academy/audio/ambient-night-owl.mp3",
  },
  status: "active",
}];

// Future worlds intentionally expose structure only. They do not import assets or reuse the academy composition.
export const plannedWorlds: PlannedWorld[] = [
  { id: "shanhai", name: "山海问道", sceneConcept: "云海浮空仙山与问道亭", workspaceMetaphor: "宣纸卷轴", entrances: ["洞府", "藏经阁", "问道台", "修行历"], status: "interface-only", assets: { poster: "" } },
  { id: "fengyi", name: "凤仪天下", sceneConcept: "深宫城楼、御花园与夜宴宫灯", workspaceMetaphor: "御案奏折", entrances: ["御书房", "起居注", "宫廷历", "御览卷宗"], status: "interface-only", assets: { poster: "" } },
  { id: "forest", name: "小森林", sceneConcept: "林间木屋、树影与雨夜窗景", workspaceMetaphor: "木桌自然观察本", entrances: ["木屋手记", "森林日历", "植物图鉴", "记忆相册"], status: "interface-only", assets: { poster: "" } },
];

export const defaultThemeId: ThemeId = "academy";

export function getTheme(id: ThemeId) {
  return journalThemes.find((theme) => theme.id === id) ?? journalThemes[0];
}
