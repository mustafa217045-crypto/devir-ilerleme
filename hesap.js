// Devir / ilerleme hesap motoru. Tarayıcıda window.Hesap, node'da module.exports.
// Tüm katsayılar ampirik başlangıç değerleridir (bkz. ARASTIRMA_NOTLARI.md).
(function (root) {
'use strict';

// fr:[Vc, fz Ø10] freze | mt:[Vc, f/dev Ø10] matkap | tr:[Vc, f/dev] torna | kl: Vc (HSS-E kılavuz) | ry:[Vc, f/dev Ø10] rayba
const MALZ = [
  {id:'p1',ad:'P – Yapı / otomat çeliği (St37, Ç1020) <180 HB',iso:'P',kc1:1500,mc:.25,hb:150,fr:[240,.08],mt:[120,.25],tr:[280,.25],kl:25,ry:[60,.25]},
  {id:'p2',ad:'P – Islah / alaşımlı çelik (C45, 42CrMo4) ~250 HB',iso:'P',kc1:1700,mc:.25,hb:250,fr:[200,.07],mt:[100,.22],tr:[220,.25],kl:15,ry:[50,.22]},
  {id:'p3',ad:'P – Kalıp / takım çeliği (1.2738, 1.2312) ~30 HRC',iso:'P',kc1:2000,mc:.25,hb:286,fr:[160,.06],mt:[80,.18],tr:[180,.2],kl:10,ry:[40,.2]},
  {id:'m1',ad:'M – Östenitik paslanmaz (304, 316L)',iso:'M',kc1:2100,mc:.21,hb:180,fr:[120,.05],mt:[60,.15],tr:[180,.2],kl:8,ry:[30,.15]},
  {id:'m2',ad:'M – Dupleks / martenzitik paslanmaz (2205, 420)',iso:'M',kc1:2400,mc:.21,hb:260,fr:[90,.045],mt:[45,.12],tr:[130,.18],kl:6,ry:[25,.12]},
  {id:'k1',ad:'K – Gri dökme demir (GG25 / GJL-250)',iso:'K',kc1:1100,mc:.25,hb:200,fr:[200,.09],mt:[110,.28],tr:[250,.3],kl:20,ry:[60,.3]},
  {id:'k2',ad:'K – Sfero döküm (GGG50 / GJS-500)',iso:'K',kc1:1500,mc:.25,hb:220,fr:[160,.08],mt:[90,.25],tr:[200,.25],kl:15,ry:[50,.25]},
  {id:'n1',ad:'N – Alüminyum (6061, 7075, 5083)',iso:'N',kc1:700,mc:.25,hb:90,fr:[600,.1],mt:[200,.3],tr:[800,.3],kl:40,ry:[120,.3]},
  {id:'n2',ad:'N – Bakır / pirinç / bronz',iso:'N',kc1:800,mc:.25,hb:100,fr:[300,.08],mt:[150,.25],tr:[350,.25],kl:30,ry:[80,.25]},
  {id:'s1',ad:'S – Titanyum (Ti6Al4V)',iso:'S',kc1:1700,mc:.23,hb:330,fr:[60,.05],mt:[40,.12],tr:[70,.15],kl:6,ry:[15,.12]},
  {id:'s2',ad:'S – Nikel süper alaşım (Inconel 718)',iso:'S',kc1:2900,mc:.25,hb:350,fr:[35,.04],mt:[20,.08],tr:[45,.12],kl:3,ry:[8,.08]},
  {id:'h1',ad:'H – Sertleştirilmiş çelik 45–55 HRC',iso:'H',kc1:3200,mc:.25,hb:481,fr:[100,.05],mt:[40,.1],tr:[120,.1],kl:4,ry:[15,.1]},
  {id:'h2',ad:'H – Sertleştirilmiş çelik 55–65 HRC',iso:'H',kc1:3900,mc:.25,hb:640,fr:[60,.035],mt:[25,.07],tr:[100,.08],kl:2,ry:[10,.07]},
];

// vc/f: karbür kaplamalıya göre; kl: HSS-E kılavuza göre; E: N/mm²
const TM = {
  kk:  {ad:'Karbür, kaplamalı',vc:1,f:1,kl:2,E:600000},
  ku:  {ad:'Karbür, kaplamasız',vc:.75,f:1,kl:1.8,E:600000},
  hsse:{ad:'HSS-E / HSS-Co',vc:.28,f:.85,kl:1,E:220000},
  hss: {ad:'HSS',vc:.22,f:.8,kl:.75,E:210000},
  ser: {ad:'Sermet (torna)',vc:1.15,f:.8,kl:1,E:450000},
  cbn: {ad:'CBN (sert çelik / döküm)',vc:1.8,f:.8,kl:1,E:600000},
  pcd: {ad:'PCD elmas (alüminyum)',vc:2.5,f:1,kl:1,E:600000},
};

// k: sehim (esneklik) çarpanı, tir: tipik salgı µm
// T: salgıdan dolayı takım ömrü çarpanı (yalnız süre/maliyete girer). shortcut: tahmini, kendi ömür kayıtlarınla düzelt
const TUT = {
  weldon:{ad:'Weldon (yan vidalı)',vc:.9,f:.9,tir:12,k:1.15,T:0.6},
  er:    {ad:'ER pens (standart)',vc:.95,f:.9,tir:15,k:1.2,T:0.75},
  erh:   {ad:'ER pens (hassas / UP)',vc:1,f:.97,tir:5,k:1.15,T:0.9},
  hid:   {ad:'Hidrolik',vc:1,f:1,tir:3,k:1.1,T:1},
  shr:   {ad:'Shrink-fit (sıcak geçme)',vc:1,f:1.05,tir:3,k:1,T:1},
  pwr:   {ad:'Freze bağlama (power chuck)',vc:1,f:1.05,tir:5,k:1.05,T:0.95},
  ayn:   {ad:'Matkap aynası (anahtarsız)',vc:.85,f:.8,tir:40,k:1.4,T:0.5},
};
const KON = {
  bt30: {ad:'BT30 / SK30',vc:1,f:.85,k:1.3},
  bt40: {ad:'BT40 / SK40 / CAT40',vc:1,f:1,k:1},
  bt40p:{ad:'BT40 çift temas (BIG-PLUS) / HSK-A63',vc:1,f:1.05,k:.85},
  bt50: {ad:'BT50 / HSK-A100',vc:1,f:1.1,k:.7},
  torna:{ad:'Torna tareti (VDI / BMT)',vc:1,f:1,k:1},
};
const DURUM = {
  yeni:{ad:'Yeni / çok iyi',vc:1,f:1,k:1,T:1},
  iyi: {ad:'İyi, bakımlı',vc:1,f:.95,k:1.1,T:1},
  orta:{ad:'Orta (biraz boşluk var)',vc:.95,f:.85,k:1.25,T:.85},
  eski:{ad:'Eski / yıpranmış',vc:.85,f:.7,k:1.5,T:.7}, // T: iş mili salgısının ömre etkisi (Askerden vd. 2024: bakım sonrası ömür +%40)
};
const BAG = {
  rijit: {ad:'Rijit (sağlam mengene / fikstür)',vc:1,f:1},
  normal:{ad:'Normal',vc:1,f:.9},
  zayif: {ad:'Zayıf (ince cidar, uzun parça, az temas)',vc:.9,f:.7},
};
const SOG = {
  emul:{ad:'Emülsiyon (dıştan)',vc:1,f:1},
  ic:  {ad:'İçten soğutma (spindle içi)',vc:1.1,f:1.05},
  mql: {ad:'MQL (yağ buharı)',vc:.95,f:1}, // H13 deneyi: MQL ömrü emülsiyonun ~%83'ü
  hava:{ad:'Hava üfleme',vc:.95,f:1},
  kuru:{ad:'Kuru',vc:.85,f:1},
};
// Taylor n≈0.25: ömür yarıya → Vc ×1.19, iki katına → ×0.84
const OMUR = {
  verim: {ad:'Verim öncelikli (ömür ~½)',vc:1.15,f:1},
  normal:{ad:'Normal (katalog ömrü)',vc:1,f:1},
  uzun:  {ad:'Uzun ömür (ömür ~2×)',vc:.85,f:1},
};
const TDUR = {
  yeni:{ad:'Yeni',vc:1,f:1,T:1}, // T: ömür çarpanı (süre/maliyet)
  bilk:{ad:'Bilenmiş, yeniden kaplanmış',vc:.95,f:.95,T:.85},
  bilu:{ad:'Bilenmiş, kaplamasız kalmış',vc:.75,f:.9,T:.6},
  asin:{ad:'Aşınmış (bileme zamanı gelmiş)',vc:.8,f:.85,T:.3},
};
const UC = { duz:{ad:'Düz (köşesi keskin)'}, rad:{ad:'Köşe radyüslü'}, kure:{ad:'Küresel (ball)'} };
// takma uçlu freze giriş açıları (κr). yuv: yuvarlak uç, iC çaplı radyüslü takım gibi hesaplanır
const KTIP = { '90':{ad:'90° köşe / omuz frezesi'}, '75':{ad:'75°'}, '45':{ad:'45° alın frezesi'}, '15':{ad:'10–15° yüksek ilerleme'}, yuv:{ad:'Yuvarlak uç (iC)'} };
const OMUR_DK = {freze:30, matkap:30, torna:15, tarama:15, kilavuz:60, rayba:60}; // katalog ömür varsayımı
const BAR = { celik:{ad:'Çelik bar',lim:4,E:210000}, karbur:{ad:'Karbür bar',lim:6,E:600000}, sonum:{ad:'Titreşim sönümlü bar',lim:10,E:210000} };
const KL_ADIM = {3:.5,4:.7,5:.8,6:1,8:1.25,10:1.5,12:1.75,14:2,16:2,18:2.5,20:2.5,22:2.5,24:3,27:3,30:3.5};
const HRC_HB = [[20,226],[25,253],[30,286],[35,327],[40,371],[45,421],[50,481],[55,560],[60,640],[65,720]];
const ETA = 0.85; // tezgah aktarım verimi

// Tezgah gücü: "devir:kW" eğrisi verilmişse ara değer; ilk noktanın altında sabit tork. Her durumda tork sınırı.
function mevcutGuc(mak, n) {
  const pts = String(mak.egri || '').split(/[,;\s]+/).map(s => s.split(':').map(Number))
    .filter(p => p.length === 2 && p[0] > 0 && p[1] > 0).sort((a, b) => a[0] - b[0]);
  let p = mak.kw;
  if (pts.length) {
    const son = pts[pts.length - 1];
    if (n <= pts[0][0]) p = pts[0][1] * n / pts[0][0];
    else if (n >= son[0]) p = son[1];
    else { const i = pts.findIndex(q => q[0] >= n), [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; p = y0 + (n - x0) * (y1 - y0) / (x1 - x0); }
  }
  return Math.min(p, mak.nm * n / 9549);
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function hrc2hb(h) {
  const t = HRC_HB;
  let i = t.findIndex(r => r[0] >= h); if (i <= 0) i = 1; if (i === -1) i = t.length - 1;
  const [x0, y0] = t[i - 1], [x1, y1] = t[i];
  return y0 + (h - x0) * (y1 - y0) / (x1 - x0);
}
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;

function hesapla(g) {
  const op = g.islem;
  const m = MALZ.find(x => x.id === g.malz) || MALZ[1];
  const tm = TM[g.tm] || TM.kk;
  const F = [], U = [];
  const fak = (ad, vc, f, not) => F.push({ad, vc, f, not: not || ''});
  const uyar = (s, sev) => U.push({s, sev: sev || 'uyari'});
  const D = num(g.D) || 10;
  const takma = g.govde === 'takma' && (op === 'freze' || op === 'matkap');
  const kTip = takma && op === 'freze' ? (KTIP[g.kTip] ? g.kTip : '90') : null;
  if (kTip) g = {...g, ucTip: kTip === 'yuv' ? 'rad' : 'duz', R: kTip === 'yuv' ? (num(g.iC) || 10) / 2 : 0};
  const mak = g.makine || {kw: 11, nm: 70, nmax: 10000};
  const donen = op === 'freze' || op === 'matkap' || op === 'rayba' || op === 'kilavuz' || (op === 'tarama' && g.tezgahTip !== 'torna');

  // 1) Temel değer
  let vcB, fB, fAd;
  const vcKat = num(g.vcKat), fKat = num(g.fKat);
  if (op === 'freze') { vcB = m.fr[0]; fB = m.fr[1] * Math.pow(D / 10, .75); fAd = 'fz'; }
  else if (op === 'matkap') { vcB = m.mt[0]; fB = m.mt[1] * Math.pow(D / 10, .8); fAd = 'f'; }
  else if (op === 'torna') { vcB = m.tr[0]; fB = m.tr[1]; fAd = 'f'; }
  else if (op === 'tarama') { vcB = m.tr[0] * .9; fB = m.tr[1] * .6; fAd = 'f'; }
  else if (op === 'rayba') { vcB = m.ry[0]; fB = m.ry[1] * Math.pow(D / 10, .6); fAd = 'f'; }
  else { vcB = m.kl; fB = num(g.P) || KL_ADIM[Math.round(D)] || D * .15; fAd = 'P'; }
  // takma uç: talaş kalınlığı uç geometrisine bağlı, çapla büyümez. shortcut: P çeliğinde Sandvik/ISCAR orta geometri (hex ≈ .14, U-matkap Vc ~200 f ~.1) oranları; malzeme başına katalogla doğrulanmadı
  if (takma && op === 'freze') fB = m.fr[1] * 2;
  if (takma && op === 'matkap') { vcB = m.mt[0] * 1.8; fB = m.mt[1] * .4; }
  if (takma) fak('Takma uçlu gövde', 1, 1, op === 'freze' ? `Uç başına talaş ${fB.toFixed(3)} (çaptan bağımsız)` : 'U-matkap: yüksek Vc, düşük f');

  let vc = vcB, f = fB;
  if (vcKat) { vc = vcKat; fak('Katalog Vc (elle)', 1, 1, `Vc ${vcKat} m/dk tablo yerine`); }
  else fak('Malzeme tablosu', 1, 1, `${m.ad.split('(')[0].trim()}: Vc ${vcB.toFixed(0)}`);
  if (fKat && op !== 'kilavuz') { f = fKat; fak(`Katalog ${fAd} (elle)`, 1, 1, `${fAd} ${fKat} tablo yerine`); }

  // 2) Takım malzemesi (katalog Vc girildiyse zaten o takıma ait)
  if (!vcKat) {
    let k = op === 'kilavuz' ? tm.kl : tm.vc;
    if (g.tm === 'ku' && m.iso === 'N') k = 1;
    fak('Takım malzemesi', k, op === 'kilavuz' ? 1 : tm.f, tm.ad);
    if ((g.tm === 'ser' || g.tm === 'cbn' || g.tm === 'pcd') && op !== 'torna' && op !== 'tarama') uyar(`${tm.ad} genelde torna/tarama uçlarında kullanılır.`);
    if (g.tm === 'cbn' && !['H', 'K'].includes(m.iso)) uyar('CBN yumuşak çelik/paslanmaz/alüminyumda uygun değil.', 'tehlike');
    if (g.tm === 'pcd' && m.iso !== 'N') uyar('PCD demir esaslı malzemede kullanılmaz (karbon difüzyonu).', 'tehlike');
  }
  // 2b) Takımın durumu (bileme / aşınma). Bilenmiş takımın gerçek çapı D'ye girilmeli.
  if (g.takimDurum && g.takimDurum !== 'yeni') {
    const t = TDUR[g.takimDurum];
    let v = t.vc;
    if (g.takimDurum === 'bilu') v = g.tm === 'kk' ? (m.iso === 'N' ? 1 : .75) : .95; // kaplama gitti → kaplamasız karbür gibi
    fak('Takım durumu', v, t.f, t.ad);
    if (g.takimDurum === 'asin') uyar('Aşınmış takım: kesme kuvveti ve ısı artar; bileme/değişim zamanı.', 'bilgi');
  }

  // 3) Sertlik
  const sert = num(g.sertlik);
  if (sert && !vcKat) {
    const hb = g.sertBirim === 'HB' ? sert : hrc2hb(sert);
    const r = m.hb / hb;
    fak('Sertlik', clamp(Math.pow(r, 1.25), .3, 1.25), clamp(Math.pow(r, .5), .5, 1.15), `${Math.round(hb)} HB (tablo ${m.hb} HB)`);
  }

  // 4) Koşullar
  if (donen && op !== 'kilavuz') {
    const t = TUT[g.tut] || TUT.er; fak('Takım tutucu', t.vc, t.f, `${t.ad}, tipik salgı ${t.tir} µm`);
  }
  const kon = KON[g.konik] || KON.bt40;
  if (op !== 'torna' && !(op === 'tarama' && g.tezgahTip === 'torna')) fak('İş mili koniği', kon.vc, kon.f, kon.ad);
  const dur = DURUM[g.durum] || DURUM.iyi; fak('Tezgah durumu', dur.vc, dur.f, dur.ad);
  const bag = BAG[g.baglama] || BAG.normal; fak('Parça bağlama', bag.vc, bag.f, bag.ad);
  let sog = SOG[g.sogutma] || SOG.emul, sogVc = sog.vc;
  if (g.sogutma === 'kuru' && (m.iso === 'K' || m.iso === 'H')) sogVc = 1;
  if (g.sogutma === 'kuru' && m.iso === 'N') sogVc = .8;
  fak('Soğutma', sogVc, sog.f, sog.ad + (sogVc === 1 && g.sogutma === 'kuru' ? ' (bu malzemede normal)' : ''));
  if ((g.sogutma === 'kuru' || g.sogutma === 'hava') && (m.iso === 'M' || m.iso === 'S')) uyar('Paslanmaz / süper alaşımda soğutmasız kesme takım ömrünü ciddi düşürür.');
  if (g.sogutma === 'emul' && m.iso === 'H' && op === 'freze') uyar('Sert çelik frezede emülsiyon termal şok yapabilir; hava/kuru tercih edilir.', 'bilgi');
  const om = OMUR[g.omur] || OMUR.normal; fak('Takım ömrü hedefi', om.vc, om.f, om.ad);

  // 5) İşleme özel
  const L = num(g.L);
  let ae = num(g.ae), ap = num(g.ap), z = Math.max(1, Math.round(num(g.z) || (op === 'matkap' ? 2 : 4)));
  let hexOran = 1, ldStep = null, Dn = D, sk = 1, tarak = null, rE = 1, aeTarak = null, Ruc = 0;
  if (op === 'freze') {
    ae = ae == null ? D * .5 : Math.min(ae, D); ap = ap == null ? D : ap;
    // radyüslü / küresel uçta sığ pasoda etkin çap küçülür, talaş incelir (eksenel talaş inceltme)
    const R = Ruc = g.ucTip === 'kure' ? D / 2 : g.ucTip === 'rad' ? clamp(num(g.R) || 0, 0, D / 2) : 0;
    const egim = g.ucTip === 'kure' ? clamp(num(g.egim) || 0, 0, 89) * Math.PI / 180 : 0;
    // eğik küresel uç (ilerleme yönünde): kesen en dış nokta açısı = acos((R−ap)/R) + eğim (Sandvik Deff formülü)
    if (egim > 0) { sk = Math.sin(Math.min(Math.acos(clamp((R - ap) / R, -1, 1)) + egim, Math.PI / 2)); Dn = D * sk; }
    else if (R > 0 && ap < R) { sk = Math.sqrt(1 - Math.pow((R - ap) / R, 2)); Dn = D - 2 * R + 2 * R * sk; }
    if (kTip && kTip !== 'yuv') sk = Math.sin(+kTip * Math.PI / 180); // giriş açısı talaşı inceltir: hex = fz·sin κr
    rE = Math.min(ae / Dn, 1); // radyal kavrama etkin çapa göre
    const r = rE, ld = (L || 3 * D) / D;
    // sarkma kademesi (tırlama eğilimi). Değişken helis etkiyi azaltır.
    const kad = [[3, 1, 1], [4, .9, .9], [5, .8, .8], [6, .7, .7], [8, .6, .6], [99, .5, .5]].find(x => ld <= x[0]);
    let sv = kad[1], sf = kad[2];
    if (g.helis) { sv = 1 - (1 - sv) * .6; sf = 1 - (1 - sf) * .6; }
    ldStep = ld;
    fak('Takım sarkması L/D', sv, sf, `L/D = ${ld.toFixed(1)}${g.helis ? ' (değişken helis ile yumuşatıldı)' : ''}`);
    if (ld > 6) uyar(`Sarkma ${ld.toFixed(1)}×D: boyunlu/konik takım veya daha kısa bağlama düşünün.`);
    else if (ld > 4) uyar(`Sarkma ${ld.toFixed(1)}×D (önerilen ≤4×D): bu boyda kesme hızı aşınmayı belirgin artırır, Vc'yi yükseltmeyin.`, 'bilgi');
    // kavrama: düşük ae'de temas süresi kısa → Vc artabilir
    // düşük kavramada temas süresi kısa → Vc artar. Dupleks paslanmaz trokoidal deneyi aynı ömürde 2× Vc; burada ölçülü tutuldu
    const vR = r <= .05 ? 1.5 : r <= .1 ? 1.35 : r <= .25 ? 1.15 : r <= .5 ? 1 : r < 1 ? .92 : .85;
    // talaş inceltme: ae < D/2 ise hex < fz
    if (r < .5) hexOran = 2 * Math.sqrt(r - r * r);
    const ti = clamp(1 / hexOran, 1, 5);
    // iki inceltme üst üste: toplam telafi ×3 ile sınırlı. shortcut: muhafazakâr tavan; deneyle (geri bildirim) açılabilir
    const ek = sk < 1 ? clamp(1 / sk, 1, Math.max(1, (g.ucTip === 'kure' ? 2 : kTip ? Math.max(3, 1.2 / sk) : 3) / ti)) : 1;
    hexOran *= sk;
    fak('Radyal kavrama ae/D', vR, r >= 1 ? .9 : ti, r >= 1 ? 'Tam kanal' : r < .5 ? `%${(r * 100).toFixed(0)} — talaş inceltme ×${ti.toFixed(2)}` : `%${(r * 100).toFixed(0)}`);
    if (r > .4 && r < .6 && ld > 4) uyar('%50 kavrama uzun takımda tırlamaya en açık bölgedir; %10–25 kavramaya geçin.', 'bilgi');
    const apd = ap / D, hem = r <= .15;
    const apF = hem ? 1 : apd <= 1 ? 1 : apd <= 1.5 ? .95 : apd <= 2 ? .9 : .8;
    fak('Eksenel derinlik ap/D', 1, apF, `ap = ${apd.toFixed(2)}×D${hem ? ' (HEM/trokoidal, düşük ae)' : ''}`);
    if (r >= 1 && apd > 1) uyar('Tam kanal açarken ap 1×D\'yi geçmemeli; talaş tahliyesi sorun olur.');
    if (sk < 1 && kTip && kTip !== 'yuv') fak('Giriş açısı κr', 1, ek, `${kTip}° — talaş inceltme ×${ek.toFixed(2)}`);
    else if (sk < 1) fak('Uç geometrisi (sığ paso)', 1, ek, `Etkin çap Ø${Dn.toFixed(2)} — devir buna göre, eksenel talaş inceltme ×${ek.toFixed(2)}`);
    if (g.ucTip === 'kure' && ae < D) tarak = R - Math.sqrt(R * R - ae * ae / 4);
    const th = num(g.tarakHedef);
    if (g.ucTip === 'kure' && th > 0) { const h = Math.min(th / 1000, R); aeTarak = 2 * Math.sqrt(2 * R * h - h * h);
      if (ae > aeTarak * 1.001) uyar(`${th} µm tarak için adım (ae) en fazla ${aeTarak.toFixed(2)} mm olmalı; şu an ${ae} mm.`); }
    if (g.ucTip === 'kure' && ap < .05 * D && egim < 5 * Math.PI / 180) uyar('Küresel uçta çok sığ pasoda merkez (sıfır hız) keser; mümkünse takımı/parçayı 10–15° eğin.', 'bilgi');
  } else if (op === 'matkap' || op === 'kilavuz') {
    const dr = (num(g.derinlik) || 3 * D) / D;
    if (op === 'matkap') {
      const k = [[3, 1], [5, .95], [8, .85], [12, .75], [99, .65]].find(x => dr <= x[0])[1];
      fak('Delik derinliği', k, k, `${dr.toFixed(1)}×D`);
      if (dr > 3 && g.sogutma !== 'ic' && g.tm !== 'hss' && g.tm !== 'hsse') { fak('İçten soğutmasız derin delik', 1, .85, 'Gagalama (G83) gerekir'); uyar('3×D üzeri karbür matkapta içten soğutma yoksa gagalama yapın.'); }
      if (g.tut === 'ayn' && (g.tm === 'kk' || g.tm === 'ku')) uyar('Karbür matkap anahtarsız aynada salgı nedeniyle kırılabilir; hidrolik/shrink/ER hassas kullanın.', 'tehlike');
    } else {
      const k = dr <= 2 ? 1 : dr <= 3 ? .85 : .7;
      fak('Diş derinliği', k, 1, `${dr.toFixed(1)}×D`);
      if (g.klTip === 'form') fak('Ovalama kılavuz', 1.3, 1, 'Talaşsız, daha yüksek tork');
    }
  } else if (op === 'tarama') {
    const bd = num(g.barD) || D * .7, bl = num(g.barL) || bd * 3, bar = BAR[g.barM] || BAR.celik;
    const q = (bl / bd) / bar.lim;
    const k = q <= .5 ? [1, 1] : q <= .75 ? [.9, .85] : q <= 1 ? [.8, .7] : [.6, .5];
    fak('Bar sarkması', k[0], k[1], `${(bl / bd).toFixed(1)}×d, ${bar.ad} sınırı ${bar.lim}×d`);
    if (q > 1) uyar(`${bar.ad} için sarkma sınırı aşıldı (${(bl / bd).toFixed(1)}×d > ${bar.lim}×d). Tırlama kaçınılmaz; daha kalın/karbür/sönümlü bar.`, 'tehlike');
    if (bd > D * .85) uyar('Bar çapı delik çapına çok yakın; talaş tahliyesi ve çarpma riski.');
  }

  // 5b) Atölye tecrübesi: kullanıcının geri bildirimiyle öğrenilen çarpanlar
  const og = g.ogren;
  if (og && og.adet) fak('Atölye tecrübesi', og.vc, og.f, `${og.adet} geri bildirimden öğrenildi`);

  // 6) Katsayıları uygula
  const pv = F.reduce((a, x) => a * x.vc, 1), pf = F.reduce((a, x) => a * x.f, 1);
  vc *= pv; if (op !== 'kilavuz') f *= pf;
  vc = Math.max(vc, vcB * .15);

  // 7) Devir
  let n = Math.round(vc * 1000 / (Math.PI * Dn)); // tam sayı: kılavuzda F = S·P birebir tutmalı
  const sinir = [], engel = [], Z = g.zorla;
  const vcOner = vc, fOner = f; // sınırlardan önceki öneri (ters hesap karşılaştırması için)
  if (Z) {
    n = Math.round(Z.n); vc = n * Math.PI * Dn / 1000;
    if (op !== 'kilavuz' && Z.vf) f = op === 'freze' ? Z.vf / (z * n) : Z.vf / n;
    if (n > mak.nmax) engel.push({tip: 'devir', s: `Tezgah en fazla ${mak.nmax} devir; hedef ${n} devir. Daha yüksek devirli tezgah veya devir artırıcı (speeder) gerekir.`});
    if (vc > vcOner * 1.05) engel.push({tip: 'vc', s: `Kesme hızı ${vc.toFixed(0)} m/dk, bu şartlarda önerilen ${vcOner.toFixed(0)} m/dk (+%${((vc / vcOner - 1) * 100).toFixed(0)}). Takım ömrü kısalır.`});
    if (op !== 'kilavuz' && f > fOner * 1.1) engel.push({tip: 'f', s: `${fAd} ${f.toFixed(3)}, bu şartlarda önerilen ${fOner.toFixed(3)} (+%${((f / fOner - 1) * 100).toFixed(0)}). Ağız kırılma / talaş sıkışma riski.`});
  } else if (n > mak.nmax) { n = mak.nmax; vc = n * Math.PI * Dn / 1000; sinir.push(`Devir tezgah sınırına (${mak.nmax}) indirildi, Vc ${vc.toFixed(0)} m/dk oldu.`); }

  // 8) Kuvvet / güç / tork, sınırla
  const kr = (num(g.kr) || (op === 'matkap' ? 70 : 90)) * Math.PI / 180;
  const fizik = ff => {
    let hm, kc, pc, vf, mrr, fc;
    if (op === 'freze') {
      const r = rE, phi = Math.acos(1 - 2 * r);
      hm = ff * 2 * r / phi * sk; kc = m.kc1 * Math.pow(hm, -m.mc);
      vf = ff * z * n; pc = ap * ae * vf * kc / 60e6; mrr = ap * ae * vf / 1000;
    } else if (op === 'matkap') {
      hm = ff / 2 * Math.sin(kr); kc = m.kc1 * Math.pow(hm, -m.mc);
      vf = ff * n; pc = ff * vc * D * kc / 240000; mrr = Math.PI * D * D / 4 * vf / 1000;
    } else if (op === 'torna' || op === 'tarama') {
      hm = ff * Math.sin(kr); kc = m.kc1 * Math.pow(hm, -m.mc);
      const a = ap == null ? (op === 'torna' ? 2 : .3) : ap;
      vf = ff * n; pc = vc * a * ff * kc / 60000; mrr = vc * a * ff;
    } else if (op === 'rayba') {
      const a = (num(g.pay) || .2) / 2;
      hm = ff / z * Math.sin(kr); kc = m.kc1 * Math.pow(Math.max(hm, .005), -m.mc);
      vf = ff * n; pc = vc * a * ff * kc / 60000; mrr = vc * a * ff;
    } else { // kılavuz: M ≈ P²·D·kc/8000, körelme payı ×1.5
      kc = m.kc1 * Math.pow(ff / 2, -m.mc);
      const M = ff * ff * D * kc / 8000 * 1.5 * (g.klTip === 'form' ? 1.5 : 1);
      vf = ff * n; pc = M * n / 9549; mrr = 0; hm = ff / 2;
    }
    fc = pc * 60000 / vc; // teğetsel kuvvet N
    return {hm, kc, pc, vf, mrr, fc, mc: pc * 9549 / n};
  };
  let fiz = fizik(f);
  const pav = mevcutGuc(mak, n);
  const pIst = fiz.pc / ETA;
  if (Z && pIst > pav) engel.push({tip: 'guc', s: `Güç yetmiyor: gerekli ${pIst.toFixed(1)} kW, bu devirde tezgahta ${pav.toFixed(1)} kW var${pav < mak.kw - .05 ? ' (düşük devirde tork sınırı)' : ''}. Daha güçlü tezgah veya ap/ae azaltma gerekir.`});
  else if (pIst > pav && op !== 'kilavuz') {
    const s = Math.pow(pav / pIst, 1 / (1 - m.mc));
    f *= s; fiz = fizik(f);
    sinir.push(`Güç/tork yetmiyor: ${fAd} %${((1 - s) * 100).toFixed(0)} düşürüldü (gerekli ${pIst.toFixed(1)} kW, bu devirde mevcut ${pav.toFixed(1)} kW).`);
    if (s < .6) uyar('İlerleme çok düştü; bunun yerine ap / ae (paso) azaltın, verim daha iyi olur.');
  }
  if (op === 'kilavuz' && fiz.mc > mak.nm * .8) uyar(`Kılavuz torku (${fiz.mc.toFixed(1)} Nm) tezgah torkuna yakın/üstünde.`, 'tehlike');

  // 9) Sehim (freze: takım, tarama: bar)
  // Finiş: ölçü için sehim sınırı. Kaba: kırılma için eğilme gerilmesi sınırı (≈ eğilme dayanımı / 3).
  let delta = null, dlim = null, sigma = null, slim = null;
  const finis = g.tip === 'finis';
  // Frezede tepe bileşke kuvvet: dişler ve helis dilimleri dönüş boyunca vektörel toplanır (Kienzle, Fr = 0.35·Ft).
  // Aynı anda kesen dişlerin kuvvetleri farklı yönde olduğundan skaler toplamdan küçüktür.
  const freKuvvet = fz => {
    const Kr = .35, tb = Math.tan((g.helis ? 40 : 30) * Math.PI / 180), N = 12, dz = ap / N, iki = 2 * Math.PI;
    const st = Math.PI - Math.acos(1 - 2 * rE); // aşağı frezeleme: diş st..π arasında keser
    let Fmax = 0;
    for (let th = 0; th < iki; th += Math.PI / 90) {
      let Fx = 0, Fy = 0;
      for (let j = 0; j < z; j++) for (let s = 0; s < N; s++) {
        const y = (s + .5) * dz, u = Ruc > 0 && y < Ruc ? Math.sqrt(1 - Math.pow((Ruc - y) / Ruc, 2)) : kTip ? sk : 1; // dilimin yerel sin(κ)
        const rl = D / 2 - Ruc + Ruc * u;
        const phi = (((th + j * iki / z - y * tb / Math.max(rl, .05 * D)) % iki) + iki) % iki;
        if (phi < st || phi > Math.PI) continue;
        const h = fz * Math.sin(phi) * u; if (h <= 1e-6) continue;
        const Ft = m.kc1 * Math.pow(h, 1 - m.mc) * dz, Fr = Kr * Ft;
        Fx += -Ft * Math.cos(phi) - Fr * Math.sin(phi); Fy += Ft * Math.sin(phi) - Fr * Math.cos(phi);
      }
      Fmax = Math.max(Fmax, Math.hypot(Fx, Fy));
    }
    return Fmax;
  };
  const sehim = fiz0 => {
    let Fp, Lr, a, d, E, k;
    if (op === 'freze') {
      Lr = L || 3 * D; Fp = freKuvvet(f);
      a = Math.max(Lr - ap / 2, Lr / 2); // kuvvet paso ortasına etki eder
      d = (takma ? .75 : .8) * D; E = takma ? 210000 : tm.E; k = (TUT[g.tut] || TUT.er).k * kon.k * dur.k; // kanal açılmış çekirdek ≈ 0.8D
    } else if (op === 'tarama') {
      d = num(g.barD) || D * .7; Lr = num(g.barL) || d * 3; a = Lr; const bar = BAR[g.barM] || BAR.celik;
      Fp = fiz0.fc * 1.1; E = bar.E; k = dur.k;
    } else return null;
    const I = Math.PI * Math.pow(d, 4) / 64;
    // uçtaki sehim, kuvvet uçtan (Lr - a) içeride: δ = F·a²·(3L − a) / (6EI)
    return {d: Fp * a * a * (3 * Lr - a) / (6 * E * I) * k, s: Fp * a * (d / 2) / I, F: Fp};
  };
  let sh = sehim(fiz);
  if (sh) {
    dlim = finis ? Math.min(.01, .005 * D) : null;
    slim = !takma && tm.E >= 450000 ? 1200 : 700; // karbür eğilme dayanımı ~3500–4000 MPa ÷ ~3; Gühring 42CrMo4 kanal verisi (fz .069) ≈ 1150 MPa ile doğrulandı
    const oran = Math.max(finis ? sh.d / dlim : 0, sh.s / slim);
    if (Z && oran > 1.01) {
      const Lr = op === 'freze' ? (L || 3 * D) : (num(g.barL) || (num(g.barD) || D * .7) * 3);
      if (sh.s > slim) {
        const kat = slim / sh.s; // gerilme kuvvet koluyla doğrusal
        const Lmax = op === 'freze' ? (Lr - ap / 2) * kat + ap / 2 : Lr * kat;
        engel.push({tip: 'kirilma', s: `Kırılma riski: eğilme gerilmesi ${sh.s.toFixed(0)} MPa (sınır ${slim}). Sarkma en fazla ~${Math.max(Lmax, 0).toFixed(0)} mm olmalı${op === 'freze' ? ` veya ap ~${(ap * kat).toFixed(1)} mm'ye inmeli` : ''}.`});
      }
      if (finis && sh.d > dlim) engel.push({tip: 'sehim', s: `Sehim ${(sh.d * 1000).toFixed(0)} µm, finiş sınırı ${(dlim * 1000).toFixed(0)} µm. Sarkma ~${(Lr * Math.cbrt(dlim / sh.d)).toFixed(0)} mm'ye inmeli.`});
    } else if (oran > 1.01) { // %1'in altındaki aşım ölçülemez, mesaj kirliliği yapmasın
      const s = Math.max(Math.pow(1 / oran, 1 / (1 - m.mc)), .4);
      f *= s; fiz = fizik(f); sh = sehim(fiz);
      if (s === .4) uyar(finis ? `Bu sarkma ve pasoda ${(dlim * 1000).toFixed(0)} µm finiş hassasiyeti ilerleme kısarak sağlanamaz (sehim ${(sh.d * 1000).toFixed(0)} µm). ap/ae'yi azaltın veya sarkmayı kısaltın.`
        : 'Takım kırılma sınırında: ilerleme daha fazla kısılmadı, sarkmayı kısaltın veya ap/ae düşürün.', 'tehlike');
      sinir.push(finis ? `Finiş sehim sınırı (${(dlim * 1000).toFixed(0)} µm) için ${fAd} %${((1 - s) * 100).toFixed(0)} düşürüldü.`
                       : `Kırılma riski (eğilme gerilmesi > ${slim} MPa): ${fAd} %${((1 - s) * 100).toFixed(0)} düşürüldü.`);
      if (s < .5) uyar('Takım çok zorlanıyor: sarkmayı kısaltın veya ap düşürün; sadece ilerleme düşürmek sürtünme (rubbing) yapar.', 'tehlike');
    }
    delta = sh.d; sigma = sh.s;
    if (!finis && delta > .01 * D) uyar(`Sehim ${(delta * 1000).toFixed(0)} µm: kaba için kabul edilebilir ama finiş payını en az bu kadar bırakın.`, 'bilgi');
  }

  // 10) Salgı ve min talaş kontrolü
  if (donen && (op === 'freze' || op === 'rayba') && z > 1) {
    const t = TUT[g.tut] || TUT.er, hex = f * hexOran, tir = t.tir / 1000;
    if (tir > .2 * hex) uyar(`Salgı (~${t.tir} µm) diş talaşına (${(hex * 1000).toFixed(0)} µm) göre büyük: en yüklü diş %${(tir / hex * 100).toFixed(0)} fazla yük alır.`);
  }
  if (op === 'freze' && f * hexOran < .01 && (m.iso === 'M' || m.iso === 'S')) uyar('Talaş kalınlığı 10 µm altında: paslanmaz/süper alaşımda pekleşme ve sürtünme olur.', 'tehlike');

  // 11) Torna yüzey
  let ra = null;
  const rr = num(g.r);
  if ((op === 'torna' || op === 'tarama') && rr) {
    const raH = num(g.raHedef);
    if (raH && !Z) { const fRa = Math.sqrt(raH * 32 * rr / 1000); if (fRa < f) { f = fRa; fiz = fizik(f); sinir.push(`Hedef Ra ${raH} µm için f = ${f.toFixed(3)} mm/dev'e indirildi.`); } }
    ra = f * f / (32 * rr) * 1000;
    if (f > .8 * rr) uyar('İlerleme köşe radüsünün %80\'inden büyük; uç kırılabilir.');
  }

  // 12) Süre / ömür / maliyet. shortcut: ömür = katalog ömrü × hedef çarpanı; gerçek ömür kaydıyla iyileştirilebilir
  let sure = null;
  const yol = num(g.yol), adet = num(g.adet);
  let tKes = null;
  if (['freze', 'torna', 'tarama'].includes(op) && yol) tKes = yol / fiz.vf;
  if (['matkap', 'rayba', 'kilavuz'].includes(op) && adet) tKes = adet * (num(g.derinlik) || 3 * D) / fiz.vf * (op === 'matkap' ? 1 : 2); // kılavuz/rayba ilerlemeyle geri çıkar
  const tutT = (donen && op !== 'kilavuz' ? (TUT[g.tut] || TUT.er).T : 1) * (dur.T || 1);
  let omurDk = (num(g.omurDk) || OMUR_DK[op]) * ({verim: .5, normal: 1, uzun: 2}[g.omur] || 1) * ((TDUR[g.takimDurum] || TDUR.yeni).T) * tutT;
  if (Z && vc > vcOner) omurDk *= Math.pow(vcOner / vc, 4); // Taylor n≈0.25
  if (tKes) {
    const parca = omurDk / tKes, fiyat = num(g.fiyat), saat = num(mak.saat);
    sure = {tKes, omurDk, parca, takimTL: fiyat ? fiyat / parca : null, tezTL: saat ? tKes / 60 * saat : null};
  }

  const sonuc = {
    n: Math.round(n), vf: fiz.vf, vc, f, fAd, fz: op === 'freze' ? f : op === 'kilavuz' ? null : f / z,
    hex: op === 'freze' ? f * hexOran : null, pc: fiz.pc, pIst: fiz.pc / ETA, pav, mc: fiz.mc, kc: fiz.kc, fc: fiz.fc,
    mrr: fiz.mrr, delta, dlim, sigma, slim, ra, faktorler: F, uyarilar: U, sinirlar: sinir, pv, pf, ld: ldStep,
    Dn, tarak, aeTarak, sure, engel, omurDk, vcOner, fOner,
    kilavuzMatkap: op === 'kilavuz' ? (g.klTip === 'form' ? D - f * .45 : D - f) : null,
  };
  return sonuc;
}

function hedefAnaliz(g, hedef, tezgahlar) {
  const op = g.islem, D = num(g.D) || 10;
  const vfH = op === 'kilavuz' ? null : num(hedef.vf);
  const yeter = r => r.n >= hedef.n * .98 && (vfH == null || r.vf >= vfH * .98);
  const skor = r => Math.min(r.n / hedef.n, 1) + (vfH == null ? 1 : Math.min(r.vf / vfH, 1));
  const adaylar = c => {
    const a = [], ekle = (ad, deg, not) => a.push({ad, not, g: Object.assign({}, c, deg)});
    const tutVar = ['freze', 'matkap', 'rayba'].includes(op) || (op === 'tarama' && c.tezgahTip !== 'torna');
    if (tutVar) ['shr', 'hid', 'pwr', 'erh'].forEach(t => { if (c.tut !== t) ekle(`Tutucu: ${TUT[c.tut] ? TUT[c.tut].ad : '?'} → ${TUT[t].ad}`, {tut: t}); });
    if (op === 'freze') {
      if (!c.helis) ekle('Değişken helisli (titreşim önleyici) takım kullan', {helis: true});
      const Lc = num(c.L) || 3 * D, apc = num(c.ap) == null ? D : num(c.ap), Lmin = Math.max(apc + 2, 2.5 * D);
      [.85, .7].forEach(k => { const yL = Math.round(Math.max(Lc * k, Lmin)); if (yL < Lc - .5) ekle(`Sarkmayı kısalt: ${Lc} → ${yL} mm`, {L: yL}); });
      ekle(`Eksenel pasoyu azalt: ap ${apc} → ${+(apc * .75).toFixed(2)} mm`, {ap: +(apc * .75).toFixed(2)}, 'talaş hacmi düşer');
    }
    if (op === 'tarama') ['karbur', 'sonum'].forEach(b => { if (c.barM !== b) ekle(`Bar: ${BAR[b].ad}`, {barM: b}); });
    if (c.sogutma !== 'ic') ekle('İçten soğutma kullan', {sogutma: 'ic'});
    if (c.baglama !== 'rijit') ekle('Parçayı rijit bağla (sağlam mengene / fikstür)', {baglama: 'rijit'});
    if (c.omur !== 'verim') ekle('Ömür hedefini "verim" yap (takım daha sık değişir)', {omur: 'verim'});
    if (c.takimDurum && c.takimDurum !== 'yeni') ekle('Yeni takım kullan', {takimDurum: 'yeni'});
    if (['hss', 'hsse', 'ku'].includes(c.tm)) ekle('Kaplamalı karbür takıma geç', {tm: 'kk'});
    if (c.durum && c.durum !== 'yeni') ekle('Tezgah bakımı (iş mili salgısı / kızak boşluğu giderilir)', {durum: 'yeni'});
    (tezgahlar || []).forEach(t => { if (t.id !== c.tezgah && (t.tip || 'freze') === (c.tezgahTip || 'freze')) ekle(`Tezgah değiştir: ${t.ad}`, {tezgah: t.id, makine: t, konik: t.konik, durum: t.durum}); });
    return a;
  };
  let cur = g, r = hesapla(cur);
  const adimlar = [], bas = {n: r.n, vf: r.vf};
  for (let i = 0; i < 8 && !yeter(r); i++) {
    let en = null;
    for (const a of adaylar(cur)) { const ra = hesapla(a.g); if (!en || skor(ra) > en.s) en = {a, r: ra, s: skor(ra)}; }
    if (!en || en.s <= skor(r) + .005) break;
    cur = en.a.g; r = en.r;
    adimlar.push({ad: en.a.ad, not: en.a.not, n: r.n, vf: r.vf});
  }
  // hedef değerler önce şimdiki düzende, sonra önerilen düzende zorlanır
  const simdi = hesapla(Object.assign({}, g, {zorla: {n: hedef.n, vf: vfH}}));
  const sonra = adimlar.length ? hesapla(Object.assign({}, cur, {zorla: {n: hedef.n, vf: vfH}})) : simdi;
  return {ulasildi: yeter(r), bas, son: {n: r.n, vf: r.vf}, adimlar, simdi, sonra};
}

const api = {MALZ, TM, TUT, KON, DURUM, BAG, SOG, OMUR, BAR, KL_ADIM, TDUR, UC, KTIP, OMUR_DK, hesapla, hedefAnaliz, hrc2hb, mevcutGuc};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Hesap = api;
})(this);
