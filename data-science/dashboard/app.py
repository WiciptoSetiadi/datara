from pathlib import Path

import html

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import plotly.io as pio
import streamlit as st

st.set_page_config(page_title="Dashboard Reza Catering", page_icon="🍽️", layout="wide")


DATA_DIR = Path(__file__).resolve().parent.parent / "output_clean"
MODEL_DIR = Path(__file__).resolve().parent.parent / "output_model"
NAVY, NAVY2, GOLD, CREAM = "#0A1630", "#122550", "#E8B75A", "#F5EFE0"
WARNA = {"Dikonfirmasi": GOLD, "Ditolak/Dibatalkan": "#E05A5A", "Menunggu Konfirmasi": "#7FA7E8"}
PALET = [GOLD, "#7FA7E8", "#F5EFE0", "#3F6FD1", "#C9954A", "#9DB8E8", "#8C6D2F", "#5B7FBF"]

pio.templates["reza"] = go.layout.Template(layout=dict(
    paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)",
    font=dict(color=CREAM, family="Inter, sans-serif"),
    title=dict(font=dict(family="Playfair Display, serif", size=18, color=GOLD)),
    colorway=PALET,
    xaxis=dict(gridcolor="rgba(245,239,224,0.08)", linecolor="rgba(245,239,224,0.25)"),
    yaxis=dict(gridcolor="rgba(245,239,224,0.08)", linecolor="rgba(245,239,224,0.25)"),
    legend=dict(bgcolor="rgba(0,0,0,0)"),
))
px.defaults.template = "reza"
px.defaults.color_discrete_sequence = PALET


st.markdown(f"""
<style>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;1,600&family=Inter:wght@400;600&display=swap');
html, body, [class*="css"] {{ font-family: 'Inter', sans-serif; }}
h1, h2, h3 {{ font-family: 'Playfair Display', serif !important; }}
.stApp {{ background: radial-gradient(1200px 500px at 50% -10%, #1B3A7A 0%, {NAVY} 60%); }}
section[data-testid="stSidebar"] {{ background: {NAVY2}; border-right: 1px solid rgba(232,183,90,.35); }}
.hero {{ background: linear-gradient(135deg, {NAVY2}, #0D1C3F); border: 1px solid rgba(232,183,90,.45);
  border-radius: 18px; padding: 26px 32px; margin-bottom: 18px; }}
.hero .tag {{ display:inline-block; font-size:11px; letter-spacing:.14em; color:{GOLD};
  border:1px solid rgba(232,183,90,.5); padding:4px 12px; border-radius:999px; margin-bottom:10px; }}
.hero h1 {{ margin:0; font-size:2.3rem; line-height:1.15; color:#fff; }}
.hero h1 em {{ color:{GOLD}; }}
.hero p {{ margin:8px 0 0; color:#C9D3EA; }}
div[data-testid="stMetric"] {{ background: {NAVY2}; border:1px solid rgba(232,183,90,.4);
  border-radius:14px; padding:14px 16px; box-shadow:0 4px 18px rgba(0,0,0,.25); }}
div[data-testid="stMetricValue"] {{ color:{GOLD}; font-family:'Playfair Display',serif; }}
button[role="tab"][aria-selected="true"] {{ color:{GOLD} !important; }}
.stTabs [data-baseweb="tab-highlight"] {{ background-color:{GOLD}; }}
.stButton>button, .stDownloadButton>button {{ background:{GOLD}; color:{NAVY}; font-weight:600; border:0; border-radius:10px; }}

header[data-testid="stHeader"] {{ background: transparent; }}
header[data-testid="stHeader"] * {{ color: {CREAM} !important; }}
h1, h2, h3, h4, p, label, li,
[data-testid="stWidgetLabel"] *, [data-testid="stMetricLabel"] *,
[data-testid="stCaptionContainer"] *, [data-testid="stMarkdownContainer"] *,
[data-testid="stRadio"] label *, button[role="tab"] {{ color: {CREAM}; }}
.hero h1 {{ color:#fff !important; }} .hero h1 em {{ color:{GOLD} !important; }} .hero .tag {{ color:{GOLD} !important; }}
div[data-testid="stMetricValue"] * {{ color:{GOLD} !important; }}
[data-baseweb="select"] > div, [data-baseweb="input"], [data-testid="stDateInput"] > div > div,
[data-testid="stFileUploaderDropzone"] {{ background:#0D1C3F !important; border:1px solid rgba(232,183,90,.4) !important; }}
[data-baseweb="select"] *, [data-baseweb="input"] input, [data-testid="stDateInput"] input,
[data-testid="stFileUploaderDropzone"] * {{ color:{CREAM} !important; }}
span[data-baseweb="tag"] {{ background:{GOLD} !important; }}
span[data-baseweb="tag"] * {{ color:{NAVY} !important; }}
[data-testid="stExpander"] details {{ background:#0D1C3F; border:1px solid rgba(232,183,90,.35); border-radius:10px; }}
[data-testid="stExpander"] summary * {{ color:{CREAM} !important; }}
.stButton>button *, .stDownloadButton>button * {{ color:{NAVY} !important; }}
.rek {{ background:{NAVY2}; border:1px solid rgba(232,183,90,.35); border-left:4px solid {GOLD};
  border-radius:14px; padding:16px 18px; margin-bottom:14px; }}
.rek.sedang {{ border-left-color:#7FA7E8; }}
.rek .top {{ display:flex; justify-content:space-between; align-items:center; gap:8px; }}
.rek .judul {{ font-family:'Playfair Display',serif; font-size:1.15rem; color:#fff !important; }}
.rek .badge {{ font-size:11px; letter-spacing:.08em; padding:3px 10px; border-radius:999px; white-space:nowrap;
  background:{GOLD}; color:{NAVY} !important; font-weight:600; }}
.rek.sedang .badge {{ background:#7FA7E8; }}
.rek .lbl {{ font-size:11px; letter-spacing:.12em; color:{GOLD} !important; margin:12px 0 2px; }}
.rek p {{ margin:0; font-size:.92rem; line-height:1.5; color:#DCE3F2 !important; }}
.rek .pic {{ margin-top:12px; font-size:12px; color:#9DB8E8 !important; }}
</style>
""", unsafe_allow_html=True)


