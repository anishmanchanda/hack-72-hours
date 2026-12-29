// 72 Hours: the part that must never guess. No model, no network. Used by the page and by the tests.
// Rule numbers are paragraphs of the PMFBY Revised Operational Guidelines (pmfby.gov.in).
(function (root) {
  const H = 3600e3, D = 24 * H;
  const B = '(?<![\\p{L}\\p{M}\\p{N}])', E = '(?![\\p{L}\\p{M}\\p{N}])';
  const rx = (s, flags = 'giu') => new RegExp((B + '(?:' + s + ')' + E).normalize('NFC'), flags);

  const PERILS = {
    hail: 'hail(?:storm|storms|stones?|ed|ing)?|ola|ole|olay|olavrishti|ओला|ओले|ओलों|ओलावृष्टि',
    landslide: 'land ?slides?|malba|मलबा|paha?d se (?:\\S+ ){0,3}mitti|mud ?slides?|bhu?o*skhalan|भूस्खलन',
    inundation: 'flood(?:s|ed|ing|water)?|inundat(?:ed|ion)|submerged|under ?water|water ?logg(?:ed|ing)|standing water|water (?:\\S+ ){0,3}(?:into|in|over|filled|entered|covered) (?:my |the |our )?(?:whole |entire )?fields?|baa?dh|jal ?bharav|paa?ni (?:\\S+ ){0,2}(?:bhar|ghus|khada|chadh)\\S*|doob\\S*|बाढ़|जलभराव|जल भराव|पानी (?:\\S+ ){0,2}(?:भर|घुस|खड़ा|चढ़)\\S*|डूब\\S*',
    cloudburst: 'cloud ?bursts?|badal (?:phat|fat)\\S*|बादल फट\\S*',
    lightning: 'lightning|bijli (?:\\S+ )?gir\\S*|बिजली (?:\\S+ )?गिर\\S*',
    animal: 'wild (?:boars?|animals?|pigs?|elephants?)|boars?|n(?:il|eel)gai|elephants?|monkeys?|jangli (?:suar|soo?ar|janwar)\\S*|haa?thi\\S*|bandar\\S*|नीलगाय\\S*|जंगली (?:सूअर|सुअर|जानवर)\\S*|हाथी|हाथियों|बंदर|बंदरों',
  };
  // Things people say that do not settle which listed cause it was. The page asks instead of choosing.
  const VAGUE = { rain: 'rain\\S*|baa?rish|बारिश|वर्षा', storm: 'storms?|winds?|aandhi|toofan|आंधी|आँधी|तूफान|तूफ़ान', wide: 'drought|sookha|sukha|सूखा|pests?|insects?|locusts?|keed[ae]|कीड़े|कीड़ा|कीट|disease|रोग', beast: 'animals?|cattle|cows?|gaay|गाय|janwar\\S*|suar\\S*|soo?ar|pigs?|जानवर\\S*|सुअर\\S*|सूअर\\S*' };
  const CROPS = {
    wheat: 'wheat|gehu\\S*|gehoo?n|गेहूं|गेहूँ|गेंहू|गेहू', paddy: 'paddy|rice|dhaan|dhan|धान', mustard: 'mustard|sarson|सरसों', gram: 'chickpeas?|bengal gram|gram(?! (?:panchayat|sabha|pradhan|sevak))|chana|chane|चना|चने',
    'black gram': 'black gram|urad|उड़द', 'green gram': 'green gram|moong|mung|मूंग|मूँग', 'pigeon pea': 'pigeon ?peas?|arhar|tur|toor|अरहर|तूर', lentil: 'lentils?|masoor|मसूर',
    maize: 'maize|corn|makka|makki|मक्का|मक्के', 'pearl millet': 'pearl millet|bajra|bajre|बाजरा|बाजरे', sorghum: 'sorghum|jowar|ज्वार', cotton: 'cotton|kapas|कपास', sugarcane: 'sugar ?cane|ganna|ganne|गन्ना|गन्ने',
    soybean: 'soya ?beans?|soybeans?|soya|सोयाबीन', groundnut: 'groundnuts?|peanuts?|moongphali|mungfali|मूंगफली|मूँगफली', potato: 'potato(?:es)?|aloo|आलू', onion: 'onions?|pyaa?z|प्याज|प्याज़', tomato: 'tomato(?:es)?|tamatar|टमाटर', barley: 'barley|jau|जौ', jute: 'jute|जूट', pea: 'peas?|matar|मटर',
  };
  const WORDS = { 'half an': .5, 'half a': .5, half: .5, aadha: .5, aadhe: .5, adha: .5, 'आधा': .5, 'आधे': .5, paun: .75, pauna: .75, 'पौन': .75, 'पौना': .75, dedh: 1.5, 'डेढ़': 1.5, dhai: 2.5, dhaai: 2.5, 'ढाई': 2.5,
    a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, panch: 5, paanch: 5, chhe: 6, chhah: 6, saat: 7, aath: 8, nau: 9, das: 10,
    'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10 };
  const word = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k.normalize('NFC'), v]));
  const PLUS = { sava: .25, 'सवा': .25, sadhe: .5, saadhe: .5, 'साढ़े': .5 };
  const alt = o => Object.keys(o).sort((a, b) => b.length - a.length).join('|');
  const NUM = `(?:(?:${alt(PLUS)}) )?(?:(?:\\d+|one|two|three|four|five) and a half|\\d+(?:\\.\\d+)?|${alt(WORDS)})`;
  const UNITS = { acre: 'acres?|ekad|ekar|akad|एकड़|एकड', hectare: 'hectares?|hectar|हेक्टेयर|हैक्टेयर', bigha: 'b(?:i|e|ee)gh(?:a|as|e)|बीघा|बीघे', biswa: 'biswas?|बिस्वा', guntha: 'gunthas?|गुंठा|गुंठे', kattha: 'katt?has?|कट्ठा', kanal: 'kanals?|कनाल', marla: 'marlas?|मरला', cent: 'cents?' };
  const UNIT = Object.values(UNITS).join('|');
  const MONTHS = ['jan(?:uary)?|जनवरी', 'feb(?:ruary)?|फरवरी|फ़रवरी', 'mar(?:ch)?|मार्च', 'apr(?:il)?|अप्रैल', 'may|मई', 'june?|जून', 'july?|जुलाई', 'aug(?:ust)?|अगस्त', 'sept?(?:ember)?|सितंबर|सितम्बर', 'oct(?:ober)?|अक्टूबर|अक्तूबर', 'nov(?:ember)?|नवंबर|नवम्बर', 'dec(?:ember)?|दिसंबर|दिसम्बर'];
  const DAYS = ['sunday|raviva?ar|itwa?ar|रविवार|इतवार', 'monday|somva?ar|सोमवार', 'tuesday|mangalva?ar|मंगलवार', 'wednesday|budhva?ar|बुधवार', 'thursday|guruva?ar|गुरुवार', 'friday|shukrava?ar|शुक्रवार', 'saturday|shaniva?ar|शनिवार'];

  const clean = s => String(s || '').normalize('NFC').replace(/[०-९]/g, c => c.charCodeAt(0) - 0x966).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  function number(s) {
    let add = 0; s = s.toLowerCase();
    for (const [k, v] of Object.entries(PLUS)) { const m = s.match(new RegExp('^(?:' + k.normalize('NFC') + ') ', 'u')); if (m) { add = v; s = s.slice(m[0].length); } }
    if (/ and a half$/.test(s)) return number(s.replace(/ and a half$/, '')) + .5;
    if (/^\d/.test(s)) return +s + add;
    if (s in word) return word[s] + add;
    for (const [k, v] of Object.entries(WORDS)) if (new RegExp('^(?:' + k.normalize('NFC') + ')$', 'u').test(s)) return v + add;
    return null;
  }
  const denied = (t, m) => /(?:^|[^\p{L}])(?:no|not|nor|without|never|bina|na|बिना|न)\s+(?:any\s+|a\s+)?$/iu.test(t.slice(0, m.index)) || /^\s+(?:nahi\S*|nahee\S*|नहीं|नही|did not|didn't|was not|wasn't)(?![\p{L}\p{M}])/iu.test(t.slice(m.index + m[0].length));
  function kinds(t, table) {
    const out = []; let taken = t;
    for (const [k, s] of Object.entries(table).sort((a, b) => b[0].includes(' ') - a[0].includes(' ')))
      for (const m of [...taken.matchAll(rx(s))]) if (!denied(t, m)) { out.push({ v: k, said: m[0], at: m.index }); taken = taken.slice(0, m.index) + '#'.repeat(m[0].length) + taken.slice(m.index + m[0].length); }
    return out;
  }
  const one = list => (new Set(list.map(x => x.v)).size === 1 ? list[0] : null);

  function areas(t) {
    const one = `${NUM} ?(?:${UNIT})`, out = [];
    for (const m of t.matchAll(rx(`${one}(?: ${one})*|\\d+(?:\\.\\d+)? ?ha`))) {
      const parts = [...m[0].matchAll(new RegExp(`(${NUM}) ?(${UNIT}|ha)${E}`.normalize('NFC'), 'giu'))].map(p => {
        const unit = p[2].toLowerCase() === 'ha' ? 'hectare' : Object.keys(UNITS).find(u => rx('^(?:' + UNITS[u] + ')$', 'iu').test(p[2]));
        return `${number(p[1])} ${unit}`;
      });
      out.push({ v: parts.join(' '), said: m[0], at: m.index });
    }
    return out;
  }
  function surveys(t) {
    const id = '\\d+(?: ?/ ?\\d+)*(?:(?: ?/ ?|-)?[a-z](?![\\p{L}\\p{M}]))?(?![\\d/]|\\.\\d)', out = [];
    const head = rx(`(?:(?:survey|sarve[y]?|khasra|gata|gat|plot|सर्वे|खसरा|गाटा|गट)(?: (?:numbers?|nos?\\.?|nambar|संख्या|नंबर|नम्बर))?|(?:field|khet|खेत) (?:number|no\\.?|nambar|संख्या|नंबर|नम्बर))(?: (?:is|are|hai|है))? ?[:#]? ?(${id})((?: ?(?:,|&|and|aur|और) ?(?:and )?${id}(?! ?(?:and a half|${UNIT}|ha|days?|din|hours?|दिन|घंट)))*)`);
    for (const m of t.matchAll(head)) for (const n of (m[1] + ' ' + m[2]).matchAll(new RegExp(id, 'giu'))) out.push({ v: n[0].replace(/ /g, '').toUpperCase(), said: m[0], at: m.index + m[0].indexOf(n[0]) });
    if (out.length) for (const m of t.slice(out[0].at).matchAll(rx('\\d+/\\d+'))) out.push({ v: m[0], said: m[0], at: out[0].at + m.index });   // once one plot number is named, a later 77/2 is another
    out.sort((a, b) => a.at - b.at);
    return out.filter((s, i) => out.findIndex(o => o.v === s.v) === i);
  }
  // The earliest moment the words allow, so the clock never shows more time than the farmer has.
  function started(t, now) {
    const day = (n, h = 0) => { const d = new Date(now); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() - n); return d.getTime(); };
    let rest = t.replace(rx('(?:aaj|आज|today)(?: (?:hi|ही))? (?:pata|पता|found|noticed)|(?:found out|noticed|saw it|came to know)(?: \\S+){0,2} today'), ' '); const out = [];   // the day it was noticed is not the day it happened
    const take = (s, f) => { for (const m of [...rest.matchAll(rx(s))]) { const v = f(m); if (v != null && v <= now) { out.push({ v, said: m[0], at: m.index }); rest = rest.slice(0, m.index) + '#'.repeat(m[0].length) + rest.slice(m.index + m[0].length); } } };
    take(`(${NUM}) (?:hours?|ghant\\S*|घंटे|घंटा|घण्टे) (?:ago|pehle|pahle|पहले)`, m => { const d = new Date(now - number(m[1]) * H); d.setMinutes(0, 0, 0); return d.getTime(); });
    take(`(${NUM}) (?:days?|din|दिन) (?:ago|back|pehle|pahle|पहले|se|से)`, m => day(Math.ceil(number(m[1]))));
    MONTHS.forEach((mon, i) => {
      const f = (d, y) => { if (d < 1 || d > 31) return null; const n = new Date(now); let t0 = new Date(y || n.getFullYear(), i, d); if (t0.getMonth() !== i) return null; if (!y && t0 > now) t0 = new Date(n.getFullYear() - 1, i, d); return t0.getTime(); };
      take(`(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (?:${mon})(?:,? (20\\d\\d))?`, m => f(+m[1], +m[2]));
      take(`(?:${mon}) (\\d{1,2})(?:st|nd|rd|th)?(?:,? (20\\d\\d))?`, m => f(+m[1], +m[2]));
    });
    take('day before yesterday|parso[n]?|परसों|परसो', () => day(2));
    take('last night|yesterday (?:night|evening)|kal (?:raat|shaa?m)|कल (?:रात|शाम)', m => day(1, /shaa?m|evening|शाम/i.test(m[0]) ? 15 : 18));
    take('yesterday|kal|कल', () => day(1));
    take('today|this (?:morning|afternoon|evening)|aaj|आज', () => day(0));
    DAYS.forEach((d, i) => take(d, () => day(((new Date(now).getDay() - i + 7) % 7) || 7)));
    if (!out.length) return null;
    const days = new Set(out.map(o => new Date(o.v).toDateString()));
    return days.size === 1 ? out.sort((a, b) => a.v - b.v)[0] : null;
  }

  // One spoken or typed note -> what was said, with the words that said it. Anything unclear stays null.
  function read(note, now = Date.now()) {
    const t = clean(note), perils = kinds(t, PERILS), crops = kinds(t, CROPS).sort((a, b) => a.at - b.at), sv = surveys(t);
    const unsure = rx("not measured|not sure how much|don't know how much|naapa nahi|napa nahi|नापा नहीं|पता नहीं कितना" + (sv.length > 1 ? '|together|in total|total of|kul|milakar|mila ke|कुल|मिलाकर' : '')).test(t), ar = unsure ? [] : areas(t);
    const burst = perils.find(p => p.v === 'cloudburst'), peril = burst && perils.every(p => /cloudburst|inundation/.test(p.v)) ? burst : one(perils), vague = perils.length ? null : (Object.keys(VAGUE).find(k => rx(VAGUE[k]).test(t)) || null);
    let plots = [];
    if (sv.length <= 1) plots = [{ survey: sv[0] || null, crop: one(crops), area: ar.length === 1 ? ar[0] : null }];
    else {                                              // a crop or area goes to a plot only if the word order settles it
      const at = i => (i < 0 ? -1 : i < sv.length ? sv[i].at : 1e9), after = x => sv.map((_, i) => x.filter(a => a.at > at(i) && a.at < at(i + 1))), before = x => sv.map((_, i) => x.filter(a => a.at > at(i - 1) && a.at < at(i)));
      const B4 = before(crops).map(one), AF = after(crops).map(one), full = x => x.every(Boolean), same = one(crops);
      const crop = same ? sv.map(() => same) : full(AF) && !full(B4) ? AF : full(B4) && !full(AF) ? B4 : sv.map(() => null);   // "wheat on 12, gram on 14" or "12 wheat, 14 gram"
      const led = ar.length && ar[0].at < sv[0].at, area = after(ar);
      plots = sv.map((s, i) => ({ survey: s, crop: crop[i], area: !led && area[i].length === 1 ? area[i][0] : null }));
    }
    return { peril, perilsHeard: new Set(perils.map(p => p.v)).size, more: sv.length < 2 && (ar.length > 1 || new Set(crops.map(x => x.v)).size > 1), vague, start: started(t, now), plots };
  }

  const blank = v => v == null || String(v).trim() === '';
  // What a report must hold: survey number-wise crop and area (21.5.4.1), and an account or enrolment number (Table 11, row 1).
  function missing(c) {
    const out = [];
    if (blank(c.peril)) out.push('peril'); if (blank(c.start)) out.push('start');
    (c.plots && c.plots.length ? c.plots : [{}]).forEach((p, i) => ['crop', 'survey', 'area'].forEach(k => blank(p[k]) && out.push(k + ':' + i)));
    if (blank(c.id)) out.push('id');
    return out;
  }

  function clocks(c) {
    const out = [], add = (key, due, para, done, alt) => out.push({ key, due, para, done: !!done, alt });
    if (!blank(c.start)) { add('report', c.start + 72 * H, '21.5.4.1', c.reported); add('form', c.start + 7 * D, '21.5.5.1', c.formSent); }
    if (c.reported) {
      const appointed = c.assessor || c.reported + 48 * H;
      add('assessor', c.reported + 48 * H, '21.5.7', c.assessor || c.surveyed);
      add('survey', appointed + 10 * D, '21.5.7', c.surveyed, { due: appointed + 72 * H, para: '21.5.9.1' });   // the guidelines give both
      if (c.surveyed) add('pay', c.surveyed + 15 * D, '21.5.8.4', c.paid);
    }
    return out;
  }
  function advice(c, now = Date.now()) {
    if (blank(c.start)) return c.reported ? 'wait' : 'when';
    if (c.refused) return 'refused';
    if (!c.reported) { const left = c.start + 72 * H - now; return left <= 0 ? 'late' : left < 24 * H ? 'callnow' : missing(c).length ? 'fill' : 'ready'; }
    const late = clocks(c).filter(k => !k.done && k.due < now).map(k => k.key);
    return late.some(k => k !== 'form') ? 'overdue' : late.length ? 'formlate' : 'wait';                  // the form is the farmer's own step
  }
  // Cover notes. Null means a plain listed cause.
  function cover(c) {
    if (c.peril === 'animal') return 'animal';
    if (c.peril === 'inundation' && (c.plots || []).some(p => /^(paddy|jute|sugarcane)$/i.test(p.crop || ''))) return 'wetcrop';
    return null;
  }
  const api = { read, missing, clocks, advice, cover, PERILS: Object.keys(PERILS), CROPS: Object.keys(CROPS), H, D };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(this);
