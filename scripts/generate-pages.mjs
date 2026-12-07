/**
 * generate-pages.mjs — Generator halaman statis untuk SEO
 * Menghasilkan: /produk/<slug>/, /kategori/<slug>/, hub /produk/ & /kategori/, dan sitemap.xml
 * Dijalankan otomatis setelah `vite build` (lihat package.json → scripts.build)
 */
import { createClient } from '@sanity/client';
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, '..', 'dist');
const SITE = 'https://www.tokofitnesssurabaya.com';
const WA_DEFAULT = '6281332345448';

const client = createClient({
  projectId: '856jrik3',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: false,
});

/* ---------- util ---------- */
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

const rp = (n) =>
  'Rp' + Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: 0 });

const img = (url, w = 900) =>
  !url ? '' : url.includes('cdn.sanity.io') ? `${url}?w=${w}&auto=format&fit=max&q=80` : url;

const metaDesc = (text, fallback) => {
  const clean = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return fallback;
  return (clean.length > 155 ? clean.slice(0, 152).trimEnd() + '…' : clean);
};

const textToHtml = (text) => {
  const t = String(text || '').trim();
  if (!t) return '';
  return esc(t)
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
    .join('');
};

const writePage = (relDir, html) => {
  const dir = join(DIST, relDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
};

/* ---------- template dasar ---------- */
function page({ title, description, canonical, ogImage, jsonLd, body, breadcrumbHtml }) {
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Toko Fitness Surabaya">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage || `${SITE}/og-image.jpg`}">
<meta property="og:locale" content="id_ID">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#111827;background:#fff;line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
img{max-width:100%;display:block}
.wrap{max-width:1120px;margin:0 auto;padding:0 16px}
header{background:#111827;color:#fff;position:sticky;top:0;z-index:50}
.nav{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 0}
.brand{font-weight:900;font-size:17px;letter-spacing:-.3px;text-transform:uppercase;font-style:italic}
.brand span{color:#ef4444}
.nav a.lnk{font-size:14px;font-weight:600;color:#d1d5db}
.nav a.lnk:hover{color:#fff}
.btn{display:inline-flex;align-items:center;gap:8px;background:#dc2626;color:#fff;font-weight:800;font-size:14px;padding:11px 20px;border-radius:999px;transition:.2s}
.btn:hover{background:#b91c1c}
.btn.ghost{background:#1f2937;border:1px solid #374151}
.btn.ghost:hover{background:#374151}
.crumb{font-size:13px;color:#6b7280;padding:16px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.crumb a:hover{color:#dc2626}
.crumb b{color:#111827;font-weight:600}
h1{font-size:clamp(24px,4vw,36px);font-weight:900;letter-spacing:-.5px;line-height:1.2}
.tag{display:inline-block;background:#fee2e2;color:#b91c1c;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:1px;padding:5px 10px;border-radius:999px;margin-bottom:12px}
.prod{display:grid;grid-template-columns:1fr;gap:32px;padding-bottom:40px}
@media(min-width:880px){.prod{grid-template-columns:1.05fr 1fr;gap:48px}}
.gallery{background:#f9fafb;border:1px solid #f3f4f6;border-radius:24px;padding:16px}
.main-img{border-radius:16px;aspect-ratio:1/1;object-fit:contain;background:#fff;width:100%}
.thumbs{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}
.thumbs img{width:64px;height:64px;object-fit:cover;border-radius:10px;border:2px solid #e5e7eb;cursor:pointer}
.price{font-size:clamp(26px,4vw,34px);font-weight:900;color:#dc2626;margin:10px 0}
.price s{font-size:16px;color:#9ca3af;font-weight:600;margin-left:10px}
.meta{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}
.chip{background:#f3f4f6;border:1px solid #e5e7eb;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px;color:#374151}
.chip.ok{background:#ecfdf5;border-color:#a7f3d0;color:#047857}
.chip.no{background:#fef2f2;border-color:#fecaca;color:#b91c1c}
.desc h2,.specs h2{font-size:18px;font-weight:900;margin:26px 0 10px}
.desc p{color:#374151;font-size:15px;margin-bottom:10px}
.specs-box{background:#f9fafb;border:1px solid #f3f4f6;border-radius:16px;padding:18px;white-space:pre-wrap;font-size:14px;color:#374151}
.cta-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:20px;padding-bottom:48px}
.card{background:#fff;border:1px solid #f3f4f6;border-radius:20px;overflow:hidden;transition:.2s;display:flex;flex-direction:column}
.card:hover{box-shadow:0 18px 40px -18px rgba(0,0,0,.25);transform:translateY(-3px)}
.card .ph{aspect-ratio:1/1;background:#f9fafb;overflow:hidden}
.card .ph img{width:100%;height:100%;object-fit:cover;transition:.5s}
.card:hover .ph img{transform:scale(1.06)}
.card .bd{padding:14px 16px 18px;display:flex;flex-direction:column;gap:6px;flex:1}
.card .cat{font-size:10px;font-weight:800;color:#dc2626;text-transform:uppercase;letter-spacing:.8px}
.card .nm{font-size:14px;font-weight:800;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card .pr{font-size:16px;font-weight:900;color:#111827;margin-top:auto}
.sec-title{font-size:clamp(20px,3vw,28px);font-weight:900;letter-spacing:-.4px;margin:8px 0 22px}
.lead{color:#6b7280;font-size:15px;max-width:760px;margin-bottom:8px}
footer{background:#111827;color:#9ca3af;font-size:14px;padding:36px 0 44px;margin-top:20px}
footer .fg{display:grid;gap:24px;grid-template-columns:1fr}
@media(min-width:760px){footer .fg{grid-template-columns:2fr 1fr 1fr}}
footer h3{color:#fff;font-size:14px;font-weight:800;text-transform:uppercase;letter-spacing:1px;margin-bottom:12px}
footer a:hover{color:#fff}
footer ul{list-style:none;display:grid;gap:8px}
.fbrand{font-weight:900;color:#fff;font-style:italic;text-transform:uppercase;font-size:16px;margin-bottom:8px}
.fbrand span{color:#ef4444}
</style>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>
<body>
<header>
  <div class="wrap nav">
    <a class="brand" href="/">Toko Fitness <span>Surabaya</span></a>
    <nav style="display:flex;gap:18px;align-items:center">
      <a class="lnk" href="/kategori/">Kategori</a>
      <a class="lnk" href="/produk/">Semua Produk</a>
      <a class="lnk" href="/panduan/">Panduan</a>
      <a class="lnk" href="/harga/">Harga</a>
      <a class="btn" href="https://wa.me/${WA_DEFAULT}?text=Halo%20Toko%20Fitness%20Surabaya%2C%20saya%20ingin%20bertanya%20tentang%20produk" target="_blank" rel="noopener">Chat WhatsApp</a>
    </nav>
  </div>
</header>
<main class="wrap">
  ${breadcrumbHtml || ''}
  ${body}
</main>
<footer>
  <div class="wrap fg">
    <div>
      <div class="fbrand">Toko Fitness <span>Surabaya</span></div>
      <p>Pusat alat gym, treadmill elektrik, sepeda statis, dumbbell & home gym original. Garansi resmi 1 tahun. Siap kirim & pasang di Surabaya, Sidoarjo, Gresik.</p>
      <p style="margin-top:10px">📍 Surabaya, Jawa Timur 60111 · 📞 +62 813-3234-5448</p>
    </div>
    <div>
      <h3>Jelajahi</h3>
      <ul>
        <li><a href="/">Beranda</a></li>
        <li><a href="/kategori/">Kategori Produk</a></li>
        <li><a href="/produk/">Semua Produk</a></li>
        <li><a href="/panduan/">Panduan &amp; Tips</a></li>
        <li><a href="/harga/">Daftar Harga</a></li>
      </ul>
    </div>
    <div>
      <h3>Kategori Populer</h3>
      <ul>
        <li><a href="/kategori/treadmill/">Treadmill</a></li>
        <li><a href="/kategori/sepeda-statis-and-crosstrainer/">Sepeda Statis &amp; Crosstrainer</a></li>
        <li><a href="/kategori/home-gym-and-bench-press/">Home Gym</a></li>
        <li><a href="/kategori/dumbbell-and-weight-plate/">Dumbbell</a></li>
      </ul>
    </div>
  </div>
</footer>
</body>
</html>`;
}

const crumb = (parts) =>
  `<nav class="crumb" aria-label="Breadcrumb">${parts
    .map((p, i) =>
      i === parts.length - 1
        ? `<b>${esc(p.name)}</b>`
        : `<a href="${p.url}">${esc(p.name)}</a><span>›</span>`
    )
    .join('')}</nav>`;

/* ── Panduan (blog SEO): frontmatter + markdown mini ── */
function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta = {};
  if (m) {
    for (const line of m[1].split('\n')) {
      const i = line.indexOf(':');
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return { meta, body: (m ? m[2] : raw).trim() };
}

function mdToHtml(md) {
  const e = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = (s) =>
    e(s)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" style="color:#dc2626;font-weight:700">$1</a>');
  const out = [];
  let inList = false;
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    if (!line) {
      if (inList) { out.push('</ul>'); inList = false; }
      continue;
    }
    if (line.startsWith('### ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h3>${inline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h2>${inline(line.slice(3))}</h2>`);
    } else if (line.startsWith('- ')) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${inline(line.slice(2))}</li>`);
    } else {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  if (inList) out.push('</ul>');
  return out.join('\n');
}

const card = (p, catSlug) => `
<a class="card" href="/produk/${p.slug}/">
  <div class="ph"><img src="${img(p.mainImage, 480)}" alt="${esc(p.name)}" loading="lazy" width="480" height="480"></div>
  <div class="bd">
    <span class="cat">${esc(p.categoryName)}</span>
    <span class="nm">${esc(p.name)}</span>
    <span class="pr">${rp(p.price)}</span>
  </div>
</a>`;

/* ---------- main ---------- */
/* ===== Peta panduan terkait per kategori (internal link SEO) ===== */
const PANDUAN_LABEL = {
  'cara-memilih-treadmill': 'Cara Memilih Treadmill',
  'treadmill-manual-vs-elektrik': 'Treadmill Manual vs Elektrik',
  'perawatan-treadmill-rumahan': 'Perawatan Treadmill Rumahan',
  'sepeda-statis-vs-treadmill': 'Sepeda Statis vs Treadmill',
  'cara-memilih-sepeda-statis': 'Cara Memilih Sepeda Statis',
  'crosstrainer-vs-sepeda-statis': 'Crosstrainer vs Sepeda Statis',
  'manfaat-sepeda-statis': 'Manfaat Sepeda Statis',
  'cara-memilih-dumbbell': 'Cara Memilih Dumbbell',
  'cara-memilih-kettlebell': 'Cara Memilih Kettlebell',
  'home-gym-ruang-sempit': 'Home Gym Ruang Sempit',
  'home-gym-rumahan-pemula': 'Home Gym untuk Pemula',
  'gym-rumahan-budget-5-juta': 'Gym Rumah Budget5 Juta',
  'alat-fitness-outdoor': 'Alat Fitness Outdoor',
  'panduan-rubber-flooring-gym': 'Rubber Flooring Gym',
  'perawatan-alat-fitness-rumahan': 'Perawatan Alat Fitness',
  'alat-fitness-turunkan-berat-badan': 'Alat Fitness Turunkan Berat Badan',
  'alat-fitness-terbaik-pemula': 'Alat Fitness Terbaik untuk Pemula',
  'belanja-alat-fitness-surabaya': 'Belanja Alat Fitness Surabaya',
};
const PANDUAN_BY_CAT = {
  treadmill: ['cara-memilih-treadmill', 'treadmill-manual-vs-elektrik', 'perawatan-treadmill-rumahan', 'sepeda-statis-vs-treadmill'],
  'sepeda-statis-and-crosstrainer': ['cara-memilih-sepeda-statis', 'crosstrainer-vs-sepeda-statis', 'manfaat-sepeda-statis', 'alat-fitness-turunkan-berat-badan'],
  'dumbbell-and-weight-plate': ['cara-memilih-dumbbell', 'cara-memilih-kettlebell', 'alat-fitness-turunkan-berat-badan'],
  'home-gym-and-bench-press': ['home-gym-ruang-sempit', 'home-gym-rumahan-pemula', 'gym-rumahan-budget-5-juta', 'cara-memilih-dumbbell'],
  'fitness-outdoor': ['alat-fitness-outdoor', 'alat-fitness-terbaik-pemula'],
  'rubber-flooring': ['panduan-rubber-flooring-gym', 'perawatan-alat-fitness-rumahan', 'home-gym-ruang-sempit'],
  commercial: ['alat-fitness-terbaik-pemula', 'cara-memilih-treadmill'],
  accessories: ['alat-fitness-turunkan-berat-badan', 'alat-fitness-terbaik-pemula', 'cara-memilih-kettlebell'],
  sparepart: ['perawatan-alat-fitness-rumahan', 'perawatan-treadmill-rumahan'],
};
const panduanSection = (catSlug) => {
  const slugs = PANDUAN_BY_CAT[catSlug] || ['alat-fitness-terbaik-pemula', 'alat-fitness-turunkan-berat-badan'];
  const links = slugs
    .filter((s) => PANDUAN_LABEL[s])
    .map((s) => `<a class="lnk" href="/panduan/${s}/" style="margin-right:14px">📖 ${PANDUAN_LABEL[s]}</a>`)
    .join('');
  return `<div style="margin:26px 0;padding:16px 20px;border:1px solid rgba(148,163,184,.35);border-radius:14px"><b style="font-size:14px;letter-spacing:.05em;text-transform:uppercase;opacity:.75">Panduan Terkait</b><div style="margin-top:8px;font-size:14px;line-height:2">${links}</div></div>`;
};

async function main() {
  if (!existsSync(DIST)) {
    console.error('dist/ tidak ada — jalankan `vite build` dulu.');
    process.exit(1);
  }

  const [products, categories, store] = await Promise.all([
    client.fetch(`*[_type=="product"] | order(_createdAt desc) {
      _id, name, price, discountPrice, description, specs, tag, stock, rating, _updatedAt,
      "slug": slug.current,
      "mainImage": coalesce(image.asset->url, foto.asset->url, photo.asset->url, gambar.asset->url, ""),
      "gallery": coalesce(images[].asset->url, gallery[].asset->url, photos[].asset->url, []),
      "categoryName": coalesce(category->name, category->title, kategori->name, kategori->title, "Umum"),
      "categorySlug": coalesce(category->slug.current, kategori->slug.current, "")
    }`),
    client.fetch(`*[_type=="category"] | order(order asc) {
      _id, name, description, order,
      "slug": slug.current,
      "image": image.asset->url
    }`),
    client.fetch(`*[_type=="storeConfig"][0]{ name, phone, address }`),
  ]);

  if (!products.length) throw new Error('Produk tidak ditemukan di Sanity');

  // slug aman + unik
  const usedSlugs = new Set();
  for (const p of products) {
    let s = p.slug || slugify(p.name) || p._id;
    while (usedSlugs.has(s)) s = `${s}-${slugify(p._id).slice(0, 6)}`;
    usedSlugs.add(s);
    p.slug = s;
    if (!p.gallery?.length && p.mainImage) p.gallery = [p.mainImage];
    if (!p.gallery?.length) p.gallery = [];
  }

  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const catByName = new Map(categories.map((c) => [c.name, c]));
  for (const p of products) {
    if (!p.categorySlug || !catBySlug.has(p.categorySlug)) {
      const match = catByName.get(p.categoryName);
      p.categorySlug = match ? match.slug : '';
    }
  }

  const byCategory = new Map();
  for (const p of products) {
    if (!p.categorySlug) continue;
    if (!byCategory.has(p.categorySlug)) byCategory.set(p.categorySlug, []);
    byCategory.get(p.categorySlug).push(p);
  }

  const phone = (store?.phone || '').replace(/\D/g, '');
  const wa = phone.startsWith('0') ? '62' + phone.slice(1) : phone.startsWith('62') ? phone : WA_DEFAULT;

  const waLink = (name) =>
    `https://wa.me/${wa}?text=${encodeURIComponent(`Halo Toko Fitness Surabaya, saya tertarik dengan produk *${name}*`)}`;

  /* =====1. Halaman produk ===== */
  for (const p of products) {
    const canonical = `${SITE}/produk/${p.slug}/`;
    const og = img(p.mainImage, 1200) || `${SITE}/og-image.jpg`;
    const description = metaDesc(
      p.description,
      `${p.name} — harga ${rp(p.price)} di Surabaya. Garansi resmi, siap kirim & pasang di Surabaya, Sidoarjo, Gresik.`
    );
    const related = (byCategory.get(p.categorySlug) || [])
      .filter((r) => r._id !== p._id)
      .slice(0, 8);

    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.name,
        image: p.gallery.map((g) => img(g, 1200)),
        description,
        sku: p._id,
        brand: { '@type': 'Brand', name: 'Toko Fitness Surabaya' },
        ...(p.rating ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: String(p.rating), reviewCount: '1' } } : {}),
        offers: {
          '@type': 'Offer',
          priceCurrency: 'IDR',
          price: String(p.price || 0),
          availability: (p.stock ?? 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          url: canonical,
          seller: { '@type': 'Organization', name: 'Toko Fitness Surabaya' },
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${SITE}/` },
          ...(p.categorySlug
            ? [{ '@type': 'ListItem', position: 2, name: p.categoryName, item: `${SITE}/kategori/${p.categorySlug}/` }]
            : []),
          { '@type': 'ListItem', position: p.categorySlug ? 3 : 2, name: p.name, item: canonical },
        ],
      },
    ];

    const body = `
<div class="prod">
  <div class="gallery">
    <img class="main-img" src="${img(p.mainImage, 900)}" alt="${esc(p.name)}" width="900" height="900" fetchpriority="high">
    ${p.gallery.length > 1 ? `<div class="thumbs">${p.gallery.slice(0, 8).map((g) => `<img src="${img(g, 200)}" alt="${esc(p.name)}" loading="lazy">`).join('')}</div>` : ''}
  </div>
  <div>
    <span class="tag">${esc(p.categoryName)}</span>
    <h1>${esc(p.name)}</h1>
    <div class="price">${rp(p.price)}${p.discountPrice && p.discountPrice < p.price ? `<s>${rp(p.discountPrice)}</s>` : ''}</div>
    <div class="meta">
      <span class="chip ok">✅ Stok tersedia${(p.stock ?? 0) > 0 ? ` (${p.stock})` : ''}</span>
      <span class="chip">🛡️ Garansi Resmi 1 Tahun</span>
      <span class="chip">🚚 Kirim & Pasang Surabaya–Sidoarjo–Gresik</span>
      <span class="chip">✅100% Original & Baru</span>
    </div>
    <div class="desc">
      <h2>Deskripsi Produk</h2>
      ${textToHtml(p.description) || '<p>Hubungi kami untuk informasi detail produk ini.</p>'}
    </div>
    ${
      p.specs
        ? `<div class="specs"><h2>Spesifikasi</h2><div class="specs-box">${esc(p.specs)}</div></div>`
        : ''
    }
    <p style="margin-top:18px;font-size:14px">${(PANDUAN_BY_CAT[p.categorySlug] || ['alat-fitness-terbaik-pemula']).slice(0, 3).map((s) => `<a class="lnk" href="/panduan/${s}/" style="margin-right:12px">📖 ${PANDUAN_LABEL[s] || s}</a>`).join('')}</p>
    <div class="cta-row">
      <a class="btn" href="${waLink(p.name)}" target="_blank" rel="noopener">💬 Tanya via WhatsApp</a>
      <a class="btn ghost" href="${p.categorySlug ? `/kategori/${p.categorySlug}/` : '/produk/'}">Lihat ${p.categorySlug ? 'Kategori' : 'Semua'} Lainnya</a>
    </div>
  </div>
</div>
${
  related.length
    ? `<h2 class="sec-title">Produk ${esc(p.categoryName)} Lainnya</h2>
<div class="grid">${related.map((r) => card(r)).join('')}</div>`
    : ''
}`;

    const breadcrumbHtml = crumb([
      { name: 'Beranda', url: '/' },
      ...(p.categorySlug ? [{ name: p.categoryName, url: `/kategori/${p.categorySlug}/` }] : []),
      { name: p.name },
    ]);

    writePage(
      join('produk', p.slug),
      page({
        title: `${p.name} — ${rp(p.price)} | Toko Fitness Surabaya`,
        description,
        canonical,
        ogImage: og,
        jsonLd,
        body,
        breadcrumbHtml,
      })
    );
  }

  /* =====2. Halaman kategori ===== */
  for (const c of categories) {
    const list = byCategory.get(c.slug) || [];
    const canonical = `${SITE}/kategori/${c.slug}/`;
    const description = metaDesc(
      c.description,
      `Jual ${c.name} di Surabaya — ${list.length} produk tersedia. Garansi resmi, siap kirim & pasang di Surabaya, Sidoarjo, Gresik.`
    );
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `Jual ${c.name} di Surabaya`,
      description,
      url: canonical,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: list.length,
        itemListElement: list.slice(0, 50).map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE}/produk/${p.slug}/`,
          name: p.name,
        })),
      },
    };

    const body = `
<span class="tag">Kategori</span>
<h1>Jual ${esc(c.name)} di Surabaya</h1>
<p class="lead">${esc(c.description || `${list.length} produk ${c.name} tersedia — garansi resmi, siap kirim & pasang di Surabaya, Sidoarjo, Gresik.`)}</p>
<p class="lead" style="margin-bottom:22px"><b>${list.length} produk</b> tersedia di kategori ini.</p>
${panduanSection(c.slug)}
<div class="grid">${list.map((p) => card(p)).join('')}</div>`;

    writePage(
      join('kategori', c.slug),
      page({
        title: `Jual ${c.name} di Surabaya — ${list.length} Produk | Toko Fitness Surabaya`,
        description,
        canonical,
        ogImage: img(c.image, 1200) || `${SITE}/og-image.jpg`,
        jsonLd,
        body,
        breadcrumbHtml: crumb([{ name: 'Beranda', url: '/' }, { name: 'Kategori', url: '/kategori/' }, { name: c.name }]),
      })
    );
  }

  /* =====3. Hub /produk/ ===== */
  {
    const canonical = `${SITE}/produk/`;
    const description =
      'Katalog lengkap alat fitness Toko Fitness Surabaya — treadmill, home gym, dumbbell, sepeda statis & lainnya. Garansi resmi, siap kirim & pasang.';
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Semua Produk — Toko Fitness Surabaya',
      description,
      url: canonical,
    };
    const body = `
<span class="tag">Katalog</span>
<h1>Semua Produk (${products.length})</h1>
<p class="lead">Katalog lengkap alat gym & fitness original — garansi resmi, siap kirim dan pasang di Surabaya, Sidoarjo, Gresik.</p>
<div class="grid">${products.map((p) => card(p)).join('')}</div>`;
    writePage(
      'produk',
      page({
        title: `Semua Produk Alat Fitness (${products.length}) | Toko Fitness Surabaya`,
        description,
        canonical,
        ogImage: `${SITE}/og-image.jpg`,
        jsonLd,
        body,
        breadcrumbHtml: crumb([{ name: 'Beranda', url: '/' }, { name: 'Semua Produk' }]),
      })
    );
  }

  /* =====4. Hub /kategori/ ===== */
  {
    const canonical = `${SITE}/kategori/`;
    const description =
      'Jelajahi kategori alat fitness: Treadmill, Commercial, Home Gym, Dumbbell, Fitness Outdoor, dan lainnya — Toko Fitness Surabaya.';
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Kategori Produk — Toko Fitness Surabaya',
      description,
      url: canonical,
    };
    const body = `
<span class="tag">Kategori</span>
<h1>Pilih Berdasarkan Kategori</h1>
<p class="lead">Temukan alat fitness sesuai kebutuhan latihan Anda.</p>
<div class="grid">${categories
      .map(
        (c) => `
<a class="card" href="/kategori/${c.slug}/">
  <div class="ph"><img src="${img(c.image, 480)}" alt="${esc(c.name)}" loading="lazy" width="480" height="480"></div>
  <div class="bd">
    <span class="cat">${(byCategory.get(c.slug) || []).length} produk</span>
    <span class="nm">${esc(c.name)}</span>
  </div>
</a>`
      )
      .join('')}</div>`;
    writePage(
      'kategori',
      page({
        title: `Kategori Alat Fitness Surabaya | Toko Fitness Surabaya`,
        description,
        canonical,
        ogImage: `${SITE}/og-image.jpg`,
        jsonLd,
        body,
        breadcrumbHtml: crumb([{ name: 'Beranda', url: '/' }, { name: 'Kategori' }]),
      })
    );
  }

  /* =====4b. Panduan (blog SEO) ===== */
  const PANDUAN_DIR = join(__dirname, '..', 'content', 'panduan');
  const panduanList = [];
  if (existsSync(PANDUAN_DIR)) {
    const files = readdirSync(PANDUAN_DIR).filter((f) => f.endsWith('.md')).sort();
    for (const f of files) {
      const { meta, body } = parseFrontmatter(readFileSync(join(PANDUAN_DIR, f), 'utf8'));
      if (!meta.slug || !meta.title) {
        console.warn(`⚠ panduan ${f}: slug/title kosong — dilewati`);
        continue;
      }
      const todayStr = new Date().toISOString().slice(0, 10);
      const date = meta.date || todayStr;
      const canonical = `${SITE}/panduan/${meta.slug}/`;
      const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: meta.title,
        description: meta.description || '',
        datePublished: date,
        dateModified: date,
        inLanguage: 'id',
        author: { '@type': 'Organization', name: 'Toko Fitness Surabaya', url: SITE },
        publisher: {
          '@type': 'Organization',
          name: 'Toko Fitness Surabaya',
          logo: { '@type': 'ImageObject', url: `${SITE}/logo.png` },
        },
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
        image: `${SITE}/og-image.jpg`,
      };
      const bodyHtml = `
<span class="tag">Panduan</span>
<h1>${esc(meta.title)}</h1>
<p class="lead">${esc(meta.description || '')}</p>
<div class="desc">${mdToHtml(body)}</div>
<div class="cta-row">
  <a class="btn" href="/produk/">Lihat Semua Produk</a>
  <a class="btn ghost" href="https://wa.me/${WA_DEFAULT}?text=Halo%20Toko%20Fitness%20Surabaya%2C%20saya%20ingin%20bertanya" target="_blank" rel="noopener">Tanya via WhatsApp</a>
</div>`;
      writePage(`panduan/${meta.slug}`, page({
        title: `${meta.title} | Toko Fitness Surabaya`,
        description: meta.description || meta.title,
        canonical,
        jsonLd,
        body: bodyHtml,
        breadcrumbHtml: crumb([
          { name: 'Beranda', url: '/' },
          { name: 'Panduan', url: '/panduan/' },
          { name: meta.title },
        ]),
      }));
      panduanList.push({ slug: meta.slug, title: meta.title, description: meta.description || '', date });
    }
  }

  // Hub /panduan/
  const hubCards = panduanList
    .map(
      (g) => `
    <a class="card" href="/panduan/${g.slug}/" style="padding:20px;display:block">
      <div class="cat">Panduan</div>
      <div class="nm" style="-webkit-line-clamp:3">${esc(g.title)}</div>
      <p class="lead" style="font-size:13px;margin:8px 0 0">${esc(g.description)}</p>
    </a>`
    )
    .join('');
  writePage('panduan', page({
    title: 'Panduan Alat Fitness & Tips Olahraga | Toko Fitness Surabaya',
    description:
      'Kumpulan panduan memilih, merawat, dan membeli alat fitness — tips treadmill, home gym, dumbbell, sepeda statis, dan olahraga di rumah.',
    canonical: `${SITE}/panduan/`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Panduan Alat Fitness',
      url: `${SITE}/panduan/`,
      inLanguage: 'id',
      about: { '@type': 'Organization', name: 'Toko Fitness Surabaya', url: SITE },
      hasPart: panduanList.map((g) => ({
        '@type': 'Article',
        headline: g.title,
        url: `${SITE}/panduan/${g.slug}/`,
        datePublished: g.date,
      })),
    },
    body: `
<span class="tag">Panduan &amp; Tips</span>
<h1>Panduan Alat Fitness</h1>
<p class="lead">Tips memilih, merawat, dan membeli alat fitness — dari treadmill hingga home gym. Ditulis untuk pemula yang ingin olahraga di rumah tanpa salah beli.</p>
<div class="grid">${hubCards}</div>`,
    breadcrumbHtml: crumb([{ name: 'Beranda', url: '/' }, { name: 'Panduan' }]),
  }));

  /* =====4c. Harga (SEO transactional) ===== */
  const HARGA_DIR = join(__dirname, '..', 'content', 'harga');
  const hargaList = [];
  if (existsSync(HARGA_DIR)) {
    const files = readdirSync(HARGA_DIR).filter((f) => f.endsWith('.md')).sort();
    for (const f of files) {
      const { meta, body } = parseFrontmatter(readFileSync(join(HARGA_DIR, f), 'utf8'));
      if (!meta.slug || !meta.title) {
        console.warn(`⚠ harga ${f}: slug/title kosong — dilewati`);
        continue;
      }
      const todayStr = new Date().toISOString().slice(0, 10);
      const date = meta.date || todayStr;
      const canonical = `${SITE}/harga/${meta.slug}/`;
      const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: meta.title,
        description: meta.description || '',
        datePublished: date,
        dateModified: date,
        inLanguage: 'id',
        author: { '@type': 'Organization', name: 'Toko Fitness Surabaya', url: SITE },
        publisher: {
          '@type': 'Organization',
          name: 'Toko Fitness Surabaya',
          logo: { '@type': 'ImageObject', url: `${SITE}/logo.png` },
        },
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
        image: `${SITE}/og-image.jpg`,
      };
      const bodyHtml = `
<span class="tag">Daftar Harga</span>
<h1>${esc(meta.title)}</h1>
<p class="lead">${esc(meta.description || '')}</p>
<div class="desc">${mdToHtml(body)}</div>
<div class="cta-row">
  <a class="btn" href="/produk/">Lihat Semua Produk</a>
  <a class="btn ghost" href="https://wa.me/${WA_DEFAULT}?text=Halo%20Toko%20Fitness%20Surabaya%2C%20saya%20ingin%20bertanya%20harga" target="_blank" rel="noopener">Tanya via WhatsApp</a>
</div>`;
      writePage(`harga/${meta.slug}`, page({
        title: `${meta.title} | Toko Fitness Surabaya`,
        description: meta.description || meta.title,
        canonical,
        jsonLd,
        body: bodyHtml,
        breadcrumbHtml: crumb([
          { name: 'Beranda', url: '/' },
          { name: 'Harga', url: '/harga/' },
          { name: meta.title },
        ]),
      }));
      hargaList.push({ slug: meta.slug, title: meta.title, description: meta.description || '', date });
    }
  }

  // Hub /harga/
  const hargaCards = hargaList
    .map(
      (g) => `
    <a class="card" href="/harga/${g.slug}/" style="padding:20px;display:block">
      <div class="cat">Daftar Harga</div>
      <div class="nm" style="-webkit-line-clamp:3">${esc(g.title)}</div>
      <p class="lead" style="font-size:13px;margin:8px 0 0">${esc(g.description)}</p>
    </a>`
    )
    .join('');
  writePage('harga', page({
    title: 'Daftar Harga Alat Fitness Surabaya | Toko Fitness Surabaya',
    description:
      'Harga treadmill, sepeda statis, dumbbell, rubber flooring, dan home gym di Surabaya — rentang harga terbaru, garansi resmi, kirim & pasang.',
    canonical: `${SITE}/harga/`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Daftar Harga Alat Fitness',
      url: `${SITE}/harga/`,
      inLanguage: 'id',
      about: { '@type': 'Organization', name: 'Toko Fitness Surabaya', url: SITE },
      hasPart: hargaList.map((g) => ({
        '@type': 'Article',
        headline: g.title,
        url: `${SITE}/harga/${g.slug}/`,
        datePublished: g.date,
      })),
    },
    body: `
<span class="tag">Daftar Harga</span>
<h1>Daftar Harga Alat Fitness</h1>
<p class="lead">Rentang harga terbaru treadmill, sepeda statis, dumbbell, rubber flooring, dan home gym di Toko Fitness Surabaya. Harga dapat berubah menurut promo — konfirmasi via WhatsApp untuk penawaran terbaik.</p>
<div class="grid">${hargaCards}</div>`,
    breadcrumbHtml: crumb([{ name: 'Beranda', url: '/' }, { name: 'Harga' }]),
  }));

  /* =====5. Sitemap ===== */
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${SITE}/`, priority: '1.0' },
    { loc: `${SITE}/produk/`, priority: '0.9' },
    { loc: `${SITE}/kategori/`, priority: '0.9' },
    { loc: `${SITE}/panduan/`, priority: '0.8' },
    { loc: `${SITE}/harga/`, priority: '0.8' },
    ...categories.map((c) => ({ loc: `${SITE}/kategori/${c.slug}/`, priority: '0.8' })),
    ...products.map((p) => ({ loc: `${SITE}/produk/${p.slug}/`, priority: '0.7', lastmod: (p._updatedAt || '').slice(0, 10) })),
    ...panduanList.map((g) => ({ loc: `${SITE}/panduan/${g.slug}/`, priority: '0.6', lastmod: g.date })),
    ...hargaList.map((g) => ({ loc: `${SITE}/harga/${g.slug}/`, priority: '0.7', lastmod: g.date })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod || today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
  writeFileSync(join(DIST, 'sitemap.xml'), sitemap);

  console.log(
    `✅ generate-pages: ${products.length} produk + ${categories.length} kategori +3 hub + ${panduanList.length} panduan + ${hargaList.length} harga + sitemap (${urls.length} URL)`
  );
}

main().catch((err) => {
  console.error('❌ generate-pages gagal:', err.message);
  process.exit(1);
});
