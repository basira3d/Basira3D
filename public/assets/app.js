'use strict';

// ===================== CONFIG — set before publishing =====================
const CONFIG = {
  endpoint: '/api/commandes', // Netlify Function that emails the order (netlify/functions/commandes.mjs)
  instagram: '',              // Optional, e.g. https://instagram.com/basira3d
  officeDeliveryFrom: 400,    // Starting estimate only; the exact carrier price is confirmed by phone.
  homeDeliveryFrom: null      // Known starting price, or null to show "à confirmer".
};

// Prices in DA. 7–10 letters use the stated "up to 10 letters: 2400 DA" ceiling — edit if your grid differs.
const PRICE_BY_LETTERS = {0:800,1:1000,2:1200,3:1350,4:1500,5:1650,6:1800,7:2400,8:2400,9:2400,10:2400};
const MAX_LETTERS = 10;

const COLORS = [
  {id:'rose',   hex:'#F4628E', fr:'Rose',   ar:'وردي'},
  {id:'orange', hex:'#FF8A2B', fr:'Orange', ar:'برتقالي'},
  {id:'blue',   hex:'#2F8FE8', fr:'Bleu',   ar:'أزرق'},
  {id:'mint',   hex:'#5BC8A5', fr:'Menthe', ar:'نعناعي'},
  {id:'yellow', hex:'#FFD34E', fr:'Jaune',  ar:'أصفر'},
  {id:'violet', hex:'#9B83E8', fr:'Violet', ar:'بنفسجي'},
  {id:'red',    hex:'#E95757', fr:'Rouge',  ar:'أحمر'},
  {id:'green',  hex:'#69A85B', fr:'Vert',   ar:'أخضر'},
  {id:'black',  hex:'#343A46', fr:'Noir',   ar:'أسود'}
];

const WILAYAS = [
  ["Adrar","أدرار"],["Chlef","الشلف"],["Laghouat","الأغواط"],["Oum El Bouaghi","أم البواقي"],["Batna","باتنة"],["Béjaïa","بجاية"],["Biskra","بسكرة"],["Béchar","بشار"],
  ["Blida","البليدة"],["Bouira","البويرة"],["Tamanrasset","تمنراست"],["Tébessa","تبسة"],["Tlemcen","تلمسان"],["Tiaret","تيارت"],["Tizi Ouzou","تيزي وزو"],["Alger","الجزائر"],
  ["Djelfa","الجلفة"],["Jijel","جيجل"],["Sétif","سطيف"],["Saïda","سعيدة"],["Skikda","سكيكدة"],["Sidi Bel Abbès","سيدي بلعباس"],["Annaba","عنابة"],["Guelma","قالمة"],
  ["Constantine","قسنطينة"],["Médéa","المدية"],["Mostaganem","مستغانم"],["M'Sila","المسيلة"],["Mascara","معسكر"],["Ouargla","ورقلة"],["Oran","وهران"],["El Bayadh","البيض"],
  ["Illizi","إليزي"],["Bordj Bou Arreridj","برج بوعريريج"],["Boumerdès","بومرداس"],["El Tarf","الطارف"],["Tindouf","تندوف"],["Tissemsilt","تيسمسيلت"],["El Oued","الوادي"],["Khenchela","خنشلة"],
  ["Souk Ahras","سوق أهراس"],["Tipaza","تيبازة"],["Mila","ميلة"],["Aïn Defla","عين الدفلى"],["Naâma","النعامة"],["Aïn Témouchent","عين تموشنت"],["Ghardaïa","غرداية"],["Relizane","غليزان"],
  ["Timimoun","تيميمون"],["Bordj Badji Mokhtar","برج باجي مختار"],["Ouled Djellal","أولاد جلال"],["Béni Abbès","بني عباس"],["In Salah","عين صالح"],["In Guezzam","عين قزام"],["Touggourt","تقرت"],["Djanet","جانت"],
  ["El M'Ghair","المغير"],["El Meniaa","المنيعة"]
]; // official numbering 01–58 (same order as the function)