def rupiah(x: float) -> str:
    if pd.isna(x):
        return "-"
    if abs(x) >= 1e9:
        return f"Rp {x / 1e9:,.2f} M"
    if abs(x) >= 1e6:
        return f"Rp {x / 1e6:,.1f} jt"
    return f"Rp {x:,.0f}"


@st.cache_data(show_spinner="Memuat data...")
def muat_data(bookings_file=None, kalender_file=None):
    b = pd.read_csv(bookings_file or DATA_DIR / "bookings_clean.csv",
                    parse_dates=["tanggal_pengajuan", "tanggal_acara"])
    k = pd.read_csv(kalender_file or DATA_DIR / "kalender_clean.csv", parse_dates=["tanggal"])
    return b, k

@st.cache_data
def muat_rekomendasi():
    f = DATA_DIR / "rekomendasi_bisnis.csv"
    return pd.read_csv(f) if f.exists() else pd.DataFrame()


st.sidebar.markdown("## 🍽️ Reza Catering")
with st.sidebar.expander("🔄 Pembaruan data"):
    if st.button("Muat ulang data bawaan"):
        st.cache_data.clear()
        st.rerun()
    up_b = st.file_uploader("Ganti bookings_clean.csv", type="csv", key="ub")
    up_k = st.file_uploader("Ganti kalender_clean.csv", type="csv", key="uk")

try:
    df, kal = muat_data(up_b, up_k)
except Exception as e: 
    st.error(f"Gagal memuat data: {e}")
    st.stop()

st.sidebar.header("Filter")
dasar = st.sidebar.radio("Dasar tanggal", ["Tanggal acara", "Tanggal pengajuan"])
kol_tgl = "tanggal_acara" if dasar == "Tanggal acara" else "tanggal_pengajuan"
tmin, tmax = df[kol_tgl].min().date(), df[kol_tgl].max().date()
rentang = st.sidebar.date_input("Rentang tanggal", (tmin, tmax), min_value=tmin, max_value=tmax)


def opsi(kol):
    return sorted(df[kol].dropna().unique())

f_status = st.sidebar.multiselect("Status booking", opsi("status_booking"), default=opsi("status_booking"))
f_acara = st.sidebar.multiselect("Jenis acara", opsi("jenis_acara"))
f_wilayah = st.sidebar.multiselect("Wilayah", opsi("wilayah"))
f_skema = st.sidebar.multiselect("Skema pesanan", opsi("skema_pesanan"))

m = df["status_booking"].isin(f_status)
if len(rentang) == 2:
    awal, akhir = map(pd.Timestamp, rentang)
    penuh = (awal.date(), akhir.date()) == (tmin, tmax)
    dalam = df[kol_tgl].between(awal, akhir)
    m &= dalam | (df[kol_tgl].isna() if penuh else False)
