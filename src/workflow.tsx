import { useEffect, useRef, useState } from "react";
import {
  ScanLine,
  ImagePlus,
  Save,
  Printer,
  Check,
  Flag,
  PenLine,
  LoaderCircle,
} from "lucide-react";
import { guide } from "./guide";
import {
  emptyIdentity,
  fields,
  jobs,
  persist,
  date,
  type Inspection,
} from "./data";
export function Inspect({ onResult }: { onResult: (r: Inspection) => void }) {
  const [ident, I] = useState({ ...emptyIdentity }),
    [file, F] = useState<File | null>(null),
    [url, U] = useState(""),
    [busy, B] = useState(""),
    [error, E] = useState(""),
    [drag, D] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!file) {
      U("");
      return;
    }
    const u = URL.createObjectURL(file);
    U(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  function choose(f?: File) {
    if (!f) return;
    E("");
    if (
      !/\.(png|jpe?g|webp|bmp)$/i.test(f.name) &&
      !["image/jpeg", "image/png", "image/webp", "image/bmp"].includes(f.type)
    ) {
      E("Pilih citra termal berformat JPG, PNG, WebP, atau BMP.");
      return;
    }
    F(f);
  }
  async function run() {
    if (!file || busy) return;
    B("Menyiapkan pemeriksaan");
    E("");
    try {
      const { analyze } = await import("./model");
      const result = await analyze(file, (s) => alive.current && B(s));
      if (alive.current)
        onResult({
          ...result,
          id: crypto.randomUUID(),
          time: Date.now(),
          ident,
          alpha: 0.42,
          verified: "Belum diverifikasi",
          corrected: null,
          job: jobs[0],
          notes: "",
          plan: "",
          checks: [],
        });
    } catch (e) {
      if (alive.current)
        E(
          e instanceof Error
            ? e.message
            : "Pemeriksaan gagal. Periksa citra dan kesiapan model.",
        );
    } finally {
      if (alive.current) B("");
    }
  }
  return (
    <>
      <h1>Inspeksi Panel</h1>
      <p className="lede">
        Siapkan identitas panel dan satu citra termal untuk memulai pemeriksaan.
      </p>
      <fieldset disabled={!!busy}>
        <section className="box">
          <div className="step">
            <b>1</b>
            <h2>Identitas panel</h2>
            <small>Opsional</small>
          </div>
          <div className="formgrid">
            {fields.map((f, i) => (
              <label key={f} className={i === 4 ? "wide" : ""}>
                {f}
                {i === 4 ? (
                  <textarea
                    value={ident[f]}
                    onChange={(e) => I({ ...ident, [f]: e.target.value })}
                  />
                ) : (
                  <input
                    value={ident[f]}
                    onChange={(e) => I({ ...ident, [f]: e.target.value })}
                  />
                )}
              </label>
            ))}
          </div>
        </section>
        <section className="box">
          <div className="step">
            <b>2</b>
            <h2>Unggah citra termal</h2>
          </div>
          <p>
            Gunakan citra inframerah yang menampilkan satu modul dengan jelas.
            Hindari citra buram dan foto kamera biasa.
          </p>
          <input
            ref={input}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.bmp"
            aria-label="Pilih citra termal"
            hidden
            onChange={(e) => choose(e.target.files?.[0])}
          />
          <button
            className={"drop " + (drag ? "drag" : "")}
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              D(true);
            }}
            onDragLeave={() => D(false)}
            onDrop={(e) => {
              e.preventDefault();
              D(false);
              choose(e.dataTransfer.files[0]);
            }}
          >
            {url ? (
              <img src={url} alt="Pratinjau citra termal" />
            ) : (
              <ImagePlus size={32} />
            )}
            <strong>
              {file?.name || "Pilih atau seret citra termal ke sini"}
            </strong>
            <small>
              {file ? "Klik untuk mengganti citra" : "JPG, PNG, WebP, atau BMP"}
            </small>
          </button>
        </section>
        <section className="box">
          <div className="step">
            <b>3</b>
            <h2>Analisis kondisi panel</h2>
          </div>
          <p>Citra diperiksa langsung di perangkat Anda.</p>
          <button disabled={!file || !!busy} className="button" onClick={run}>
            <ScanLine size={18} />
            Periksa Kondisi Panel
          </button>
        </section>
      </fieldset>
      {busy && (
        <p className="notice" role="status">
          <LoaderCircle className="spin" />
          {busy}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export function Result({
  item,
  saved,
  onSave,
}: {
  item: Inspection;
  saved: boolean;
  onSave: (r: Inspection) => Promise<void>;
}) {
  const [r, R] = useState(item),
    [edit, C] = useState(false),
    [message, M] = useState(""),
    [saving, S] = useState(false);
  const predicted = guide[r.index],
    condition = guide[r.corrected ?? r.index],
    high = r.confidence >= 0.73;
  function set(part: Partial<Inspection>) {
    R({ ...r, ...part });
    M("");
  }
  async function save() {
    S(true);
    try {
      await persist(r);
      await onSave(r);
      M("Pemeriksaan tersimpan di perangkat ini.");
    } catch {
      M("Penyimpanan gagal. Periksa ruang penyimpanan dan izin browser.");
    } finally {
      S(false);
    }
  }
  return (
    <article className="report">
      <div className="sectionhead">
        <div>
          <div className="eyebrow">HASIL PEMERIKSAAN</div>
          <h1>
            {r.index === 7
              ? predicted.name
              : "Indikasi " +
                predicted.name.replace(/^Indikasi /i, "").toLowerCase()}
          </h1>
        </div>
        <button className="light noprint" onClick={() => window.print()}>
          <Printer size={17} />
          Cetak / PDF
        </button>
      </div>
      <p className="lede">
        {predicted.description} Pemeriksaan langsung diperlukan untuk memastikan
        kondisi modul.
      </p>
      <section className="box">
        <div className="sectionhead">
          <h2>Kondisi panel</h2>
          <span className={"pill " + (high ? "green" : "orange")}>
            {high
              ? "Diagnosis Awal Tersedia"
              : "Perlu Pemeriksaan Lebih Lanjut"}
          </span>
        </div>
        <dl className="facts">
          {[
            [
              "Keyakinan sistem",
              (100 * r.confidence).toLocaleString("id-ID", {
                maximumFractionDigits: 2,
              }) + "%",
            ],
            ["Waktu pemeriksaan", date(r.time)],
            ...Object.entries(r.ident),
            [
              "Kondisi menurut petugas",
              r.verified === "Belum diverifikasi"
                ? "Belum diverifikasi"
                : condition.name,
            ],
            ["Status pekerjaan", r.job],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="box">
        <h2>Area yang perlu diperhatikan</h2>
        <p>
          Area berwarna menunjukkan bagian citra yang paling diperhatikan sistem
          saat menghasilkan prediksi. Lakukan pemeriksaan langsung untuk
          memastikan kondisi sebenarnya.
        </p>
        <div className="images">
          <figure>
            <div>
              <img src={r.original} alt="Citra termal asli" />
            </div>
            <figcaption>Citra termal asli</figcaption>
          </figure>
          <figure>
            <div>
              <div className="aligned">
                <img src={r.aligned} alt="Citra termal untuk analisis" />
                <img
                  src={r.overlay}
                  style={{ opacity: r.alpha }}
                  alt="Sorotan perhatian model"
                />
              </div>
            </div>
            <figcaption>Sorotan area perhatian</figcaption>
          </figure>
        </div>
        <label className="range noprint">
          Transparansi sorotan · {Math.round((1 - r.alpha) * 100)}%
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round((1 - r.alpha) * 100)}
            onChange={(e) => set({ alpha: 1 - Number(e.target.value) / 100 })}
          />
        </label>
        <small>
          Sorotan menjelaskan prediksi awal. Suhu absolut dan batas kerusakan
          fisik memerlukan pengukuran lapangan.
        </small>
      </section>
      <div className="lower equal">
        <section className="box">
          <h2>Apa artinya?</h2>
          <h3>{condition.name}</h3>
          <p>{condition.description}</p>
          <h3>Kemungkinan penyebab</h3>
          <p>{condition.cause}</p>
          <h3>Dampak potensial</h3>
          <p>{condition.impact}</p>
        </section>
        <section className="box">
          <h2>Apa yang harus dilakukan?</h2>
          <p>Catat pemeriksaan lapangan yang telah dilakukan.</p>
          {condition.checks.map((c, i) => (
            <label className="check" key={c}>
              <input
                type="checkbox"
                checked={r.checks.includes(i)}
                onChange={(e) =>
                  set({
                    checks: e.target.checked
                      ? [...r.checks, i]
                      : r.checks.filter((k) => k !== i),
                  })
                }
              />
              {c}
            </label>
          ))}
        </section>
      </div>
      <section className="box">
        <div className="sectionhead">
          <h2>Konfirmasi petugas</h2>
          <span className="pill blue">{r.verified}</span>
        </div>
        <div className="actions noprint">
          <button
            className="light"
            onClick={() => {
              C(false);
              set({
                verified: "Dikonfirmasi",
                corrected: null,
                checks: r.corrected !== null ? [] : r.checks,
              });
            }}
          >
            <Check />
            Konfirmasi Hasil
          </button>
          <button className="light" onClick={() => C(!edit)}>
            <PenLine />
            Koreksi Kondisi Panel
          </button>
          <button className="light" onClick={() => set({ job: jobs[2] })}>
            <Flag />
            Tandai untuk Pemeriksaan Lanjutan
          </button>
        </div>
        {edit && (
          <label className="noprint">
            Kondisi hasil pemeriksaan langsung
            <select
              value={r.corrected ?? ""}
              onChange={(e) => {
                if (e.target.value !== "")
                  set({
                    corrected: Number(e.target.value),
                    verified: "Dikoreksi",
                    checks: [],
                  });
              }}
            >
              <option value="">Pilih kondisi</option>
              {guide.map((g, i) => (
                <option key={g.key} value={i}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="formgrid noprint">
          <label>
            Status pekerjaan
            <select
              value={r.job}
              onChange={(e) => set({ job: e.target.value })}
            >
              {jobs.map((j) => (
                <option key={j}>{j}</option>
              ))}
            </select>
          </label>
          <label>
            Tindak lanjut
            <input
              value={r.plan}
              onChange={(e) => set({ plan: e.target.value })}
            />
          </label>
          <label className="wide">
            Catatan petugas
            <textarea
              value={r.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </label>
        </div>
        <div className="printonly">
          <p>Tindak lanjut · {r.plan || "Belum diisi"}</p>
          <p>Catatan petugas · {r.notes || "Belum diisi"}</p>
        </div>
        <div className="actions noprint">
          <button className="button" disabled={saving} onClick={save}>
            <Save />
            {saving ? "Menyimpan…" : "Simpan Pemeriksaan"}
          </button>
          {saved && <a href="#/riwayat">Buka riwayat</a>}
        </div>
        <span role="status">{message}</span>
      </section>
    </article>
  );
}
