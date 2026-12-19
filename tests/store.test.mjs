import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {render, chatUrl} from '../build.mjs';
const cfg=JSON.parse(readFileSync(new URL('../store.json',import.meta.url)));
const page=overrides=>render({...cfg,instagramUrl:null,shopeeUrl:null,tiktokUrl:null,...overrides});
test('preview offers a working product CTA instead of chat',()=>{
 for(const whatsapp of [null,'','6281234abc456','+628+999999999','081234567890','628000000000']){
  const html=page({whatsapp}); assert.doesNotMatch(html,/wa\.me|via WhatsApp|Chat admin/); assert.match(html,/href="#produk"[^>]*>Lihat produk &amp; layanan/);
 }
});

test('each chat link has the correct recipient and editable draft',()=>{
 const drafts={
  "umum": "Halo Admin Mumtaz Store, saya ingin cek stok produk. Bisa dibantu?",
  "jam": "Halo Admin Mumtaz Store, saya ingin cek stok jam tangan. Model apa saja yang tersedia dan bagaimana ketentuan garansi 1 tahunnya?",
  "sarung": "Halo Admin Mumtaz Store, saya ingin cek stok sarung. Boleh lihat pilihan motif untuk pembelian satuan atau partai besar?",
  "seragam": "Halo Admin Mumtaz Store, saya ingin pesan sarung untuk seragam. Motif apa saja yang tersedia dan berapa jumlah yang bisa dipesan untuk tiap motif?",
  "konter": "Halo Admin Mumtaz Store, saya ingin bertanya tentang layanan konter. Layanan apa saja yang tersedia?",
  "jne": "Halo Admin Mumtaz Store, saya ingin bertanya tentang layanan JNE. Layanan apa saja yang tersedia dan kapan saya bisa datang?",
  "arah": "Halo Admin Mumtaz Store, saya mau datang ke toko. Boleh minta patokan lokasi di Bajingjowo?"
};
 const expectations={'Chat admin':'umum','Tanya stok via WhatsApp':'umum','Tanya stok jam tangan':'jam','Tanya stok sarung':'sarung','Tanya sarung seragam':'seragam','Tanya layanan konter':'konter','Tanya layanan JNE':'jne','Tanya arah ke admin':'arah'};
 const links=[...page({whatsapp:'+62 (817) 462-9853'}).matchAll(/<a href="(https:\/\/wa\.me\/[^"<>]+)"[^>]*>([^<]*)<\/a>/g)];
 assert.equal(links.length,9); assert.deepEqual(new Set(links.map(m=>m[2])),new Set(Object.keys(expectations)));
 for(const [,href,label] of links){const u=new URL(href);assert.equal(u.pathname,'/628174629853');assert.equal(u.searchParams.get('text'),drafts[expectations[label]]);}
 assert.equal(chatUrl('08174629853','jne'),chatUrl('+628174629853','jne'));
 assert.equal(chatUrl('08174629853','constructor'),null);
});
test('Maps distinguishes an owner pin from an address search',()=>{
 const pin='https://maps.app.goo.gl/unit-test';assert.ok(page({mapsUrl:pin}).includes(`href="${pin}" class="primary">Buka Google Maps`));
 for(const mapsUrl of [null,'http://maps.app.goo.gl/test','https://maps.app.goo.gl.example.org/test','https://admin@maps.app.goo.gl/test'])assert.ok(page({mapsUrl}).includes('api=1&amp;query='+encodeURIComponent(cfg.address)+'" class="primary">Cari alamat di Google Maps'));
});
test('social channels appear independently and only with a destination',()=>{
 for(const [key,host,label] of [['instagramUrl','instagram.com','Instagram'],['shopeeUrl','shopee.co.id','Shopee']]){
  const html=page({[key]:`https://www.${host}/example-shop`});assert.ok(html.includes(`>${label}</a>`));assert.ok(!html.includes(`>${label==='Shopee'?'Instagram':'Shopee'}</a>`));
  for(const url of [`https://${host}/`,`https://${host}.example.org/x`,`http://${host}/x`])assert.ok(!page({[key]:url}).includes(`>${label}</a>`));
 }
});
test('actual photo, opening times and approved quotes follow configuration',()=>{
 const html=page({hero:{...cfg.hero,kind:'actual',src:'/images/actual.webp'},hours:{open:'08:15',close:'17:00'},testimonials:[{approved:false,quote:'PRIVATE',name:'A'},{approved:true,quote:'<hello>',name:'B'}]});
 assert.doesNotMatch(html,/Foto ilustrasi|store-portrait|PRIVATE/);assert.match(html,/actual-480.webp 480w/);assert.equal(html.split('08.15–17.00 WIB').length-1,3);assert.match(html,/&lt;hello&gt;/);assert.doesNotMatch(page({}),/Cerita pelanggan/);
});

