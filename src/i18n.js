// English lives in index.html (data-t marks each string); these are the other languages.
const TEXT = {
  om: {
    skip: 'Gara konkolaataa xumurameetti darbi',
    hero: 'Konkolaataan hundi goommaa irraa jalqaba.', heroP: 'Mati Motors Finfinnee keessatti konkolaattota biyya alaatii galchee gurgura. Gadi harkisiitii tokko ijaari.',
    wheels: 'Goommaa afur', wheelsP: 'Goommaa furdaa, riimii alooyii, diskii fireenii fi qabduu halluu warqee keessaan.',
    ends: 'Fuulduraa fi duuba', endsP: 'Dura sirni raafama hir’isu gala. Sana booda fuulduri fi duubni itti cufamu.',
    engine: 'Motora', engineP: 'Gubbaadhaa gadi bu’ee fuuldura keessa taa’a, giirboksiin duubatti itti hidhameera.',
    chassis: 'Fireemii', chassisP: 'Sibiilli dheeraan lama fuulduraa hanga duubaatti deemu; waan gubbaa jiru hunda baatu.',
    cabin: 'Keessa konkolaataa', cabinP: 'Fuuldura teessoo lama, duuba teessoo dheeraa tokko. Konkolaachisaan ol ka’ee taa’a.',
    body: 'Qaama', bodyP: 'Balballi afran, haguuggiin fuulduraa, balballi duubaa fi baaxiin iddoo isaanii qabatu.',
    glass: 'Foddaa', glassP: 'Foddaan fuulduraa, kan cinaa fi kan duubaa dhuma irratti galu.',
    lights: 'Ibsaan banameera.', finish: 'Kan kee godhadhu',
    nWheels: 'Goommaa', nEnds: 'Fuulduraa fi duuba', nEngine: 'Motora', nChassis: 'Fireemii', nCabin: 'Keessa', nBody: 'Qaama', nGlass: 'Foddaa',
    again: 'Irra deebi’ii ijaari',
    apart: ['Addaan baasi', 'Walitti deebisi'], lamps: ['Ibsaa bani', 'Ibsaa dhaamsi'], share: ['Qoodi', 'Liinkiin garagalfame'],
    paints: ['Warqee', 'Adii', 'Gurraacha', 'Cuquliisa dukkanaa’aa', 'Cuquliisa Mati', 'Meetii'],
    slogan: 'Konkolaataan kee itti aanu biyya alaatii galee si eega.',
    place: 'Finfinnee, Itoophiyaa',
    note: 'Konkolaataan kun fakkii qofa. Range Rover mallattoo daldalaa oomishaa isaati; oomishaan kun marsariitii kana waliin hidhata hin qabu.',
    trade: 'Gurgurtaa fi galchii konkolaataa',
    visit: 'Iddoo',
    write: 'Nu quunnami',
  },
  am: {
    skip: 'ወደ ተጠናቀቀው መኪና ይሂዱ',
    hero: 'እያንዳንዱ መኪና በጎማ ይጀምራል።', heroP: 'ማቲ ሞተርስ በአዲስ አበባ መኪናዎችን ያስመጣል፣ ይሸጣል። ወደ ታች ያሸብልሉና አንዱን ይገንቡ።',
    wheels: 'አራት ጎማዎች', wheelsP: 'ወፍራም ጎማዎች በአሎይ ቸርኬ ላይ፤ ከውስጥ የፍሬን ዲስክና ወርቃማ የፍሬን መያዣ።',
    ends: 'ፊት እና ኋላ', endsP: 'መጀመሪያ ንዝረት መቀነሻው ይገባል። ከዚያ የፊትና የኋላ አካሉ ይገጠማል።',
    engine: 'ሞተሩ', engineP: 'ከላይ ወርዶ ከፊት ይገጠማል፤ ማርሽ ሳጥኑ ከኋላው ታስሯል።',
    chassis: 'ፍሬሙ', chassisP: 'ሁለት ረጃጅም ብረቶች ከፊት እስከ ኋላ ይዘልቃሉ፤ ከላያቸው ያለውን ሁሉ ይሸከማሉ።',
    cabin: 'የውስጥ ክፍል', cabinP: 'ከፊት ሁለት መቀመጫ፣ ከኋላ አንድ ረጅም መቀመጫ። አሽከርካሪው ከፍ ብሎ ይቀመጣል።',
    body: 'አካል', bodyP: 'አራቱ በሮች፣ የፊት ክዳኑ፣ የኋላ በሩ እና ጣሪያው ቦታቸውን ይይዛሉ።',
    glass: 'መስታወት', glassP: 'የፊት፣ የጎን እና የኋላ መስታወቶች በመጨረሻ ይገጠማሉ።',
    lights: 'መብራቱ በራ።', finish: 'የራስዎ ያድርጉት',
    nWheels: 'ጎማ', nEnds: 'ፊት እና ኋላ', nEngine: 'ሞተር', nChassis: 'ፍሬም', nCabin: 'ውስጥ', nBody: 'አካል', nGlass: 'መስታወት',
    again: 'እንደገና ይገንቡት',
    apart: ['ይበታትኑት', 'መልሰው ይግጠሙት'], lamps: ['መብራት አብራ', 'መብራት አጥፋ'], share: ['ያጋሩ', 'ሊንኩ ተቀድቷል'],
    paints: ['ወርቃማ', 'ነጭ', 'ጥቁር', 'ጥቁር ሰማያዊ', 'የማቲ ሰማያዊ', 'ብርማ'],
    slogan: 'ቀጣዩ መኪናዎ ከውጭ መጥቶ ለመንዳት ዝግጁ ነው።',
    place: 'አዲስ አበባ፣ ኢትዮጵያ',
    note: 'የሚታየው መኪና ምስል ብቻ ነው። Range Rover የአምራቹ የንግድ ምልክት ነው፤ አምራቹ ከዚህ ድረ ገጽ ጋር ግንኙነት የለውም።',
    trade: 'የመኪና ሽያጭ እና አስመጪ',
    visit: 'አድራሻ',
    write: 'ያግኙን',
  },
  en: {
    apart: ['Take it apart', 'Put it back'], lamps: ['Lights on', 'Lights off'], share: ['Share', 'Link copied'],
    paints: ['Gold', 'Pearl', 'Black', 'Deep navy', 'Mati blue', 'Silver'],
  },
};

const nodes = [...document.querySelectorAll('[data-t]')];
for (const n of nodes) TEXT.en[n.dataset.t] = n.textContent;

const listeners = [];
let lang = 'en';
export const t = (key) => TEXT[lang][key];
export const onLanguage = (fn) => { listeners.push(fn); fn(); };

function setLanguage(next) {
  lang = TEXT[next] ? next : 'en';
  document.documentElement.lang = lang;
  for (const n of nodes) n.textContent = t(n.dataset.t);
  for (const b of document.querySelectorAll('#lang button')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  listeners.forEach((fn) => fn());
}
const store = { get: () => { try { return localStorage.getItem('lang'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('lang', v); } catch { /* private mode */ } } };
for (const b of document.querySelectorAll('#lang button')) b.onclick = () => { store.set(b.dataset.lang); setLanguage(b.dataset.lang); };
setLanguage(store.get() ?? navigator.language.slice(0, 2));
