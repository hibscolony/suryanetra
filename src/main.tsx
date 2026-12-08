import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  ScanLine,
  ClipboardList,
  BookOpen,
  Info,
  MapPin,
  ShieldCheck,
  PanelTop,
  Sun,
  Layers,
  Search,
  CheckCheck,
  TriangleAlert,
  ChevronRight,
  Trash2,
  HardDrive,
  CalendarDays,
  FileSearch,
  Camera,
  ClipboardCheck,
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./style.css";
import { readAll, remove, date, jobs, type Inspection } from "./data";
import { guide } from "./guide";
import { Inspect, Result } from "./workflow";
const nav = [
  { id: "beranda", name: "Beranda", short: "Beranda", icon: House },
  { id: "inspeksi", name: "Inspeksi Panel", short: "Inspeksi", icon: ScanLine },
  {
    id: "riwayat",
    name: "Riwayat Pemeriksaan",
    short: "Riwayat",
    icon: ClipboardList,
  },
  { id: "panduan", name: "Panduan Gangguan", short: "Panduan", icon: BookOpen },
  { id: "tentang", name: "Tentang SURYANETRA", short: "Tentang", icon: Info },
];
const link = (p: string) => (location.hash = "/" + p);
const route = () => location.hash.replace(/^#\/?/, "") || "beranda";
export const media = (f: string) => import.meta.env.BASE_URL + "media/" + f;
const shortStatus: Record<string, string> = {
  "Menyiapkan akses luring": "Menyiapkan luring",
  "Siap digunakan luring": "Siap luring",
  "Unduhan luring gagal": "Unduhan gagal",
  "Akses luring belum siap": "Luring belum siap",
};
function App() {
  const [path, setPath] = useState(route),
    [records, setRecords] = useState<Inspection[]>([]),
    [draft, setDraft] = useState<Inspection | null>(null),
    [storageError, setStorageError] = useState(""),
    [offline, setOffline] = useState("Menyiapkan akses luring");
  const loaded = useRef(false);
  async function refresh() {
    try {
      const rows = await readAll();
      setRecords(rows);
      setStorageError("");
    } catch {
      setStorageError(
        "Riwayat gagal dibaca. Periksa izin penyimpanan browser.",
      );
    } finally {
      loaded.current = true;
    }
  }
  useEffect(() => {
    void refresh();
    const f = () => {
      setPath(route());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !import.meta.env.PROD) {
      setOffline("Mode daring");
      return;
    }
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + "sw.js")
      .then((r) => {
        const watch = () => {
          const w = r.installing;
          w?.addEventListener("statechange", () => {
            if (w.state === "redundant" && !r.active)
              setOffline("Unduhan luring gagal");
          });
        };
        watch();
        r.addEventListener("updatefound", watch);
        navigator.serviceWorker.ready.then(() =>
          setOffline("Siap digunakan luring"),
        );
      })
      .catch(() => setOffline("Akses luring belum siap"));
  }, []);
  const [page, id] = path.split("/"),
    section = nav.find((n) => n.id === page) || nav[page === "hasil" ? 1 : 0];
  const item =
    page === "hasil"
      ? draft?.id === id
        ? draft
        : records.find((r) => r.id === id)
      : null;
  const open = (r: Inspection) => {
    setDraft(r);
    link("hasil/" + r.id);
  };
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <img src={import.meta.env.BASE_URL + "icon-192.png"} alt="" />
          <div>
            SURYANETRA<small>Inspeksi Panel Surya</small>
          </div>
        </div>
        <div className="navlabel">RUANG KERJA</div>
        <nav>
          {nav.map((n) => (
            <a
              key={n.id}
              href={"#/" + n.id}
              aria-current={section.id === n.id ? "page" : undefined}
            >
              <n.icon size={19} />
              <span>{n.name}</span>
            </a>
          ))}
        </nav>
        <div className="sidefoot">
          <Sun size={20} />
          <span>
            Menjaga Matahari,
            <br />
            Menjaga Energi Negeri.
          </span>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <a className="mobileBrand" href="#/beranda" aria-label="SURYANETRA · Beranda">
            <img src={import.meta.env.BASE_URL + "icon-192.png"} alt="" />
            SURYANETRA
          </a>
          <span className="crumb">
            <PanelTop size={17} /> Ruang kerja <ChevronRight size={14} />{" "}
            <b>{page === "hasil" ? "Hasil pemeriksaan" : section.name}</b>
          </span>
          <span className="ready" data-ready={offline === "Siap digunakan luring"} role="status" aria-label={offline} title={offline}>
            <HardDrive size={15} />
            <span className="statusFull">{offline}</span>
            <span className="statusShort">{shortStatus[offline] ?? offline}</span>
          </span>
        </header>
        <main>
          {storageError && <p role="alert">{storageError}</p>}
          {page === "inspeksi" ? (
            <Inspect onResult={open} />
          ) : page === "hasil" ? (
            item ? (
              <Result
                key={item.id}
                item={item}
                saved={records.some((r) => r.id === item.id)}
                onSave={async (r) => {
                  setDraft(r);
                  await refresh();
                }}
              />
            ) : (
              <div className="box">
                <h1>Hasil pemeriksaan</h1>
                <p>
                  {loaded.current
                    ? "Pemeriksaan tidak ditemukan atau belum disimpan."
                    : "Memuat pemeriksaan…"}
                </p>
                <a href="#/riwayat">Buka riwayat</a>
              </div>
            )
          ) : page === "riwayat" ? (
            <History
              records={records}
              open={open}
              refresh={async () => {
                setDraft(null);
                await refresh();
              }}
            />
          ) : page === "panduan" ? (
            <Guide />
          ) : page === "tentang" ? (
            <About />
          ) : (
            <>
              <div className="titleline">
                <div>
                  <div className="eyebrow">
                    <span /> OPERASIONAL PLTS
                  </div>
                  <h1>Beranda</h1>
                </div>
                <span className="today">
                  <CalendarDays size={16} />
                  {new Intl.DateTimeFormat("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }).format(new Date())}
                </span>
              </div>
              <section className="hero">
                <img
                  src={media("hero.jpg")}
                  alt="Instalasi panel surya di lapangan"
                />
                <div className="herocopy">
                  <h2>
                    Inspeksi Lebih Mudah,
                    <br />
                    Energi Lebih Terjaga
                  </h2>
                  <p>
                    Kenali indikasi gangguan panel surya melalui citra termal
                    dan tentukan langkah pemeriksaan berikutnya.
                  </p>
                  <a className="button sun" href="#/inspeksi">
                    <ScanLine size={18} />
                    Mulai Inspeksi
                  </a>
                </div>
              </section>
              <div className="sectionhead">
                <h2>Ringkasan inspeksi</h2>
                <small>Seluruh riwayat tersimpan</small>
              </div>
              <div className="stats">
                {[
                  {
                    l: "Panel diperiksa",
                    n: records.length,
                    i: Layers,
                    c: "blue",
                  },
                  {
                    l: "Tanpa anomali",
                    n: records.filter((r) => (r.corrected ?? r.index) === 7)
                      .length,
                    i: ShieldCheck,
                    c: "green",
                  },
                  {
                    l: "Indikasi gangguan",
                    n: records.filter((r) => (r.corrected ?? r.index) !== 7)
                      .length,
                    i: TriangleAlert,
                    c: "red",
                  },
                  {
                    l: "Perlu verifikasi",
                    n: records.filter(
                      (r) => r.verified === "Belum diverifikasi",
                    ).length,
                    i: FileSearch,
                    c: "orange",
                  },
                  {
                    l: "Selesai ditangani",
                    n: records.filter((r) => r.job === jobs[3]).length,
                    i: CheckCheck,
                    c: "green",
                  },
                ].map((s) => (
                  <div className="stat" key={s.l}>
                    <div className={"icon " + s.c}>
                      <s.i size={18} />
                    </div>
                    <strong>{s.n}</strong>
                    <span>{s.l}</span>
                  </div>
                ))}
              </div>
              <div className="lower">
                <section className="box">
                  <div className="sectionhead">
                    <h2>Pemeriksaan terbaru</h2>
                    <a href="#/riwayat">Lihat semua</a>
                  </div>
                  {records.length ? (
                    <Rows records={records.slice(0, 3)} open={open} />
                  ) : (
                    <Empty />
                  )}
                </section>
                <section className="box">
                  <h2>Panduan singkat</h2>
                  {[
                    [
                      Camera,
                      "Unggah citra termal",
                      "Gunakan citra satu modul panel.",
                    ],
                    [
                      ScanLine,
                      "Periksa hasil",
                      "Amati indikasi dan area perhatian.",
                    ],
                    [
                      ClipboardCheck,
                      "Catat tindak lanjut",
                      "Verifikasi lalu simpan pemeriksaan.",
                    ],
                  ].map(([I, t, s], i) => {
                    const Icon = I as typeof ScanLine;
                    return (
                      <div className="tip" key={i}>
                        <Icon size={19} />
                        <div>
                          <strong>{String(t)}</strong>
                          <small>{String(s)}</small>
                        </div>
                      </div>
                    );
                  })}
                </section>
              </div>
            </>
          )}
        </main>
      </div>
      <nav className="mobileNav" aria-label="Menu utama">
        {nav.map((n) => (
          <a
            key={n.id}
            aria-current={section.id === n.id ? "page" : undefined}
            href={"#/" + n.id}
          >
            <n.icon size={20} />
            {n.short}
          </a>
        ))}
      </nav>
    </div>
  );
}
function Empty() {
  return (
    <div className="empty">
      <ClipboardList size={30} />
      <strong>Belum ada pemeriksaan</strong>
      <small>Hasil yang Anda simpan akan muncul di sini.</small>
    </div>
  );
}
function Rows({
  records,
  open,
  del,
}: {
  records: Inspection[];
  open: (r: Inspection) => void;
  del?: (r: Inspection) => void;
}) {
  return (
    <div>
      {records.map((r) => (
        <div className="row" key={r.id}>
          <button className="rowmain" onClick={() => open(r)}>
            <img src={r.original} alt="Citra termal panel" />
            <div>
              <strong>{r.ident["ID panel"] || "Panel tanpa ID"}</strong>
              <small>
                <MapPin size={12} />
                {r.ident["Lokasi PLTS"] || "Lokasi belum diisi"} ·{" "}
                {date(r.time)}
              </small>
              <span>{guide[r.corrected ?? r.index].name}</span>
              <small>
                {r.verified} · {r.job}
              </small>
            </div>
            <ChevronRight size={17} />
          </button>
          {del && (
            <button
              className="quiet"
              aria-label="Hapus pemeriksaan"
              onClick={() => del(r)}
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
function History({
  records,
  open,
  refresh,
}: {
  records: Inspection[];
  open: (r: Inspection) => void;
  refresh: () => Promise<void>;
}) {
  const [q, Q] = useState(""),
    [status, S] = useState(""),
    [verify, V] = useState(""),
    [kind, K] = useState(""),
    [err, E] = useState("");
  const rows = records.filter(
    (r) =>
      Object.values(r.ident)
        .concat(guide[r.corrected ?? r.index].name, date(r.time))
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (!status || r.job === status) &&
      (!verify || r.verified === verify) &&
      (!kind || guide[r.corrected ?? r.index].key === kind),
  );
  return (
    <>
      <h1>Riwayat Pemeriksaan</h1>
      <p className="lede">
        Telusuri kondisi panel dan tindak lanjut yang tersimpan di perangkat
        ini.
      </p>
      <section className="box">
        <div className="filters">
          <label>
            <Search size={16} /> Cari panel atau lokasi
            <input
              value={q}
              onChange={(e) => Q(e.target.value)}
              placeholder="ID panel, lokasi, petugas…"
            />
          </label>
          {[
            [status, S, jobs, "Status pekerjaan"],
            [
              verify,
              V,
              ["Belum diverifikasi", "Dikonfirmasi", "Dikoreksi"],
              "Verifikasi",
            ],
            [kind, K, guide.map((g) => g.key), "Kondisi panel"],
          ].map(([v, set, opts, title]) => (
            <label key={String(title)}>
              {String(title)}
              <select
                value={String(v)}
                onChange={(e) => (set as typeof S)(e.target.value)}
              >
                <option value="">Semua</option>
                {(opts as string[]).map((o) => (
                  <option key={o} value={o}>
                    {guide.find((g) => g.key === o)?.name || o}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="sectionhead">
          <h2>Daftar pemeriksaan</h2>
          <small>{rows.length} pemeriksaan</small>
        </div>
        {err && <p role="alert">{err}</p>}
        {rows.length ? (
          <Rows
            records={rows}
            open={open}
            del={async (r) => {
              if (
                confirm(
                  "Hapus pemeriksaan " +
                    (r.ident["ID panel"] || date(r.time)) +
                    " dari perangkat ini?",
                )
              )
                try {
                  await remove(r.id);
                  await refresh();
                } catch {
                  E("Gagal menghapus pemeriksaan. Coba kembali.");
                }
            }}
          />
        ) : records.length ? (
          <p>Tidak ada pemeriksaan yang cocok dengan filter.</p>
        ) : (
          <Empty />
        )}
      </section>
    </>
  );
}
function Guide() {
  return (
    <>
      <h1>Panduan Gangguan</h1>
      <p className="lede">
        Kenali 12 kondisi panel melalui contoh citra termal dan panduan
        pemeriksaan lapangan.
      </p>
      <div className="guidegrid">
        {guide.map((g) => (
          <details className="box guide" key={g.key}>
            <summary>
              <img
                src={media(g.key + ".jpg")}
                alt={"Contoh citra termal " + g.name}
              />
              <div>
                <h2>{g.name}</h2>
                <small>Lihat panduan pemeriksaan</small>
              </div>
              <ChevronRight size={18} />
            </summary>
            <p>{g.description}</p>
            <h3>Kemungkinan penyebab</h3>
            <p>{g.cause}</p>
            <h3>Dampak potensial</h3>
            <p>{g.impact}</p>
            <h3>Panduan pemeriksaan</h3>
            <ul>
              {g.checks.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <p className="muted">
        Contoh citra termal dari Raptor Maps, dataset InfraredSolarModules.
      </p>
    </>
  );
}
function About() {
  return (
    <>
      <h1>Tentang SURYANETRA</h1>
      <p className="lede">Menjaga Matahari, Menjaga Energi Negeri.</p>
      <section className="box prose">
        <h2>Mendukung pemeliharaan panel surya</h2>
        <p>
          Perbedaan pola panas pada modul dapat membantu petugas menemukan panel
          yang perlu diperiksa lebih dekat. SURYANETRA membantu inspektur PLTS
          membaca pola tersebut, mencatat temuan, dan memantau tindak lanjut di
          lapangan.
        </p>
        <h3>Cara kerja sistem</h3>
        <p>
          Model penelitian EfficientNetB0 memeriksa citra termal di browser.
          Sistem menyajikan indikasi awal, sorotan Grad-CAM, dan daftar
          pemeriksaan sesuai kondisi. Petugas memverifikasi hasil sebelum
          menyimpannya.
        </p>
        <h3>Privasi dan penggunaan luring</h3>
        <p>
          Citra diproses di perangkat. Tunggu sampai status “Siap digunakan
          luring” muncul sebelum meninggalkan jaringan. Riwayat tersimpan pada
          browser dan perangkat yang digunakan. Menghapus data situs juga
          menghapus riwayat. Cetak atau simpan laporan PDF untuk menyimpan
          salinan.
        </p>
        <h3>Batas penggunaan</h3>
        <p>
          Kualitas citra, sudut pengambilan, cuaca, dan perbedaan instalasi
          dapat memengaruhi hasil. Gunakan citra termal satu modul. Sistem tidak
          memvalidasi bahwa unggahan berasal dari kamera termal. Hasil dan
          sorotan memerlukan pemeriksaan langsung oleh petugas berwenang.
        </p>
        <details>
          <summary>Dasar penelitian dan hasil pengujian internal</summary>
          <p>
            Penelitian menggunakan 19.972 citra setelah audit data dan 12
            kategori kondisi panel. Akurasi klasifikasi mencapai 81,34%, akurasi
            skrining normal dan anomali 93,49%, serta ROC-AUC skrining anomali
            98,00%. Angka tersebut berasal dari pengujian internal. Kinerja pada
            instalasi lain dapat berbeda. Ambang diagnosis awal adalah 73%.
          </p>
        </details>
        <h3>Sumber citra</h3>
        <p>
          Dataset InfraredSolarModules dan contoh citra panduan disediakan oleh
          Raptor Maps. Foto instalasi oleh Courtney Celley, U.S. Fish and
          Wildlife Service.
        </p>
        <a href="https://github.com/RaptorMaps/InfraredSolarModules">
          Dataset InfraredSolarModules
        </a>
      </section>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
