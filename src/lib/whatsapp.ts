/* =============================================================================
   omoda-semarang · WHATSAPP
   Semua konversi bermuara ke sini (tidak ada backend). Pesan ditulis tanpa
   emoji, mengikuti gaya komunikasi merek.
   ============================================================================ */
import { site } from './site';

/** URL wa.me dengan pesan ter-encode. */
export function waLink(pesan?: string): string {
  const nomor = site.whatsapp.replace(/[^0-9]/g, '');
  return `https://wa.me/${nomor}?text=${encodeURIComponent(pesan || site.waDefault)}`;
}

/* MEREK TIDAK DITULIS DI SINI, dan itu disengaja.

   Showroom ini membawa dua merek. Versi sebelumnya menulis "OMODA" mati lalu
   menempelkan nama pendek model, sehingga setiap model JAECOO menghasilkan
   pesan bermerek salah -- "saya tertarik dengan OMODA J8 ARDIS" -- dan itu
   pesan yang benar-benar dikirim pelanggan dari tombol Tanya.

   `nama` di cars.json sudah memuat mereknya ('OMODA O4 EV', 'JAECOO J8
   ARDIS'), jadi pemanggil mengirim nama itu dan pesan ini tidak perlu tahu
   merek apa pun. Kirim `nama`, BUKAN `namaPendek`. */
export const pesanPenawaran = (model?: string) =>
  `Halo ${site.salesName}, saya tertarik dengan ${model || 'mobil di dealer Anda'}. ` +
  `Boleh minta informasi harga dan ketersediaannya untuk wilayah ${site.address.locality}?`;

export const pesanTestDrive = (model: string) =>
  `Halo ${site.salesName}, saya ingin menjadwalkan test drive ${model} di ${site.address.locality}.`;

export const pesanPreOrder = (model: string) =>
  `Halo ${site.salesName}, saya mau pre-order ${model}. ` +
  `Boleh dibantu info benefit, cara pemesanan, dan perkiraan waktu pengirimannya?`;