for kol, pilihan in [("jenis_acara", f_acara), ("wilayah", f_wilayah), ("skema_pesanan", f_skema)]:
    if pilihan:
        m &= df[kol].isin(pilihan)
d = df[m].copy()


st.markdown("""
<div class="hero"><span class="tag">HARGA MURAH &amp; TERPERCAYA</span>
<h1>Dashboard Pemesanan <em>Reza Catering</em></h1>
<p>Pantau pemesanan, paket terlaris, dan ketersediaan tanggal dalam satu tampilan.</p></div>
""", unsafe_allow_html=True)
st.caption("Data simulasi - Capstone Project, Asah 2026 (A26-CS278)")

if d.empty:
    st.warning("Tidak ada data untuk filter ini. Longgarkan filter di sidebar.")
    st.stop()


konf = d[d.status_booking == "Dikonfirmasi"]
tolak = d[d.status_booking == "Ditolak/Dibatalkan"]
tunggu = d[d.status_booking == "Menunggu Konfirmasi"]
selesai = len(konf) + len(tolak)

c = st.columns(6)
c[0].metric("Total pemesanan", f"{len(d):,}")
c[1].metric("Dikonfirmasi", f"{len(konf):,}")
c[2].metric("Ditolak/Dibatalkan", f"{len(tolak):,}")
c[3].metric("Menunggu", f"{len(tunggu):,}")
c[4].metric("Tingkat konfirmasi", f"{len(konf) / selesai:.1%}" if selesai else "-",
            help="Dikonfirmasi / (Dikonfirmasi + Ditolak/Dibatalkan)")
c[5].metric("Omzet terkonfirmasi", rupiah(konf.total_harga.sum()),
            help=f"Rata-rata per pesanan: {rupiah(konf.total_harga.mean())}")

tab1, tab2, tab3, tab4, tab5, tab6 = st.tabs(
    ["📈 Tren penjualan", "📦 Paket & acara", "❌ Penolakan", "📅 Kalender", "💡 Rekomendasi & data",
     "🤖 Model rekomendasi"])


with tab1:
    ts = d.dropna(subset=[kol_tgl]).copy()
    ts["bulan"] = ts[kol_tgl].dt.to_period("M").dt.to_timestamp()
    agg = ts.groupby("bulan").agg(
        pemesanan=("booking_id", "count"),
        dikonfirmasi=("status_booking", lambda s: (s == "Dikonfirmasi").sum()),
    ).reset_index()
    omz = ts[ts.status_booking == "Dikonfirmasi"].groupby("bulan").total_harga.sum().rename("omzet").reset_index()
    agg = agg.merge(omz, on="bulan", how="left").fillna({"omzet": 0})

    a, b = st.columns(2)
    a.plotly_chart(px.line(agg, x="bulan", y=["pemesanan", "dikonfirmasi"], markers=True,
                           title=f"Jumlah pemesanan per bulan ({dasar.lower()})",
                           labels={"value": "Jumlah", "bulan": "", "variable": ""}),
                   width="stretch", theme=None)
    b.plotly_chart(px.bar(agg, x="bulan", y="omzet", title="Omzet terkonfirmasi per bulan (Rp)",
                          labels={"omzet": "Rp", "bulan": ""}), width="stretch", theme=None)

    a, b = st.columns(2)
    stat = d.status_booking.value_counts().reset_index()
    a.plotly_chart(px.pie(stat, names="status_booking", values="count", hole=0.5, title="Status pemesanan",
                          color="status_booking", color_discrete_map=WARNA), width="stretch", theme=None)
    pay = konf.status_pembayaran.value_counts().reset_index()
    b.plotly_chart(px.bar(pay, x="status_pembayaran", y="count", title="Status pembayaran (pesanan dikonfirmasi)",
                          labels={"status_pembayaran": "", "count": "Jumlah"}), width="stretch", theme=None)