// ===================== Illustrated animals (inline SVG) =====================
const INK = '#26364d';
const S = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const BODY = (y = 24, h = 64) => `<rect x="14" y="${y}" width="72" height="${h}" rx="28" fill="var(--c)" ${S}/>`;
const SHADE = '#00000029';
const eyes = (y = 54, dx = 15, r = 4.8) =>
  `<circle cx="${50 - dx}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${50 + dx}" cy="${y}" r="${r}" fill="${INK}"/>` +
  `<circle cx="${50 - dx + 1.6}" cy="${y - 1.7}" r="1.6" fill="#fff"/><circle cx="${50 + dx + 1.6}" cy="${y - 1.7}" r="1.6" fill="#fff"/>`;
const cheeks = (y = 68, dx = 23) =>
  `<circle cx="${50 - dx}" cy="${y}" r="6" fill="#ff6f96" opacity=".38"/><circle cx="${50 + dx}" cy="${y}" r="6" fill="#ff6f96" opacity=".38"/>`;
const smile = (y = 66) => `<path d="M43 ${y}q3.5 5 7 0q3.5 5 7 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
const noseTri = (y = 60) => `<path d="M46 ${y}h8l-4 5z" fill="#ff6f96" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
const star = (cx, cy, R, r) => {
  let p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; p.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1)); }
  return p.join(' ');
};

