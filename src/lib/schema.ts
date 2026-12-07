/* =============================================================================
   omoda-semarang · PEMBANGUN DATA TERSTRUKTUR

   Dipindah keluar dari BaseLayout supaya tiga hal yang sebelumnya salah di sana
   bisa diperiksa di satu tempat:

     priceRange: 'Rp'          placeholder; tidak memberi tahu apa pun
     openingHours tanpa dayOfWeek   spesifikasi jam buka praktis diabaikan
     tidak ada geo             entitas dealer tanpa koordinat

   Semua nilai di sini diturunkan dari data yang ada (cars.json, site.json),
   bukan ditulis tangan, supaya ikut benar saat datanya berubah.
   ============================================================================ */
import { getAllCars, merek, punyaHarga } from './cars';
import type { SiteConfig } from './types';

/** Provinsi cakupan, di luar daftar kota di site.areaLayanan. */
export const PROVINSI = 'Jawa Tengah';

/* ---- Jam buka: "Senin - Sabtu" -> DayOfWeek schema.org -------------------
   openingHoursSpecification.dayOfWeek HANYA menerima nama hari bahasa Inggris.
   Sebelum ini jam buka dikirim lewat `description` ("Senin - Sabtu") dan TANPA
   dayOfWeek sama sekali, jadi Google tidak punya apa pun untuk dibaca —
   padahal jam buka salah satu sinyal yang dipakai hasil pencarian lokal. */
const HARI_URUT = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
] as const;

const HARI_ID: Record<string, string> = {
  senin: 'Monday', selasa: 'Tuesday', rabu: 'Wednesday', kamis: 'Thursday',
  jumat: 'Friday', "jum'at": 'Friday', sabtu: 'Saturday', minggu: 'Sunday',
  ahad: 'Sunday',
};

export function hariKeSchema(teks: string): string[] {
  const bersih = teks.toLowerCase().replace(/\s+/g, ' ').trim();

  const rentang = bersih.split(/\s*(?:-|–|s\/d|sampai|hingga)\s*/);
  if (rentang.length === 2) {
    const a = HARI_ID[rentang[0]];
    const b = HARI_ID[rentang[1]];
    if (a && b) {
      const i = HARI_URUT.indexOf(a as (typeof HARI_URUT)[number]);
      const j = HARI_URUT.indexOf(b as (typeof HARI_URUT)[number]);
      if (i !== -1 && j !== -1) {
        return i <= j
          ? [...HARI_URUT.slice(i, j + 1)]
          : [...HARI_URUT.slice(i), ...HARI_URUT.slice(0, j + 1)];
      }
    }
  }

  /* Daftar ("senin, rabu") atau satu hari tunggal. Yang tidak terbaca
     dikembalikan kosong — lebih baik field-nya tidak ada daripada tebakan. */
  return bersih
    .split(/\s*(?:,|dan|&)\s*/)
    .map((d) => HARI_ID[d])
    .filter(Boolean);
}

/** priceRange dari harga OTR yang benar-benar ada di cars.json. */
export function priceRange(): string | undefined {
  const angka = getAllCars()
    .filter(punyaHarga)
    .map((c) => c.hargaOtr as number)
    .filter((n) => n > 0);
  if (!angka.length) return undefined;
  const rp = (n: number) => 'Rp ' + n.toLocaleString('id-ID');
  return `${rp(Math.min(...angka))} - ${rp(Math.max(...angka))}`;
}

/** Kota dari site.areaLayanan + provinsi. "Surakarta (Solo)" -> "Surakarta". */
export function areaServed(site: SiteConfig) {
  return [
    ...site.areaLayanan.map((k) => ({
      '@type': 'City',
      name: k.kota.replace(/\s*\(.*\)$/, ''),
    })),
    { '@type': 'AdministrativeArea', name: PROVINSI },
  ];
}

/** Katalog penawaran per merek — nama model dari data, bukan ditulis ulang. */
export function offerCatalog(site: SiteConfig) {
  const per = new Map<string, string[]>();
  for (const c of getAllCars()) {
    const m = merek(c);
    per.set(m, [...(per.get(m) ?? []), c.nama]);
  }
  return [...per.entries()].map(([m, model]) => ({
    '@type': 'OfferCatalog',
    name: `Lineup ${m} ${site.address.locality}`,
    itemListElement: model.map((nama) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Car', name: nama, brand: { '@type': 'Brand', name: m } },
    })),
  }));
}

/** Person — konsultan yang benar-benar melayani, dengan nama.
    Satu-satunya entitas di situs ini yang tidak dimiliki domain saudaranya. */
export function personSchema(site: SiteConfig, base: string) {
  return {
    '@type': 'Person',
    '@id': new URL('/#konsultan', base).href,
    name: site.salesName,
    jobTitle: site.salesTitle ?? `Sales Consultant ${site.brand}`,
    telephone: '+' + site.whatsapp,
    worksFor: { '@id': new URL('/#organisasi', base).href },
    areaServed: areaServed(site),
    knowsLanguage: ['id', 'jv'],
    sameAs: Object.values(site.social).filter(Boolean),
  };
}

/** AutoDealer global — identitas bisnis fisik, dipakai di semua halaman. */
export function autoDealerSchema(site: SiteConfig, base: string) {
  const merekAda = [...new Set(getAllCars().map(merek))];
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    '@id': new URL('/#organisasi', base).href,
    name: site.dealerName,
    alternateName: site.brand,
    description: site.seo.defaultDescription,
    url: new URL('/', base).href,
    logo: new URL('/logo-omoda-jaecoo.png', base).href,
    image: new URL('/og-omoda-04.jpg', base).href,
    telephone: '+' + site.whatsapp,
    priceRange: priceRange(),
    currenciesAccepted: 'IDR',
    paymentAccepted: 'Tunai, Kredit (leasing), Tukar tambah',
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address.street,
      addressLocality: site.address.locality,
      addressRegion: site.address.region,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: site.geo
      ? { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng }
      : undefined,
    hasMap: site.mapUrl,
    areaServed: areaServed(site),
    openingHoursSpecification: site.openingHours
      .map((j) => {
        const hari = hariKeSchema(j.hari);
        if (!hari.length) return undefined;
        return {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: hari,
          opens: j.buka,
          closes: j.tutup,
        };
      })
      .filter(Boolean),
    /* Showroom ini membawa dua merek. Tanpa ini sinyal merek hilang sama
       sekali dari entitas dealernya. */
    brand: merekAda.map((m) => ({ '@type': 'Brand', name: m })),
    hasOfferCatalog: offerCatalog(site),
    employee: personSchema(site, base),
    sameAs: Object.values(site.social).filter(Boolean),
  };
}

/** WebSite — entitas situs, penerbitnya dealer di atas. */
export function webSiteSchema(site: SiteConfig, base: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': new URL('/#situs', base).href,
    url: new URL('/', base).href,
    name: site.brand,
    inLanguage: 'id-ID',
    publisher: { '@id': new URL('/#organisasi', base).href },
  };
}

/** BreadcrumbList — remah yang menggantikan URL mentah di hasil pencarian. */
export function breadcrumbSchema(items: { nama: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.nama,
      item: it.url,
    })),
  };
}