with tab2:
    a, b = st.columns(2)
    top = konf.paket_utama.value_counts().head(10).reset_index()
    a.plotly_chart(px.bar(top.iloc[::-1], x="count", y="paket_utama", orientation="h",
                          title="10 paket terlaris (dikonfirmasi)", labels={"count": "Jumlah", "paket_utama": ""}),
                   width="stretch", theme=None)
    sk = konf.skema_pesanan.value_counts().reset_index()
    b.plotly_chart(px.bar(sk.iloc[::-1], x="count", y="skema_pesanan", orientation="h",
                          title="Skema pesanan (dikonfirmasi)", labels={"count": "Jumlah", "skema_pesanan": ""}),
                   width="stretch", theme=None)

    a, b = st.columns(2)
    ja = konf.groupby("jenis_acara").agg(jumlah=("booking_id", "count"), omzet=("total_harga", "sum")).reset_index()
    a.plotly_chart(px.bar(ja.sort_values("jumlah"), x="jumlah", y="jenis_acara", orientation="h",
                          title="Jenis acara (dikonfirmasi)", labels={"jumlah": "Jumlah", "jenis_acara": ""}),
                   width="stretch", theme=None)
    wl = konf.groupby("wilayah").agg(jumlah=("booking_id", "count"), omzet=("total_harga", "sum")).reset_index()
    b.plotly_chart(px.bar(wl.sort_values("jumlah", ascending=False), x="wilayah", y="jumlah",
                          title="Pesanan per wilayah (dikonfirmasi)", labels={"wilayah": "", "jumlah": "Jumlah"}),
                   width="stretch", theme=None)

    ch = d.channel.value_counts().reset_index()
    st.plotly_chart(px.bar(ch, x="channel", y="count", title="Sumber pengajuan (channel)",
                           labels={"channel": "", "count": "Jumlah"}), width="stretch", theme=None)


with tab3:
    al = tolak.alasan_penolakan.fillna("Tidak dicatat").value_counts().reset_index()
    a, b = st.columns([3, 2])
    a.plotly_chart(px.bar(al.iloc[::-1], x="count", y="alasan_penolakan", orientation="h",
                          title="Alasan penolakan / pembatalan", labels={"count": "Jumlah", "alasan_penolakan": ""}),
                   width="stretch", theme=None)
    kuota = tolak[tolak.alasan_penolakan.isin(["Kuota harian penuh (3/3)", "Tanggal ditutup admin"])]
    with b:
        st.metric("Ditolak karena kuota/tanggal ditutup", f"{len(kuota):,}",
                  help="Peluang yang hilang karena kapasitas, bukan karena customer.")
        st.metric("Nilai pesanan yang hilang (kuota)", rupiah(kuota.total_harga.sum()))
        st.metric("Nilai seluruh pesanan ditolak/batal", rupiah(tolak.total_harga.sum()))


with tab4:
    k = kal.copy()
    k["bulan"] = k.tanggal.dt.to_period("M").dt.to_timestamp()
    st.caption("Kalender ketersediaan tidak terpengaruh filter di sidebar.")
    cnt = k.groupby(["bulan", "status_tanggal"]).size().reset_index(name="hari")
    st.plotly_chart(px.bar(cnt, x="bulan", y="hari", color="status_tanggal", barmode="stack",
                           title="Status tanggal per bulan", labels={"hari": "Jumlah hari", "bulan": "",
                                                                      "status_tanggal": "Status"}),
                    width="stretch", theme=None)
    k["okupansi"] = k.jumlah_booking_aktif / k.kuota_maks
    ok = k.groupby("bulan").okupansi.mean().reset_index()
    st.plotly_chart(px.line(ok, x="bulan", y="okupansi", markers=True, title="Rata-rata okupansi kuota harian",
                            labels={"okupansi": "Okupansi", "bulan": ""}).update_yaxes(tickformat=".0%"),
                    width="stretch", theme=None)


with tab5:
    rek = muat_rekomendasi()
    if not rek.empty:
        st.subheader("Rekomendasi bisnis")
        st.caption("Hasil analisis dari data simulasi. Urut berdasarkan prioritas.")
        n_tinggi = (rek.prioritas == "Tinggi").sum()
        pil = st.radio("Tampilkan", ["Semua", "Prioritas tinggi", "Prioritas sedang"], horizontal=True)
        r = rek.copy()
        r["_o"] = r.prioritas.map({"Tinggi": 0, "Sedang": 1}).fillna(2)
        r = r.sort_values(["_o", "no"])
        if pil == "Prioritas tinggi":
            r = r[r.prioritas == "Tinggi"]
        elif pil == "Prioritas sedang":
            r = r[r.prioritas == "Sedang"]
        kiri, kanan = st.columns(2)
        for i, (_, x) in enumerate(r.iterrows()):
            e = lambda v: html.escape(str(v))  # noqa: E731
            kartu = f"""<div class="rek {'sedang' if x.prioritas != 'Tinggi' else ''}">
<div class="top"><span class="judul">{e(x.no)}. {e(x.area)}</span><span class="badge">{e(x.prioritas).upper()}</span></div>
<div class="lbl">TEMUAN</div><p>{e(x.temuan_berbasis_data)}</p>
<div class="lbl">REKOMENDASI</div><p>{e(x.rekomendasi)}</p>
<div class="pic">👤 Penanggung jawab: {e(x.penanggung_jawab_disarankan)}</div></div>"""
            (kiri if i % 2 == 0 else kanan).markdown(kartu, unsafe_allow_html=True)

    with st.expander(f"Lihat data pemesanan mentah ({len(d):,} baris, sesuai filter)"):
        kolom = ["booking_id", "tanggal_pengajuan", "tanggal_acara", "jenis_acara", "wilayah", "jumlah_undangan",
                 "skema_pesanan", "paket_utama", "total_harga", "status_booking", "status_pembayaran", "channel",
                 "alasan_penolakan"]
        tampil = d[kolom].copy()
        for kol in ["tanggal_pengajuan", "tanggal_acara"]:
            tampil[kol] = tampil[kol].dt.date
        st.dataframe(tampil, width="stretch", hide_index=True,
                     column_config={"total_harga": st.column_config.NumberColumn("Total harga", format="Rp %d")})
        st.download_button("⬇️ Unduh data terfilter (CSV)", d[kolom].to_csv(index=False).encode("utf-8"),
                           "bookings_terfilter.csv", "text/csv")