const ANIMALS = {
  cat: {fr:'Chat', ar:'قط', svg: () =>
    `<path d="M20 40 22 8 47 26Z" fill="var(--c)" ${S}/><path d="M80 40 78 8 53 26Z" fill="var(--c)" ${S}/>` +
    `<path d="M27 31 28 17 38 26Z" fill="#ffb3c7"/><path d="M73 31 72 17 62 26Z" fill="#ffb3c7"/>` +
    BODY() + `<path d="M20 62 7 58M20 69 7 72M80 62 93 58M80 69 93 72" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>` +
    eyes(52, 16) + noseTri(59) + smile(69) + cheeks(66, 28)},
  dog: {fr:'Chien', ar:'كلب', svg: () =>
    `<ellipse cx="15" cy="46" rx="11" ry="21" transform="rotate(14 15 46)" fill="var(--c)" ${S}/><ellipse cx="15" cy="46" rx="11" ry="21" transform="rotate(14 15 46)" fill="${SHADE}"/>` +
    `<ellipse cx="85" cy="46" rx="11" ry="21" transform="rotate(-14 85 46)" fill="var(--c)" ${S}/><ellipse cx="85" cy="46" rx="11" ry="21" transform="rotate(-14 85 46)" fill="${SHADE}"/>` +
    BODY() + `<ellipse cx="50" cy="70" rx="20" ry="14" fill="#fff"/>` + eyes(51, 17) +
    `<ellipse cx="50" cy="64" rx="6.5" ry="4.8" fill="${INK}"/><path d="M50 68v5M42 74q8 6 16 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`},
  rabbit: {fr:'Lapin', ar:'أرنب', svg: () =>
    `<rect x="27" y="2" width="15" height="44" rx="7.5" fill="var(--c)" ${S}/><rect x="58" y="2" width="15" height="44" rx="7.5" fill="var(--c)" ${S}/>` +
    `<rect x="31" y="9" width="7" height="28" rx="3.5" fill="#ffb3c7"/><rect x="62" y="9" width="7" height="28" rx="3.5" fill="#ffb3c7"/>` +
    BODY(32, 56) + eyes(58, 16) + noseTri(64) + `<path d="M50 69v3M44 74q6 5 6 0q0 5 6 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>` + cheeks(70, 27)},
  dino: {fr:'Dinosaure', ar:'ديناصور', svg: () =>
    `<path d="M26 30 34 10 44 26 52 7 62 26 70 11 76 32Z" fill="var(--c)" ${S}/><path d="M26 30 34 10 44 26 52 7 62 26 70 11 76 32Z" fill="${SHADE}"/>` +
    BODY() + `<circle cx="27" cy="42" r="4.5" fill="${SHADE}"/><circle cx="73" cy="44" r="3.5" fill="${SHADE}"/>` +
    eyes(53, 16) + `<circle cx="44" cy="64" r="1.8" fill="${INK}"/><circle cx="56" cy="64" r="1.8" fill="${INK}"/>` +
    `<path d="M33 72q17 12 34 0" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M42 77.5l2.5-4.5 2.5 6ZM53 79l2.5-6 2.5 4.5Z" fill="#fff"/>`},
  bear: {fr:'Ours', ar:'دب', svg: () =>
    `<circle cx="23" cy="30" r="13" fill="var(--c)" ${S}/><circle cx="77" cy="30" r="13" fill="var(--c)" ${S}/>` +
    `<circle cx="23" cy="30" r="6.5" fill="${SHADE}"/><circle cx="77" cy="30" r="6.5" fill="${SHADE}"/>` +
    BODY() + `<ellipse cx="50" cy="68" rx="16" ry="12" fill="#fff6ec"/>` + eyes(52, 18) +
    `<ellipse cx="50" cy="63" rx="5.5" ry="4" fill="${INK}"/><path d="M50 67v4M44 73q6 5 12 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`},
  fox: {fr:'Renard', ar:'ثعلب', svg: () =>
    `<path d="M16 44 19 5 47 26Z" fill="var(--c)" ${S}/><path d="M84 44 81 5 53 26Z" fill="var(--c)" ${S}/>` +
    `<path d="M24 32 25 17 37 26Z" fill="#fff"/><path d="M76 32 75 17 63 26Z" fill="#fff"/>` +
    BODY() + `<path d="M16 64Q50 54 84 64Q80 82 50 87Q20 82 16 64Z" fill="#fff"/>` +
    `<rect x="14" y="24" width="72" height="64" rx="28" fill="none" ${S}/>` + eyes(50, 17) +
    `<ellipse cx="50" cy="69" rx="5.5" ry="4" fill="${INK}"/><path d="M50 73v3M44 78q6 4 12 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`},
  frog: {fr:'Grenouille', ar:'ضفدع', svg: () =>
    `<circle cx="30" cy="30" r="15" fill="var(--c)" ${S}/><circle cx="70" cy="30" r="15" fill="var(--c)" ${S}/>` +
    `<circle cx="30" cy="30" r="8.5" fill="#fff"/><circle cx="70" cy="30" r="8.5" fill="#fff"/><circle cx="31.5" cy="31" r="4.4" fill="${INK}"/><circle cx="68.5" cy="31" r="4.4" fill="${INK}"/>` +
    BODY(38, 50) + `<circle cx="44" cy="55" r="1.8" fill="${INK}"/><circle cx="56" cy="55" r="1.8" fill="${INK}"/>` +
    `<path d="M26 66Q50 86 74 66" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>` + cheeks(68, 29)},
  ghost: {fr:'Fantôme', ar:'شبح', svg: () =>
    `<path d="M16 52C16 30 31 14 50 14S84 30 84 52V88L72 78 61 88 50 78 39 88 28 78 16 88Z" fill="var(--c)" ${S}/>` +
    eyes(46, 14, 5.4) + `<ellipse cx="50" cy="61" rx="5.5" ry="7" fill="${INK}"/>` + cheeks(58, 25)},
  star: {fr:'Étoile', ar:'نجمة', svg: () =>
    `<polygon points="${star(50, 54, 45, 21)}" fill="var(--c)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
    eyes(53, 10, 4.2) + `<path d="M45 63q5 5 10 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` + cheeks(61, 18)}
};
const ANIMAL_IDS = Object.keys(ANIMALS);
// "Each colour comes with its animal" pairs, used by the gallery.
const PAIRS = [['cat','rose'],['fox','orange'],['dog','blue'],['frog','mint'],['star','yellow'],['rabbit','violet'],['bear','red'],['dino','green'],['ghost','black']];

const animalSvg = (id, hex) => `<svg viewBox="0 0 100 100" style="--c:${hex}" aria-hidden="true" focusable="false">${ANIMALS[id].svg()}</svg>`;

// ===================== Translations =====================
const I18N = {
fr:{
 order:'Commander',eyebrow:'Imprimé en 3D · fait en Algérie',heroTitle:'Votre prénom en clicker. Chaque lettre fait clic.',heroLead:"Un petit animal et jusqu'à 10 lettres montées sur de vrais boutons. On appuie, ça clique — et on ne peut plus s'arrêter.",
 p0:'800 DA',p3:'1 350 DA',p6:'1 800 DA',animalOnly:"l'animal seul",threeLetters:'3 lettres + animal',sixLetters:'6 lettres + animal',
 priceMore:"1 lettre 1 000 · 2 lettres 1 200 · 4 lettres 1 500 · 5 lettres 1 650 · jusqu'à 10 lettres 2 400 DA",
 deliveryFrom:'🚚 Livraison au bureau à partir de 400 DA',makeMine:'Je crée le mien',trust1:'Livraison dans les 58 wilayas',trust2:'Paiement à la réception',trust3:'9 couleurs, alternées avec le blanc',
 heroHint:'Un exemple — personnalisez le vôtre ci-dessous.',demoBadge:'Touchez les touches !',
 stepIntro:'À vous de jouer',builderTitle:'Créez votre clicker',builderSub:"Choisissez l'animal, écrivez votre prénom, puis sélectionnez votre couleur.",
 yourClicker:'Votre clicker',animal:'Petit animal',nameLetters:'Prénom ou lettres (1 à 10)',lettersHelp:"Laissez vide pour commander l'animal seul.",mainColor:'Couleur principale',quantity:'Quantité',
 livePreview:'Aperçu de votre création',previewTip:"Touchez une touche pour l'essayer.",productPrice:'Prix du clicker',
 yourDetails:'Vos coordonnées',fullName:'Nom et prénom',phone:'Numéro de téléphone',wilaya:'Wilaya',commune:'Commune',namePh:'Amina Belkacem',communePh:'Bab Ezzouar',
 deliveryMode:'Mode de livraison',office:'Au bureau',officePrice:'À partir de 400 DA',home:'À domicile',homePrice:'Tarif confirmé avec vous',
 shippingNote:'Les frais exacts dépendent de la wilaya et seront confirmés avant expédition. Le montant affiché est une estimation minimale.',
 payAtDelivery:'À payer à la réception',sendOrder:'Envoyer ma commande',orderHint:'On vous appelle pour confirmer. Paiement à la réception.',sending:'Envoi en cours…',doneTitle:'Commande enregistrée',doneRef:'Votre numéro de commande :',doneText:'On vous appelle sur le numéro que vous avez laissé pour confirmer.',doneAgain:'Passer une autre commande',errServer:"La commande n'a pas pu être envoyée. Réessayez dans un instant.",errNetwork:'Pas de connexion. Vérifiez votre internet et réessayez.',
 colorsTitle:'9 couleurs, 9 petits animaux',colorsSub:'Touchez-en un pour le choisir et le personnaliser.',
 howTitle:'Comment ça marche',how1:'Personnalisez',how1d:'Choisissez votre animal, vos lettres et votre couleur.',how2:'Commandez',how2d:'Indiquez vos coordonnées et votre adresse de livraison.',how3:'Recevez',how3d:'Nous vous contactons pour confirmer, puis nous imprimons et livrons votre clicker.',
 footerText:'Clickers personnalisés imprimés en 3D en Algérie · Livraison nationale · Paiement à la réception.',
 animalOnlyDetail:'Animal seul',letterDetail:n=>`${n} lettre${n>1?'s':''} + animal`,
 errName:'Entrez votre nom complet.',errPhone:'Numéro invalide (ex. 0550 00 00 00).',errWilaya:'Choisissez votre wilaya.',errCommune:'Entrez votre commune.',errLetters:'10 lettres maximum.',
 invalid:'Vérifiez les champs en rouge.',
 deliveryUnknown:'Livraison à confirmer',chooseWilaya:'Choisissez votre wilaya',
},
ar:{
 order:'اطلب',eyebrow:'طباعة ثلاثية الأبعاد · صنع في الجزائر',heroTitle:'اسمك على كليكر. كل حرف يصدر نقرة.',heroLead:'حيوان صغير ومن 1 إلى 10 حروف مركّبة على أزرار حقيقية. تضغط فتسمع «كليك»… ولا تقدر تتوقف.',
 p0:'800 دج',p3:'1350 دج',p6:'1800 دج',animalOnly:'الحيوان فقط',threeLetters:'3 أحرف + الحيوان',sixLetters:'6 أحرف + الحيوان',
 priceMore:'حرف واحد 1000 · حرفان 1200 · 4 أحرف 1500 · 5 أحرف 1650 · حتى 10 أحرف 2400 دج',
 deliveryFrom:'🚚 التوصيل إلى المكتب ابتداءً من 400 دج',makeMine:'صمّم كليكرك',trust1:'التوصيل إلى 58 ولاية',trust2:'الدفع عند الاستلام',trust3:'9 ألوان، تتناوب مع الأبيض',
 heroHint:'مثال — خصّص كليكرك في الأسفل.',demoBadge:'اضغط على الأزرار!',
 stepIntro:'ابدأ التصميم',builderTitle:'صمّم كليكرك',builderSub:'اختر الحيوان واكتب الاسم ثم اختر اللون.',
 yourClicker:'كليكرك',animal:'الحيوان',nameLetters:'الاسم أو الحروف (1 إلى 10)',lettersHelp:'اترك الخانة فارغة لطلب الحيوان فقط.',mainColor:'اللون الرئيسي',quantity:'الكمية',
 livePreview:'معاينة التصميم',previewTip:'اضغط على زر لتجربته.',productPrice:'سعر الكليكر',
 yourDetails:'معلوماتك',fullName:'الاسم واللقب',phone:'رقم الهاتف',wilaya:'الولاية',commune:'البلدية',namePh:'أمينة بلقاسم',communePh:'باب الزوار',
 deliveryMode:'طريقة التوصيل',office:'إلى مكتب التوصيل',officePrice:'ابتداءً من 400 دج',home:'إلى المنزل',homePrice:'يُؤكّد معك السعر',
 shippingNote:'تختلف تكلفة التوصيل حسب الولاية وسيتم تأكيدها قبل الإرسال. المبلغ المعروض تقديري.',
 payAtDelivery:'المبلغ عند الاستلام',sendOrder:'أرسل الطلب',orderHint:'نتصل بك لتأكيد الطلب. الدفع عند الاستلام.',sending:'جارٍ الإرسال…',doneTitle:'تم تسجيل الطلب',doneRef:'رقم طلبك:',doneText:'نتصل بك على الرقم الذي تركته لتأكيد الطلب.',doneAgain:'طلب آخر',errServer:'لم يُرسَل الطلب. أعد المحاولة بعد لحظات.',errNetwork:'لا يوجد اتصال. تحقق من الإنترنت وأعد المحاولة.',
 colorsTitle:'9 ألوان، 9 حيوانات صغيرة',colorsSub:'اضغط على واحد لاختياره وتخصيصه.',
 howTitle:'كيف نطلب؟',how1:'خصّص',how1d:'اختر الحيوان والحروف واللون.',how2:'اطلب',how2d:'أدخل معلوماتك وعنوان التوصيل.',how3:'استلم',how3d:'نتصل بك لتأكيد الطلب ثم نطبع ونوصّل كليكرك.',
 footerText:'كليكرات مخصصة مطبوعة ثلاثية الأبعاد في الجزائر · توصيل وطني · الدفع عند الاستلام.',
 animalOnlyDetail:'الحيوان فقط',letterDetail:n=>`${n} ${n>1&&n<11?'أحرف':'حرف'} + الحيوان`,
 errName:'أدخل اسمك الكامل.',errPhone:'رقم غير صالح (مثال 0550 00 00 00).',errWilaya:'اختر ولايتك.',errCommune:'أدخل بلديتك.',errLetters:'10 حروف كحد أقصى.',
 invalid:'تحقق من الحقول المحددة بالأحمر.',
 deliveryUnknown:'التوصيل يُؤكّد',chooseWilaya:'اختر الولاية',
}};

// ===================== Helpers & state =====================
let lang = 'fr', animalId = 'cat', colorId = 'rose', quantity = 1;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const tr = k => I18N[lang][k];
const colorOf = id => COLORS.find(c => c.id === id);
const money = n => `${Number(n).toLocaleString(lang === 'ar' ? 'ar-DZ' : 'fr-FR')} ${lang === 'ar' ? 'دج' : 'DA'}`;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lettersArr = () => [...$('#letters').value.trim()].slice(0, MAX_LETTERS);
const textOn = hex => { // readable glyph colour on a key
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 170 ? INK : '#fff';
};

// ===================== Clicker rendering =====================
function clickerHTML(letters, cId, aId, popLast = false) {
  const c = colorOf(cId), t = textOn(c.hex);
  const rtl = /[\u0600-\u06FF]/.test(letters.join(''));
  const keys = letters.map((ch, i) =>
    `<span class="key ${i % 2 ? 'is-white' : ''} ${popLast && i === letters.length - 1 ? 'pop' : ''}" style="--c:${c.hex};--t:${t}">${escapeHtml(ch.toUpperCase())}</span>`).join('');
  return `<div class="clicker" dir="${rtl ? 'rtl' : 'ltr'}"><span class="ring" aria-hidden="true"></span><span class="animal">${animalSvg(aId, c.hex)}</span>${keys}</div>`;
}

// Shrink a long clicker a little so it stays on one row; wraps to two rows only when it must.
function setStage(el, html) {
  el.innerHTML = html;
  const row = el.firstElementChild; if (!row) return;
  row.style.zoom = ''; row.style.flexWrap = 'nowrap';
  const cs = getComputedStyle(el), avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const s = Math.max(.62, Math.min(1, avail / (row.scrollWidth || 1)));
  row.style.flexWrap = ''; if (s < 1) row.style.zoom = s.toFixed(3);
}
addEventListener('resize', () => { updateAll(); });

// Tap = press + sound. The click is a short synthesized burst (no audio file needed).
let audioCtx;
function clickSound() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(2300, t); o.frequency.exponentialRampToValueAtTime(650, t + .03);
    g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.0001, t + .055);
    o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + .06);
  } catch (e) { /* sound is optional */ }
  if (navigator.vibrate) navigator.vibrate(8);
}
function press(el) { el.classList.add('is-pressed'); clickSound(); setTimeout(() => el.classList.remove('is-pressed'), 130); }
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.preview-stage .key, .preview-stage .animal');
  if (el) press(el);
});

