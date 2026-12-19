import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const messages = Object.freeze({
  "umum": "Halo Admin Mumtaz Store, saya ingin cek stok produk. Bisa dibantu?",
  "jam": "Halo Admin Mumtaz Store, saya ingin cek stok jam tangan. Model apa saja yang tersedia dan bagaimana ketentuan garansi 1 tahunnya?",
  "sarung": "Halo Admin Mumtaz Store, saya ingin cek stok sarung. Boleh lihat pilihan motif untuk pembelian satuan atau partai besar?",
  "seragam": "Halo Admin Mumtaz Store, saya ingin pesan sarung untuk seragam. Motif apa saja yang tersedia dan berapa jumlah yang bisa dipesan untuk tiap motif?",
  "konter": "Halo Admin Mumtaz Store, saya ingin bertanya tentang layanan konter. Layanan apa saja yang tersedia?",
  "jne": "Halo Admin Mumtaz Store, saya ingin bertanya tentang layanan JNE. Layanan apa saja yang tersedia dan kapan saya bisa datang?",
  "arah": "Halo Admin Mumtaz Store, saya mau datang ke toko. Boleh minta patokan lokasi di Bajingjowo?"
});
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
export function chatUrl(number, key) {
  if (typeof number !== 'string' || !Object.hasOwn(messages,key)) return null;
  const n = number.trim().replace(/[ ()-]/g,'').replace(/^\+/,'').replace(/^08/,'628');
  if (!/^628\d{7,12}$/.test(n) || /^628(?:(\d)\1+|1234567890\d*|12345678?9?)$/.test(n)) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(messages[key])}`;
}
function official(raw, service) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.pathname === '/') return null;
    const domains = {tiktok:['tiktok.com'],instagram:['instagram.com'], shopee:['shopee.co.id','shopee.co','shp.ee']};
    const host = u.hostname;
    const ok = service === 'maps' ? (host === 'maps.app.goo.gl' || host === 'maps.google.com' || ['www.google.com','google.com','www.google.co.id'].includes(host) && /^\/maps(?:\/|$)/.test(u.pathname)) : domains[service].some(d => host === d || host.endsWith('.'+d));
    return ok ? u.href : null;
  } catch { return null; }
}
const link = (href,label,cls='') => href ? `<a href="${esc(href)}"${cls?` class="${cls}"`:''}>${esc(label)}</a>` : '';
const weave='<span class="weave" aria-hidden="true"></span>';
const paths={watch:'M9 6l1-5h4l1 5m0 12-1 5h-4l-1-5 M12 5a7 7 0 1 0 .01 0 M12 8v4l3 2',sarong:'M3 7l12-4 6 13-12 5z M5 11l12-4 M7 16l12-4',konter:'M7 2h10v20H7z M10 18h4',jne:'M2 7l10-5 10 5v10l-10 5-10-5z M2 7l10 5 10-5 M12 12v10',pin:'M12 22s8-8 8-13a8 8 0 0 0-16 0c0 5 8 13 8 13z M12 6a3 3 0 1 0 .01 0'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`;
const mapFrame=(query,title)=>`<iframe class="store-map" title="${esc(title)}" src="https://www.google.com/maps?q=${encodeURIComponent(query)}&amp;z=17&amp;output=embed" width="480" height="240" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
function portrait(h) {
  if (!/^\/(?:[\w-]+\/)*[\w-]+\.webp$/.test(h.src)) throw new Error('Expected local WebP portrait');
  const stem=h.src.slice(0,-5), position=/^\d{1,3}% \d{1,3}%$/.test(h.position)?h.position:'50% 50%';
  return `<figure class="hero-portrait"><div class="portrait-frame" style="--hero-position:${position}"><img src="${h.src}" srcset="${stem}-480.webp 480w, ${stem}-768.webp 768w, ${h.src} 960w" sizes="(max-width:359px) calc(100vw - 32px), (max-width:479px) calc(100vw - 40px), (max-width:767px) 440px, (max-width:1023px) calc(46vw - 44px), (max-width:1119px) calc(50vw - 68px), 480px" width="960" height="540" fetchpriority="high" alt="${esc(h.alt)}" onerror="this.hidden=true;this.closest('figure').querySelector('figcaption').hidden=true"></div><figcaption>${h.kind==='illustration'?'<span>Foto ilustrasi</span>':''}${weave}</figcaption></figure>`;
}
export function render(c) {
  const chat=(key,label,cls)=>link(chatUrl(c.whatsapp,key),label,cls);
  const active=!!chatUrl(c.whatsapp,'umum'), name=esc(c.name), town='Bajingjowo, Rembang';
  const hours=[c.hours.open,c.hours.close].map(t=>esc(t.replace(':','.'))).join('–')+' WIB';
  const clock=`<p class="hours">Jam toko <strong>${hours}</strong></p>`;
  const product=(id,cls,title,highlight,body,actions)=>`<article id="${id}" class="product-panel ${cls}">${icon(cls)}<h3>${title}</h3><p>${highlight}</p><p>${body}</p>${active?`<div class="actions">${actions}</div>`:''}</article>`;
  const service=(id,title,desc)=>`<article id="${id}" class="service-row">${icon(id)}<div><h3>${title}</h3><p>${desc}</p></div>${chat(id,'Tanya layanan '+title.replace('Konter','konter'))}</article>`;
  const faq=(q,a)=>`<details><summary>${q}</summary><p>${a}</p></details>`;
  const quotes=(c.testimonials??[]).filter(t=>t.approved===true && t.quote && t.name).slice(0,3);
  const maps=official(c.mapsUrl,'maps');
  const logo=typeof c.logo==='string' && /^\/(?:[\w-]+\/)*[\w-]+\.(?:webp|png|svg)$/.test(c.logo);
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${name} Rembang | Jam Tangan, Sarung, Konter &amp; JNE</title><meta name="description" content="Sarung satuan dan seragam di Mumtaz. Temukan MIM Cell untuk jam tangan, aksesori HP, pulsa, JNE dan J&amp;T di Bajingjowo, Sarang, Rembang."><link rel="canonical" href="${esc(c.canonical)}"><link rel="stylesheet" href="/styles.css"></head><body>
<a class="skip" href="#utama">Lewati navigasi</a><header><div class="wrap"><a class="brand" href="#beranda" aria-label="${name}, kembali ke beranda">${logo?`<img width="274" height="224" src="${esc(c.logo)}" alt="${name}">`:name}</a><nav aria-label="Navigasi utama"><a href="#produk" class="desktop-only">Produk<span class="tablet-hide"> &amp; layanan</span></a><a href="#lokasi"><span class="mobile-only">${icon('pin')}</span>Lokasi</a>${link('#faq','Tanya jawab','desktop-only tablet-hide')}${chat('umum','Chat admin','desktop-only')}</nav></div></header>
<main id="utama"><section id="beranda" class="wrap hero-grid"><div><p class="eyebrow">${town}</p><h1 class="hero-title">Jam tangan dan sarung <em>pilihan</em> di Rembang.</h1><p class="lead">Cari sarung satuan atau seragam di Mumtaz. Untuk jam tangan bergaransi 1 tahun, pulsa, dan aksesori HP, mampir ke MIM Cell.</p>${clock}<div class="actions">${chat('umum','Tanya stok via WhatsApp','primary')||link('#produk','Lihat produk & layanan','primary')}${link('#lokasi','Lihat lokasi')}</div></div>${portrait(c.hero)}</section>
<section id="produk" class="section-pad"><div class="wrap"><h2>Produk &amp; layanan</h2><p>${active?'Pilih yang kamu cari. Admin akan membantu mengecek ketersediaannya lewat WhatsApp.':`Lihat pilihan produk dan layanan di ${name}, Bajingjowo.`}</p><div class="products-grid">
${product('jam-tangan','watch','Jam tangan','Garansi 1 tahun',active?'Punya model yang diincar? Tanyakan pilihan yang tersedia dan ketentuan garansinya.':'Lihat pilihan model dan tanyakan ketentuan garansi saat berkunjung.',chat('jam','Tanya stok jam tangan'))}
${product('sarung','sarong','Sarung','Satuan hingga partai besar',active?'Cari satu helai atau motif yang sama untuk satu rombongan? Tanyakan pilihan motif dan jumlah yang tersedia.':'Pilih sarung untuk dipakai sendiri atau pesan motif seragam untuk rombongan.',chat('sarung','Tanya stok sarung')+chat('seragam','Tanya sarung seragam'))}</div>
${service('konter','Konter',active?'Di MIM Cell ada aksesori HP, pulsa, dan layanan agen pulsa. Satu ruangan dengan bagian jam tangan, aksesori, boneka, dan alat tulis.':'Tanyakan layanan konter saat datang ke toko.')}
${service('jne','JNE',active?'Di MIM Cell juga ada JNE dan agen J&T. Tanyakan layanan pengiriman sebelum datang.':'Tanyakan layanan JNE saat datang ke toko.')}${active?'':link('#lokasi','Lihat lokasi toko')}</div></section>
<section id="galeri" class="wrap section-pad gallery"><h2>Galeri toko</h2>${(c.gallery??[]).map(group=>`<div><h3>${esc(group.name)}</h3>${group.photos.some(p=>p.temporary)?'<p>Foto berlabel contoh berasal dari AGRES.ID, bukan dokumentasi toko ini.</p>':''}<div class="gallery-strip">${group.photos.map(p=>`<figure><img src="${esc(p.src)}" alt="${esc(p.alt)}" width="640" height="440" loading="lazy" decoding="async">${p.temporary?'<figcaption>Foto contoh</figcaption>':''}</figure>`).join('')}</div></div>`).join('')}</section>
${quotes.length?`<section class="wrap section-pad"><h2>Cerita pelanggan</h2>${quotes.map(t=>`<figure><blockquote>${esc(t.quote)}</blockquote><figcaption>${esc(t.name)}</figcaption></figure>`).join('')}</section>`:''}
<section id="lokasi" class="location"><div class="wrap location-grid"><div>${weave}<h2>Lokasi kedua toko</h2>${clock}</div><div></div><article><h3>Mumtaz · Toko sarung</h3><address>${esc(c.address)}</address>${mapFrame(c.address,"Peta pencarian alamat toko sarung Mumtaz")}<div class="actions">${link(maps||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.address),maps?'Buka Google Maps':'Cari alamat di Google Maps','primary')}</div></article><article><h3>MIM Cell · Konter dan pengiriman</h3><p>Jam tangan, aksesori HP, pulsa, JNE dan J&amp;T.</p>${mapFrame(c.mimCoordinates,'Peta lokasi MIM Cell')}<div class="actions">${link(official(c.mimMapsUrl,'maps'),'Buka peta MIM Cell','primary')}${chat('arah','Tanya arah ke admin')}</div></article></div></section>
<section id="faq" class="wrap faq section-pad"><h2>Pertanyaan yang sering diajukan</h2>
${faq('Bagaimana cara mengecek stok?',active?`Pilih produk di bagian ${link('#produk','Produk & layanan')}, lalu ketuk tautan WhatsApp. Tambahkan model, motif, atau jumlah yang kamu cari sebelum mengirim pesan.`:`Ketersediaan model, motif, dan jumlah bisa ditanyakan langsung ${link('#lokasi','di toko')}.`)}
${faq('Berapa lama garansi jam tangan?',`Garansi jam tangan berlaku selama 1 tahun. Tanyakan ketentuan dan cara klaim ${active?'kepada admin':'di toko'} sebelum membeli.`)}
${faq('Bisa pesan sarung untuk seragam?','Bisa. Sarung tersedia untuk pembelian satuan, partai besar, dan kebutuhan seragam. Sampaikan jumlah dan motif yang kamu inginkan agar admin bisa mengeceknya.')}
${faq('Jam berapa toko buka?',`Jam operasional toko pukul ${hours}. Untuk kunjungan pada hari libur, konfirmasikan jadwal terlebih dahulu.`)}</section></main>
<footer><div class="wrap"><div><strong class="brand">${name}</strong><p>${town}</p></div><nav aria-label="Tautan tambahan">${link('#faq','Tanya jawab')}${link('#galeri','Galeri toko')}${link('#beranda','Kembali ke atas')}${chat('umum','Chat admin')}${link(/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(c.email||'')?'mailto:'+c.email:null,'Email toko')}${link(official(c.tiktokUrl,'tiktok'),'TikTok')}${link(official(c.instagramUrl,'instagram'),'Instagram')}${link(official(c.shopeeUrl,'shopee'),'Shopee')}</nav></div></footer></body></html>\n`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const local=p=>new URL(p,import.meta.url);
  const html=render(JSON.parse(await readFile(local('store.json'),'utf8')));
  await mkdir(local('dist/'),{recursive:true});
  await cp(local('public/'),local('dist/'),{recursive:true});
  await writeFile(local('dist/index.html'),html);
}
