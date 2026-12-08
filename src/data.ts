import { openDB } from "idb";
export const jobs = [
  "Belum Ditinjau",
  "Dalam Pemeriksaan",
  "Memerlukan Tindak Lanjut",
  "Selesai Ditangani",
];
export const fields = [
  "ID panel",
  "Lokasi PLTS",
  "Blok atau zona panel",
  "Nama petugas",
  "Catatan pemeriksaan",
] as const;
export type Identity = Record<(typeof fields)[number], string>;
export const emptyIdentity: Identity = {
  "ID panel": "",
  "Lokasi PLTS": "",
  "Blok atau zona panel": "",
  "Nama petugas": "",
  "Catatan pemeriksaan": "",
};
export interface Inspection {
  id: string;
  time: number;
  ident: Identity;
  index: number;
  confidence: number;
  original: string;
  aligned: string;
  overlay: string;
  alpha: number;
  verified: string;
  corrected: number | null;
  job: string;
  notes: string;
  plan: string;
  checks: number[];
}
const database = () =>
  openDB("suryanetra-inspeksi", 1, {
    upgrade(db) {
      db.createObjectStore("records", { keyPath: "id" });
    },
  });
export async function readAll(): Promise<Inspection[]> {
  return (await (await database()).getAll("records")).sort(
    (a, b) => b.time - a.time,
  );
}
export async function persist(r: Inspection) {
  await (await database()).put("records", r);
}
export async function remove(id: string) {
  await (await database()).delete("records", id);
}
export const date = (t: number) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(t);