// ===================== Hero demo (types example names) =====================
const DEMO = [
  {n:'AMINE', a:'cat', c:'rose'}, {n:'LINA', a:'fox', c:'orange'}, {n:'YASSER', a:'dino', c:'green'},
  {n:'سلمى', a:'bear', c:'blue'}, {n:'NOUR', a:'ghost', c:'violet'}, {n:'RAYAN', a:'frog', c:'mint'}
];
let demoI = 0, demoK = 0, demoTimer;
function demoTick() {
  const d = DEMO[demoI], ch = [...d.n];
  setStage($('#heroPreview'), clickerHTML(ch.slice(0, demoK), d.c, d.a, demoK > 0));
  if (demoK < ch.length) { demoK++; demoTimer = setTimeout(demoTick, demoK === 1 ? 500 : 340); }
  else demoTimer = setTimeout(() => { demoI = (demoI + 1) % DEMO.length; demoK = 0; demoTick(); }, 2400);
}
function startDemo() {
  if (reducedMotion) { const d = DEMO[0]; setStage($('#heroPreview'), clickerHTML([...d.n], d.c, d.a)); return; }
  demoTick();
}
// Pause the demo when the tab is hidden, so it doesn't burn battery.
document.addEventListener('visibilitychange', () => { clearTimeout(demoTimer); if (!document.hidden && !reducedMotion) demoTick(); });