with tab6:
    def baca(nama):
        f = MODEL_DIR / nama
        return pd.read_csv(f) if f.exists() else pd.DataFrame()

    ev, tol, contoh, kat = (baca("evaluasi_perbandingan_model.csv"), baca("evaluasi_toleransi_anggaran.csv"),
                            baca("contoh_rekomendasi.csv"), baca("katalog_paket.csv"))
    if ev.empty:
        st.info("Folder output_model tidak ditemukan, tab ini dilewati.")
    else:
        st.caption("Model rekomendasi paket (Random Forest) dari DS 1. Data uji = 20% data, tanpa filter sidebar.")
        level = st.radio("Level prediksi", sorted(ev.level.unique()), horizontal=True)
        e = ev[ev.level == level].copy()
        rf = e[e.model == "Random Forest"].iloc[0]
        c = st.columns(4)
        c[0].metric("Top-1 (tepat)", f"{rf.top1_uji:.1%}", help="Rekomendasi peringkat 1 sama dengan pilihan customer")
        c[1].metric("Hit@3", f"{rf.hit3_uji:.1%}", help="Pilihan customer ada di 3 rekomendasi teratas")
        c[2].metric("Hit@5", f"{rf.hit5_uji:.1%}")
        c[3].metric("MRR", f"{rf.mrr_uji:.2f}", help="Semakin dekat 1, semakin atas posisi jawaban benar")

        long = e.melt(id_vars="model", value_vars=["top1_uji", "hit3_uji"], var_name="metrik", value_name="skor")
        long["metrik"] = long.metrik.map({"top1_uji": "Top-1", "hit3_uji": "Hit@3"})
        long["model"] = long.model.str.replace("Baseline", "Base", regex=False)
        fig = px.bar(long, x="skor", y="model", color="metrik", barmode="group", orientation="h",
                     title=f"Perbandingan model ({level.lower()})",
                     labels={"skor": "Skor (data uji)", "model": "", "metrik": ""},
                     color_discrete_sequence=[GOLD, "#7FA7E8"])
        fig.update_xaxes(tickformat=".0%").update_yaxes(autorange="reversed")
        st.plotly_chart(fig, width="stretch", theme=None)

        if not tol.empty:
            t = tol.dropna(subset=["toleransi_anggaran"])
            a, b = st.columns(2)
            a.plotly_chart(px.line(t, x="toleransi_anggaran", y=["top1", "hit3"], markers=True,
                                   title="Pengaruh toleransi anggaran",
                                   labels={"toleransi_anggaran": "Toleransi (x anggaran)", "value": "Skor",
                                           "variable": ""}).update_yaxes(tickformat=".0%"),
                           width="stretch", theme=None)
            b.plotly_chart(px.bar(t, x="toleransi_anggaran", y="persen_top3_ML_melampaui_anggaran",
                                  title="% top-3 yang melebihi anggaran",
                                  labels={"toleransi_anggaran": "Toleransi (x anggaran)",
                                          "persen_top3_ML_melampaui_anggaran": "%"}),
                           width="stretch", theme=None)

        if not contoh.empty:
            st.subheader("Contoh rekomendasi")
            st.dataframe(contoh, width="stretch", hide_index=True)
        if not kat.empty:
            with st.expander("Katalog paket (harga per tamu & median total)"):
                st.dataframe(kat, width="stretch", hide_index=True)