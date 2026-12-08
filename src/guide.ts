export interface PanelCondition {
  key: string;
  name: string;
  description: string;
  cause: string;
  impact: string;
  checks: string[];
}

// Keep this order aligned with public/model/model_info.json.
export const guide: PanelCondition[] = [
  {
    key: "Cell",
    name: "Gangguan satu sel",
    description:
      "Satu area berbentuk sel tampak lebih panas daripada sel di sekitarnya.",
    cause:
      "Bayangan kecil, kotoran setempat, atau kerusakan pada sel dapat menghasilkan pola ini.",
    impact:
      "Sel yang terdampak dapat membatasi arus dan mengalami pemanasan berulang.",
    checks: [
      "Cocokkan posisi sel dengan foto permukaan modul.",
      "Periksa apakah ada daun, kotoran, atau bayangan kecil di posisi tersebut.",
      "Ambil citra ulang pada pencahayaan stabil dan catat apakah sel yang sama tetap menonjol.",
    ],
  },
  {
    key: "Cell-Multi",
    name: "Gangguan beberapa sel",
    description:
      "Beberapa area berbentuk sel menonjol pada citra termal satu modul.",
    cause:
      "Beberapa sel mungkin tertutup sebagian, mengalami kerusakan, atau memiliki kinerja yang berbeda.",
    impact:
      "Sejumlah sel dapat mengalami pemanasan dan produksi modul dapat menurun.",
    checks: [
      "Catat jumlah serta letak sel yang tampak berbeda.",
      "Bandingkan sebarannya dengan bayangan atau endapan pada permukaan.",
      "Jika pola menetap, teruskan citra dan denah posisi sel kepada teknisi berwenang.",
    ],
  },
  {
    key: "Cracking",
    name: "Indikasi retakan",
    description:
      "Pola suhu pada modul menyerupai contoh modul dengan retakan dalam data penelitian.",
    cause:
      "Benturan atau tekanan mekanis dapat meretakkan sel maupun kaca modul.",
    impact:
      "Bagian sel dapat kehilangan sambungan listrik dan produksi modul dapat turun.",
    checks: [
      "Amati permukaan dari jalur inspeksi dan dokumentasikan retak yang terlihat.",
      "Tinjau riwayat benturan, cuaca ekstrem, atau pekerjaan di sekitar modul.",
      "Ajukan pemeriksaan teknis jika pola menetap atau kaca tampak pecah.",
    ],
  },
  {
    key: "Diode",
    name: "Gangguan dioda",
    description:
      "Satu bagian modul memperlihatkan pola yang menyerupai kerja dioda pintas. Dioda ini memungkinkan arus melewati kelompok sel tertentu.",
    cause:
      "Kelompok sel yang ternaungi atau berkinerja lebih rendah dapat memicu kerja dioda pintas.",
    impact:
      "Saat kelompok sel dilewati, tegangan keluaran modul dapat berkurang.",
    checks: [
      "Periksa apakah satu bagian modul tertutup bayangan atau kotoran.",
      "Bandingkan pola dengan modul bertipe sama di baris tersebut.",
      "Minta teknisi memverifikasi kondisi dioda jika pola tetap muncul pada penyinaran merata.",
    ],
  },
  {
    key: "Diode-Multi",
    name: "Gangguan beberapa dioda",
    description:
      "Beberapa bagian modul menunjukkan pola yang menyerupai kerja beberapa dioda pintas.",
    cause:
      "Bayangan luas atau gangguan pada beberapa kelompok sel dapat mengaktifkan lebih dari satu dioda pintas.",
    impact:
      "Sebagian besar kelompok sel dapat terlewati sehingga keluaran modul berkurang.",
    checks: [
      "Dokumentasikan bagian modul yang terdampak dalam satu foto utuh.",
      "Periksa cakupan bayangan dan bandingkan dengan pola pada kelompok sel.",
      "Sertakan data produksi yang tersedia saat meminta pemeriksaan teknis.",
    ],
  },
  {
    key: "Hot-Spot",
    name: "Titik panas",
    description:
      "Satu titik pemanasan lokal terlihat menonjol. Contoh kelas ini dalam data penelitian berasal dari modul film tipis.",
    cause:
      "Cacat setempat, kotoran, atau bagian modul yang ternaungi dapat menimbulkan pemanasan lokal.",
    impact:
      "Pemanasan yang berulang dapat mempercepat penurunan kondisi material di titik tersebut.",
    checks: [
      "Catat jenis modul dan posisi titik terhadap sudut atau tepi modul.",
      "Periksa adanya noda, halangan, atau perubahan warna di sekitar titik.",
      "Bandingkan dengan citra ulang dan minta verifikasi jika titik yang sama tetap muncul.",
    ],
  },
  {
    key: "Hot-Spot-Multi",
    name: "Beberapa titik panas",
    description:
      "Beberapa titik pemanasan lokal tersebar pada modul. Contoh penelitian untuk kelas ini berasal dari modul film tipis.",
    cause:
      "Sejumlah cacat lokal atau bagian permukaan yang tertutup dapat menghasilkan beberapa titik pemanasan.",
    impact:
      "Pemanasan dapat memengaruhi beberapa bagian modul sekaligus dan menurunkan kinerjanya.",
    checks: [
      "Foto seluruh modul dan tandai sebaran titik pada catatan inspeksi.",
      "Cocokkan tiap titik dengan benda atau noda yang terlihat dari jalur inspeksi.",
      "Bandingkan sebaran titik dengan inspeksi sebelumnya dan laporkan titik yang menetap.",
    ],
  },
  {
    key: "No-Anomaly",
    name: "Tidak terdeteksi anomali",
    description:
      "Pola termal citra menyerupai contoh modul yang bekerja normal dalam penelitian.",
    cause:
      "Sebaran panas relatif merata dapat terlihat saat permukaan menerima penyinaran yang seragam.",
    impact:
      "Citra ini dapat menjadi acuan untuk membandingkan perubahan pada pemeriksaan berikutnya.",
    checks: [
      "Pastikan seluruh modul terlihat jelas dan kondisi penyinaran memadai.",
      "Cocokkan hasil dengan pengamatan visual serta data produksi yang tersedia.",
      "Simpan citra acuan dan lanjutkan inspeksi sesuai jadwal lokasi.",
    ],
  },
  {
    key: "Offline-Module",
    name: "Modul tidak beroperasi",
    description:
      "Pola termal seluruh permukaan menyerupai modul yang tidak menyalurkan daya. Status operasi perlu dikonfirmasi melalui data instalasi.",
    cause:
      "Penghentian operasi terjadwal atau gangguan pada rangkaian dapat menghentikan penyaluran daya.",
    impact:
      "Kontribusi daya dari modul dapat terhenti selama kondisi ini berlangsung.",
    checks: [
      "Bandingkan seluruh permukaan dengan modul di sebelahnya pada waktu yang sama.",
      "Cocokkan waktu pengambilan citra dengan jadwal pemeliharaan dan catatan inverter.",
      "Minta petugas berwenang mengonfirmasi status rangkaian dari sistem pemantauan.",
    ],
  },
  {
    key: "Shadowing",
    name: "Gangguan bayangan",
    description:
      "Sebagian permukaan memperlihatkan pola yang menyerupai modul ternaungi.",
    cause:
      "Pohon, bangunan, tiang, atau baris panel di dekat modul dapat menghalangi sinar matahari.",
    impact:
      "Energi yang dihasilkan dapat berkurang selama bayangan menutupi sel.",
    checks: [
      "Identifikasi benda yang membentuk bayangan dan foto posisinya terhadap modul.",
      "Catat jam pengamatan serta bagian modul yang tertutup.",
      "Periksa kembali saat posisi matahari berubah untuk mengetahui apakah bayangan berpindah.",
    ],
  },
  {
    key: "Soiling",
    name: "Penumpukan kotoran",
    description:
      "Pola termal menyerupai modul dengan endapan pada permukaannya.",
    cause:
      "Debu, lumpur, kotoran burung, atau sisa bahan lain dapat menempel pada kaca.",
    impact:
      "Endapan mengurangi cahaya yang mencapai sel dan dapat menimbulkan pemanasan setempat.",
    checks: [
      "Dokumentasikan jenis endapan dan perkiraan luas permukaan yang tertutup.",
      "Periksa catatan pembersihan terakhir dan laporkan kebutuhan pembersihan sesuai prosedur lokasi.",
      "Bandingkan citra sebelum dan setelah pembersihan pada kondisi penyinaran serupa.",
    ],
  },
  {
    key: "Vegetation",
    name: "Gangguan vegetasi",
    description: "Pola citra menyerupai panel yang terhalang tumbuhan.",
    cause:
      "Rumput tinggi, ranting, atau tanaman merambat dapat menaungi atau menutupi bagian modul.",
    impact:
      "Penyinaran berkurang dan area yang tertutup dapat meluas seiring pertumbuhan tanaman.",
    checks: [
      "Foto tanaman serta bagian modul yang terhalang dari jalur inspeksi.",
      "Catat baris panel yang terdampak dan apakah tanaman juga mengganggu akses petugas.",
      "Teruskan lokasi kepada tim pemeliharaan dan jadwalkan pemeriksaan ulang setelah penanganan.",
    ],
  },
];