// ===================== Builder =====================
function renderAnimalGrid() {
  const hex = colorOf(colorId).hex;
  $('#animalGrid').innerHTML = ANIMAL_IDS.map(id =>
    `<button type="button" class="animal-opt" role="radio" aria-checked="${id === animalId}" data-animal="${id}" aria-label="${ANIMALS[id][lang]}" title="${ANIMALS[id][lang]}">${animalSvg(id, hex)}</button>`).join('');
}
function renderSwatches() {
  $('#swatches').innerHTML = COLORS.map(c =>
    `<button type="button" class="swatch" role="radio" aria-checked="${c.id === colorId}" data-color="${c.id}" style="--c:${c.hex};--t:${textOn(c.hex)}" aria-label="${c[lang]}" title="${c[lang]}"></button>`).join('');
  $('#colorName').textContent = colorOf(colorId)[lang];
}
function renderMascots() {
  $('#mascots').innerHTML = PAIRS.map(([a, c]) =>
    `<li><button type="button" class="mascot" data-animal="${a}" data-color="${c}">${animalSvg(a, colorOf(c).hex)}<span>${ANIMALS[a][lang]}</span><small>${colorOf(c)[lang]}</small></button></li>`).join('');
}
function renderWilayas() {
  $('#wilaya').innerHTML = `<option value="">${tr('chooseWilaya')}</option>` + WILAYAS.map((w, i) => { const n = String(i + 1).padStart(2, '0'); return `<option value="${n}">${n} — ${lang === 'ar' ? w[1] : w[0]}</option>`; }).join('');
}
function productPrice() { return PRICE_BY_LETTERS[Math.min(lettersArr().length, MAX_LETTERS)] ?? 2400; }
function shippingFee() { return $('input[name="delivery"]:checked').value === 'bureau' ? CONFIG.officeDeliveryFrom : CONFIG.homeDeliveryFrom; }

