export type ThemeId = "meadow" | "academy" | "forest" | "shanhai" | "fengyi";
export type MotionLevel = "off" | "gentle" | "standard";
export type SaveEffect = "leaf" | "spark" | "firefly" | "ink" | "gold";

export type JournalTheme = {
  id: ThemeId;
  name: string;
  subtitle: string;
  description: string;
  palette: [string, string, string];
  ornament: string;
  saveEffect: SaveEffect;
  soundscape: string | null;
};

export const journalThemes: JournalTheme[] = [
  {
    id: "meadow",
    name: "拾光原野",
    subtitle: "晨光与鼠尾草",
    description: "亚麻纸、嫩叶与清晨的风",
    palette: ["#758d7f", "#f3eee3", "#d9a88e"],
    ornament: "leaf",
    saveEffect: "leaf",
    soundscape: null,
  },
  {
    id: "academy",
    name: "英伦魔法学院",
    subtitle: "烛火与古籍",
    description: "原创学院书房、星图与羽毛笔",
    palette: ["#2d2525", "#c7a96b", "#6d3440"],
    ornament: "star",
    saveEffect: "spark",
    soundscape: null,
  },
  {
    id: "forest",
    name: "小森林",
    subtitle: "木屋与萤火",
    description: "林间木纹、植物图鉴与拍立得",
    palette: ["#344e3b", "#d9c9a9", "#b66f47"],
    ornament: "firefly",
    saveEffect: "firefly",
    soundscape: null,
  },
  {
    id: "shanhai",
    name: "山海问道",
    subtitle: "宣纸与远山",
    description: "水墨留白、青玉与云岚",
    palette: ["#354b49", "#eee9dc", "#7f9a8c"],
    ornament: "cloud",
    saveEffect: "ink",
    soundscape: null,
  },
  {
    id: "fengyi",
    name: "凤仪天下",
    subtitle: "玄黑与宫红",
    description: "丝绢暗纹、朱砂与旧金",
    palette: ["#241b1b", "#9b342d", "#b89552"],
    ornament: "petal",
    saveEffect: "gold",
    soundscape: null,
  },
];

export const defaultThemeId: ThemeId = "meadow";

export function getTheme(id: ThemeId) {
  return journalThemes.find((theme) => theme.id === id) ?? journalThemes[0];
}
