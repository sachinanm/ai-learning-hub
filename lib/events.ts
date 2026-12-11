import "server-only";
import { paths } from "./config";
import { readDocs } from "./vault";

export type EventData = { title?: string; date?: string; time?: string; duration?: number; kind?: string; link?: string };

export async function getEvents() {
  const docs = await readDocs<EventData>(paths.events, 300);
  return docs
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d.data.date ?? "")))
    .sort((a, b) => `${a.data.date}${a.data.time ?? ""}`.localeCompare(`${b.data.date}${b.data.time ?? ""}`));
}