let lastTotal = null;
function updateAll() {
  const letters = lettersArr(), count = letters.length, product = productPrice() * quantity, ship = shippingFee();
  setStage($('#livePreview'), clickerHTML(letters, colorId, animalId));
  $('#lettersCount').textContent = `${count}/${MAX_LETTERS}`;
  $('#lettersCount').classList.toggle('is-full', count >= MAX_LETTERS);
  $('#qty').textContent = quantity;
  $('#productTotal').textContent = money(product);
  $('#priceDetail').textContent = count ? tr('letterDetail')(count) : tr('animalOnlyDetail');
  $('#shippingSummary').textContent = ship == null ? tr('deliveryUnknown') : `${tr('deliveryLabel')}: ${money(ship)}`;
  $('#grandTotal').textContent = ship == null ? tr('deliveryUnknown') : money(product + ship);
  if (lastTotal !== null && lastTotal !== product) { const el = $('#productTotal'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  lastTotal = product;
  $('#colorName').textContent = colorOf(colorId)[lang];
  $$('#animalGrid .animal-opt').forEach(b => { b.setAttribute('aria-checked', b.dataset.animal === animalId); b.innerHTML = animalSvg(b.dataset.animal, colorOf(colorId).hex); });
  $$('#swatches .swatch').forEach(b => b.setAttribute('aria-checked', b.dataset.color === colorId));
}

function renderLanguage() {
  const rtl = lang === 'ar';
  document.documentElement.lang = lang; document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  $$('[data-i]').forEach(el => { const v = tr(el.dataset.i); if (typeof v === 'string') el.textContent = v; });
  $$('[data-i-ph]').forEach(el => el.placeholder = tr(el.dataset.iPh));
  $$('[data-lang]').forEach(b => b.classList.toggle('is-on', b.dataset.lang === lang));
  const current = $('#wilaya').value; renderWilayas(); $('#wilaya').value = current;
  renderAnimalGrid(); renderSwatches(); renderMascots();
  clearErrors(); updateAll();
}

// ===================== Events =====================
$('#animalGrid').addEventListener('click', e => { const b = e.target.closest('[data-animal]'); if (b) { animalId = b.dataset.animal; clickSound(); updateAll(); } });
$('#swatches').addEventListener('click', e => { const b = e.target.closest('[data-color]'); if (b) { colorId = b.dataset.color; updateAll(); } });
$('#mascots').addEventListener('click', e => {
  const b = e.target.closest('[data-animal]'); if (!b) return;
  animalId = b.dataset.animal; colorId = b.dataset.color; clickSound(); updateAll();
  $('#commander').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
});
$('#letters').addEventListener('input', e => {
  const v = [...e.target.value].slice(0, MAX_LETTERS).join('');
  if (v !== e.target.value) e.target.value = v; // emoji count as one letter, hard cap at 10
  setError('letters'); updateAll();
});
$('#qtyMinus').addEventListener('click', () => { quantity = Math.max(1, quantity - 1); updateAll(); });
$('#qtyPlus').addEventListener('click', () => { quantity = Math.min(99, quantity + 1); updateAll(); });
$$('input[name="delivery"]').forEach(r => r.addEventListener('change', updateAll));
$$('[data-lang]').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; renderLanguage(); }));
['customerName', 'phone', 'wilaya', 'commune'].forEach(id => $('#' + id).addEventListener('input', () => setError(id)));

