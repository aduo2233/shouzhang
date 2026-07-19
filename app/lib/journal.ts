export type Photo = { id: string; url: string; name: string };
export type Entry = {
  id: string;
  entryDate: string;
  title: string;
  content: string;
  mood: string;
  tags: string[];
  photos: Photo[];
  createdAt: string;
};
export type EditDraft = Pick<Entry, "entryDate" | "title" | "content" | "mood" | "tags"> & {
  keptPhotos: Photo[];
  newFiles: File[];
};

export const moods = [
  { emoji: "☀️", label: "明朗" },
  { emoji: "🌿", label: "平静" },
  { emoji: "✨", label: "惊喜" },
  { emoji: "🌧️", label: "低落" },
  { emoji: "🌙", label: "疲惫" },
];
export const builtInTags = ["日常", "家人", "美食", "旅行", "工作", "阅读", "运动", "宅家", "小确幸", "纪念日"];
export const weekDayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function dateKey(value: Date) {
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 10);
}

export function dateFromKey(value: string) {
  return new Date(`${value}T12:00:00`);
}

export function startOfWeek(value: Date) {
  const result = new Date(value);
  const day = result.getDay() || 7;
  result.setDate(result.getDate() - day + 1);
  result.setHours(12, 0, 0, 0);
  return result;
}

export function addDays(value: Date, amount: number) {
  const result = new Date(value);
  result.setDate(result.getDate() + amount);
  return result;
}

export function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function readableDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date(`${value}T12:00:00`));
}

export async function compressPhoto(file: File) {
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