// ===================== Validation & order submission =====================
function setError(id, msg) {
  const field = $('#' + id) || $('#letters'), out = $('#err-' + id);
  if (!out) return;
  out.hidden = !msg; out.textContent = msg || '';
  if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
}
function clearErrors() { ['letters', 'customerName', 'phone', 'wilaya', 'commune'].forEach(id => setError(id)); $('#formError').hidden = true; }

// Customers type numbers every way: Arabic digits, +213, 00213, or without the 0. Same rule as the function.
function normalizePhone(x) {
  let s = String(x || '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[^0-9]/g, '');
  if (s.startsWith('00213')) s = s.slice(5); else if (s.startsWith('213')) s = s.slice(3);
  if (/^[5-7][0-9]{8}$/.test(s)) s = '0' + s;
  return s;
}
const pageOpened = Date.now();
function showFormError(msg) { const e = $('#formError'); e.textContent = msg; e.hidden = false; e.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' }); }

$('#orderForm').addEventListener('submit', async e => {
  e.preventDefault(); clearErrors();
  const phone = normalizePhone($('#phone').value);
  const checks = [
    ['customerName', $('#customerName').value.trim().length >= 2, 'errName'],
    ['phone', /^0[5-7][0-9]{8}$/.test(phone), 'errPhone'],
    ['wilaya', !!$('#wilaya').value, 'errWilaya'],
    ['commune', $('#commune').value.trim().length >= 2, 'errCommune'],
    ['letters', [...$('#letters').value.trim()].length <= MAX_LETTERS, 'errLetters']
  ];
  const bad = checks.filter(c => !c[1]);
  if (bad.length) {
    bad.forEach(([id, , key]) => setError(id, tr(key)));
    const err = $('#formError'); err.textContent = tr('invalid'); err.hidden = false;
    const first = $('#' + bad[0][0]); first.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' }); first.focus({ preventScroll: true });
    return;
  }

  const btn = $('#submitBtn');
  btn.disabled = true; btn.textContent = tr('sending');
  try {
    const res = await fetch(CONFIG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        animal: animalId, letters: lettersArr().join(''), couleur: colorId, quantite: quantity,
        nom: $('#customerName').value.trim(), telephone: phone, wilaya: $('#wilaya').value,
        commune: $('#commune').value.trim(), livraison: $('input[name="delivery"]:checked').value,
        langue: lang, website: $('#website').value, delaiMs: Date.now() - pageOpened
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error('server');
    $('#doneRefNum').textContent = data.reference;
    $('#orderForm').hidden = true; $('#orderDone').hidden = false;
    $('#orderDone').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
  } catch (err) {
    showFormError(err.message === 'server' ? tr('errServer') : tr('errNetwork'));
  } finally {
    btn.disabled = false; btn.textContent = tr('sendOrder');
  }
});
$('#newOrder').addEventListener('click', () => {
  $('#orderForm').reset(); clearErrors();
  animalId = 'cat'; colorId = 'rose'; quantity = 1;
  $('#orderDone').hidden = true; $('#orderForm').hidden = false;
  renderWilayas(); updateAll();
  $('#orderForm').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
});

// ===================== Page polish =====================
// Reveal sections as they scroll in; hide the floating CTA while the form is on screen.
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));
  const cta = $('#stickyCta');
  new IntersectionObserver(es => es.forEach(en => cta.classList.toggle('is-hidden', en.isIntersecting)), { threshold: .05 }).observe($('#commander'));
} else { $$('.reveal').forEach(el => el.classList.add('is-in')); }

$('#year').textContent = new Date().getFullYear();
if (CONFIG.instagram) {
  $('#instagramLink').href = CONFIG.instagram;
  $('#instagramLink').textContent = 'Instagram · ' + CONFIG.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '');
} else { $('#instagramLink').hidden = true; }

renderWilayas(); renderLanguage(); startDemo();
