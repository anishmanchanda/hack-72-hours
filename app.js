'use strict';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const CROP_HI = { wheat: 'गेहूं', paddy: 'धान', mustard: 'सरसों', gram: 'चना', 'black gram': 'उड़द', 'green gram': 'मूंग', 'pigeon pea': 'अरहर', lentil: 'मसूर', maize: 'मक्का', 'pearl millet': 'बाजरा', sorghum: 'ज्वार', cotton: 'कपास', sugarcane: 'गन्ना', soybean: 'सोयाबीन', groundnut: 'मूंगफली', potato: 'आलू', onion: 'प्याज', tomato: 'टमाटर', barley: 'जौ', jute: 'जूट', pea: 'मटर' };
const UNIT_HI = { acre: 'एकड़', hectare: 'हेक्टेयर', bigha: 'बीघा', biswa: 'बिस्वा', guntha: 'गुंठा', kattha: 'कट्ठा', kanal: 'कनाल', marla: 'मरला', cent: 'सेंट' };
let lang = 'hi', cases = [], cur = null, view = 'case', status = '', draft = '', rec = null;
try { lang = localStorage.lang72 === 'en' ? 'en' : 'hi'; cases = JSON.parse(localStorage.cases72 || '[]'); } catch { cases = []; }
const T = () => TEXT[lang], now = () => Date.now();
const save = () => { try { localStorage.cases72 = JSON.stringify(cases); localStorage.lang72 = lang; return true; } catch { return false; } };
const fresh = () => ({ key: now() + '-' + Math.random().toString(36).slice(2, 7), name: '', peril: null, start: null, plots: [{ survey: '', crop: '', area: '' }], id: '', heard: {}, photos: [] });
const cropName = c => (lang === 'hi' ? CROP_HI[c] || c : c), areaName = a => (lang === 'hi' ? String(a).replace(/[a-z]+/g, u => UNIT_HI[u] || u) : a);
const when = t => new Date(t).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const local = t => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const span = ms => { const h = Math.floor(Math.abs(ms) / Rules.H); return h < 96 ? `${h} ${T().h}` : `${Math.floor(h / 24)} ${T().d}`; };

// A note only fills empty boxes. It never overwrites what a person typed.
function hear(note) {
  if (!note.trim()) return;
  if (!cur) { cur = fresh(); cases.unshift(cur); }
  const r = Rules.read(note, now()), put = (k, x, set) => { if (x) { set(x.v); cur.heard[k] = x.said; } };
  if (!cur.peril) { put('peril', r.peril, v => cur.peril = v); cur.vague = r.perilsHeard > 1 && !r.peril ? 'many' : r.vague; }
  if (!cur.start) put('start', r.start, v => cur.start = v);
  const empty = cur.plots.every(p => !p.survey && !p.crop && !p.area);
  if (empty) cur.plots = r.plots.map(() => ({ survey: '', crop: '', area: '' }));
  if (empty || (cur.plots.length === 1 && r.plots.length === 1)) r.plots.forEach((p, i) => ['survey', 'crop', 'area'].forEach(k => { if (!cur.plots[i][k]) put(k + ':' + i, p[k], v => cur.plots[i][k] = v); }));
  cur.more = r.more; draft = ''; view = 'case'; save(); render();
}

function letter(c, lang) {
  const hi = lang === 'hi', P = TEXT[lang].perils[c.peril] || (hi ? '[कारण]' : '[cause]'), nm = c.name || (hi ? '[नाम]' : '[name]'), id = c.id || (hi ? '[खाता / आवेदन नंबर]' : '[account / enrolment number]');
  const loc = t => t ? new Date(t).toLocaleString(hi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : (hi ? '[समय]' : '[time]');
  const plots = c.plots.map(p => hi ? `- खसरा/सर्वे नंबर ${p.survey || '[नंबर]'}: ${CROP_HI[p.crop] || p.crop || '[फसल]'}, नुकसान ${String(p.area || '[ज़मीन]').replace(/[a-z]+/g, u => UNIT_HI[u] || u)}` : `- Survey number ${p.survey || '[number]'}: ${p.crop || '[crop]'}, ${p.area || '[area]'} damaged`).join('\n');
  const ref = c.ref || (hi ? '[नंबर]' : '[number]');
  if (c.refused) return hi ? `विषय: फसल बीमा दावा मना करने का लिखित कारण\n\nमैं ${nm}, खाता/आवेदन नंबर ${id}। मैंने ${loc(c.reported)} को फसल नुकसान की सूचना दी थी (डॉकेट ${ref})।\n${plots}\n\nमुझे ज़ुबानी बताया गया कि दावा नहीं माना जाएगा। कृपया लिखकर बताइए: मना करने का कारण, कौन सा नियम, कौन सा काग़ज़ गलत या कम है, और मैं उसे कैसे ठीक करूँ या शिकायत कहाँ करूँ।`
    : `Subject: Written reason for refusing my crop insurance claim\n\nI am ${nm}, account/enrolment number ${id}. I reported a crop loss on ${loc(c.reported)} (docket ${ref}).\n${plots}\n\nI was told by word of mouth that the claim will not be accepted. Please tell me in writing: the reason, the rule it rests on, which document is wrong or missing, and how I can correct it or appeal.`;
  const lates = c.reported ? Rules.clocks(c).filter(k => !k.done && k.due < now() && k.key !== 'form' && k.key !== 'report') : [];
  if (lates.length) return (hi ? `विषय: फसल बीमा दावे में देरी\n\nमैं ${nm}, खाता/आवेदन नंबर ${id}। मैंने ${loc(c.reported)} को नुकसान की सूचना दी थी (डॉकेट ${ref})।\n${plots}\n\nये काम तय समय में नहीं हुए:\n` : `Subject: Delay in my crop insurance claim\n\nI am ${nm}, account/enrolment number ${id}. I reported a loss on ${loc(c.reported)} (docket ${ref}).\n${plots}\n\nThese steps are past their dates:\n`)
    + lates.map(k => `- ${TEXT[lang].k[k.key]}: ${loc(k.due)} (PMFBY ${k.para})`).join('\n') + (hi ? '\n\nकृपया लिखकर बताइए कि यह कब होगा।' : '\n\nPlease tell me in writing when this will be done.');
  return hi ? `नमस्ते, मुझे फसल बीमा में खेत के नुकसान की सूचना देनी है।\nनाम: ${nm}। खाता/आवेदन नंबर: ${id}।\nकारण: ${P}। समय: ${loc(c.start)}।\n${plots}\nकृपया डॉकेट नंबर दीजिए।`
    : `Hello, I need to report a farm-level loss under crop insurance.\nName: ${nm}. Account/enrolment number: ${id}.\nCause: ${P}. Time: ${loc(c.start)}.\n${plots}\nPlease give me the docket number.`;
}

function clockBox() {
  const t = T(), c = cur, a = Rules.advice(c, now()), n = Rules.missing(c).length, left = c.start ? c.start + 72 * Rules.H - now() : null;
  const top = c.reported || c.refused ? '' : left == null ? '' : left > 0 ? `<div class="big">${Math.floor(left / Rules.H)} ${t.h}</div><p>${t.left} · ${t.missing(n)}</p>` : `<div class="big">${t.over}</div>`;
  return `<div id="clock" class="${['callnow', 'late', 'formlate', 'overdue'].includes(a) ? 'red' : ''}" role="status">${top}<p><b>${t[a]}</b></p></div>`;
}
function said(k, v) { const h = cur.heard[k], t = T(); return `<div class="said">${!v ? t.gap : h ? `${t.said}: <mark>${esc(h)}</mark>` : t.typed}</div>`; }
const field = (k, label, v, input) => `<div class="${v ? '' : 'gap'}"><label for="${k}">${label}</label>${input}${said(k, v)}</div>`;

function caseView() {
  const t = T(), c = cur;
  const intro = `<div class="card noprint"><h1>${t.h1}</h1><p class="soft">${t.hint}</p><textarea id="note" aria-label="${t.h1}">${esc(draft)}</textarea>
    <div class="row"><button class="go" data-do="mic">${rec ? t.stop : t.speak}</button><button data-do="read">${t.read}</button></div><p class="said" id="status" role="status">${esc(status || t.micnet)}</p>
    <p class="soft" style="margin:12px 0 0">${t.examples}</p>${EXAMPLES.map((e, i) => `<button data-do="ex" data-i="${i}" style="text-align:left;margin:6px 0 0;font-weight:500;width:100%">${esc(e)}</button>`).join('')}</div>`;
  if (!c) return `<div class="grid"><div>${intro}</div><div class="card"><h2>${t.after}</h2>${dates({ start: null, plots: [] }, true)}<p class="soft">${t.foot}</p></div></div>`;
  const ask = !c.peril && c.vague ? `<p class="late">${t[{ rain: 'askrain', storm: 'askstorm', wide: 'askwide', beast: 'askbeast', many: 'many' }[c.vague]]}</p>` : '', cov = Rules.cover(c);
  const form = `<div class="card"><h2>${t.report}</h2><label for="name">${t.name}</label><input id="name" value="${esc(c.name)}" autocomplete="off">
    ${field('peril', t.peril, c.peril, `<select id="peril"><option value="">${t.choose}</option>${Rules.PERILS.map(p => `<option value="${p}"${p === c.peril ? ' selected' : ''}>${t.perils[p]}</option>`).join('')}</select>`)}${ask}${cov ? `<p class="late">${cov === 'animal' ? t.animalcover : t.wetcover}</p>` : ''}
    ${field('start', t.start, c.start, `<input id="start" type="datetime-local" max="${local(now())}" value="${c.start ? local(c.start) : ''}">`)}${c.heard.start ? `<p class="said">${t.earliest}</p>` : ''}
    ${c.more ? `<p class="late">${t.more}</p>` : ''}<datalist id="crops">${Rules.CROPS.map(x => `<option value="${esc(cropName(x))}">`).join('')}</datalist>
    ${c.plots.map((p, i) => `<div class="plot"><div class="three">${field('survey:' + i, t.survey, p.survey, `<input id="survey:${i}" value="${esc(p.survey)}">`)}${field('crop:' + i, t.crop, p.crop, `<input id="crop:${i}" list="crops" value="${esc(cropName(p.crop))}">`)}${field('area:' + i, t.area, p.area, `<input id="area:${i}" placeholder="${t.areaph}" value="${esc(areaName(p.area))}">`)}</div>${c.plots.length > 1 ? `<button data-do="delplot" data-i="${i}" class="noprint" style="margin-top:8px">${t.delplot}</button>` : ''}</div>`).join('')}
    <div class="row noprint"><button data-do="addplot">${t.addplot}</button></div>
    ${field('id', t.id, c.id, `<input id="id" value="${esc(c.id)}" autocomplete="off">`)}<p class="said">${t.idnote}</p></div>`;
  const photos = `<div class="card"><h2>${t.photos}</h2><div class="photos">${c.photos.map(p => `<figure><img src="${esc(p.src)}" alt="${t.photos}">${esc(when(p.t))}<br>${p.at ? `${t.place} ${esc(p.at)}` : t.noplace}</figure>`).join('')}</div><div class="row noprint"><button data-do="photo">${t.addphoto}</button><input id="file" type="file" accept="image/*" capture="environment" hidden></div></div>`;
  const text = letter(c, lang), isLetter = c.refused || (c.reported && Rules.advice(c, now()) === 'overdue');
  const talk = `<div class="card"><h2>${isLetter ? t.letter : t.script}</h2><pre id="script">${esc(text)}</pre><div class="row noprint"><a class="btn" href="tel:14447" style="text-decoration:none">📞 14447</a><button data-do="copy">${t.copy}</button><button data-do="aloud">${t.aloud}</button><button data-do="print">${t.print}</button></div>
    ${c.reported ? `<label for="ref">${t.ref}</label><input id="ref" value="${esc(c.ref || '')}">` : c.start ? `<button class="go noprint" data-do="mark" data-k="reported">${t.done1}</button>` : ''}</div>`;
  return `${clockBox()}<div class="grid"><div>${form}</div><div>${talk}${c.start ? `<div class="card"><h2>${t.after}</h2>${dates(c)}${c.reported && !c.refused ? `<button class="noprint" data-do="mark" data-k="refused">${t.refuse}</button>` : ''}</div>` : ''}${photos}</div></div>${intro}<p class="soft">${t.foot}</p><button class="noprint" data-do="del">${t.del}</button>`;
}
function dates(c, blank) {
  const t = T();
  if (blank) return `<table>${[['report', '72 ' + t.h, '21.5.4.1'], ['form', '7 ' + t.d, '21.5.5.1'], ['assessor', '48 ' + t.h, '21.5.7'], ['survey', '10 ' + t.d, '21.5.7'], ['pay', '15 ' + t.d, '21.5.8.4']].map(r => `<tr><td>${t.k[r[0]]}</td><td><b>${r[1]}</b></td><td class="said">${r[2]}</td></tr>`).join('')}</table>`;
  return `<table>${Rules.clocks(c).map(k => `<tr><td>${t.k[k.key]}<div class="said">${k.para}${k.key === 'pay' ? ' · ' + t.paynote : ''}${k.alt && !k.done ? '<br>' + t.two(esc(when(k.alt.due))) : ''}</div></td><td>${k.done ? `<span class="ok">✓ ${t.doneat}</span>${{ report: c.reported, form: c.formSent, assessor: c.assessor, survey: c.surveyed, pay: c.paid }[k.key] ? `<br>${esc(when({ report: c.reported, form: c.formSent, assessor: c.assessor, survey: c.surveyed, pay: c.paid }[k.key]))}` : ''}` : `${esc(when(k.due))}${k.due < now() ? `<br><span class="late">${t.lateby} ${span(now() - k.due)}</span>` : ''}${t.k2[k.key] ? `<br><button class="noprint" data-do="mark" data-k="${{ assessor: 'assessor', survey: 'surveyed', pay: 'paid', form: 'formSent' }[k.key]}">${t.k2[k.key]}</button>` : ''}`}</td></tr>`).join('')}</table>`;
}
function villageView() {
  const t = T(), rank = c => c.reported ? 9e15 + c.reported : c.start ? c.start : -1;
  return `<div class="card"><h2>${t.vh}</h2>${[...cases].sort((a, b) => rank(a) - rank(b)).map(c => { const l = c.start + 72 * Rules.H - now(), n = Rules.missing(c).length; return `<button class="item" data-do="open" data-key="${esc(c.key)}"><span><b>${esc(c.name || t.noname)}</b><br><span class="said">${esc([...new Set(c.plots.map(p => cropName(p.crop)).filter(Boolean))].join(', '))} ${c.peril ? '· ' + t.perils[c.peril] : ''} · ${t.missing(n)}</span></span><span class="${c.reported ? 'ok' : !c.start || l < 24 * Rules.H ? 'late' : ''}">${c.reported ? '✓' : !c.start ? '?' : l > 0 ? span(l) : t.lateby + ' ' + span(l)}</span></button>`; }).join('') || `<p>${t.empty}</p>`}
  <div class="row"><button data-do="sample">${t.sample}</button></div></div><p class="soft">${t.foot}</p>`;
}
function render() {
  const f = document.activeElement?.id, t = T(); document.documentElement.lang = lang;
  $('#lang').textContent = t.other; $('#village').textContent = t.list; $('#new').textContent = t.add;
  $('#app').innerHTML = view === 'village' ? villageView() : caseView();
  if (f) document.getElementById(f)?.focus({ preventScroll: true });
}

async function photo(file) {
  const c = cur, at = await new Promise(r => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => r(`${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`), () => r(''), { timeout: 8000, enableHighAccuracy: true }) : r(''));
  const img = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = img.width * k; cv.height = img.height * k; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  c.photos.push({ src: cv.toDataURL('image/jpeg', .6), t: file.lastModified || now(), at });
  if (!save()) { c.photos.pop(); alert(T().full); } render();
}
function mic() {
  if (rec) return rec.stop();
  const S = window.SpeechRecognition || window.webkitSpeechRecognition; if (!S) { status = T().micnet; return render(); }
  draft = $('#note').value; const before = draft ? draft + ' ' : ''; rec = new S(); rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'; rec.interimResults = true; rec.continuous = true; status = '…';
  rec.onresult = e => { draft = before + [...e.results].map(r => r[0].transcript.trim()).reduce((all, x) => (x.startsWith(all) ? x : all + ' ' + x), '')   /* Android repeats the whole sentence in each result */; $('#note') && ($('#note').value = draft); };
  rec.onerror = () => { status = T().micfail; }; rec.onend = () => { rec = null; if (status === '…') status = ''; draft.trim() && !status ? hear(draft) : render(); };
  rec.start(); render();
}
const act = {
  mic, read() { status = ''; hear($('#note').value); if (cur) scrollTo(0, 0); }, ex(d) { cur = null; hear(EXAMPLES[d.i]); scrollTo(0, 0); },
  addplot() { cur.plots.push({ survey: '', crop: '', area: '' }); cur.more = false; }, delplot(d) { cur.plots.splice(+d.i, 1); for (const k of Object.keys(cur.heard)) if (k.includes(':')) delete cur.heard[k]; },
  mark(d) { cur[d.k] = now(); if (d.k === 'surveyed' && !cur.assessor) cur.assessor = now(); }, photo() { $('#file').click(); return true; }, print() { print(); return true; },
  copy(d, b) { navigator.clipboard.writeText($('#script').textContent).then(() => b.textContent = T().copied, () => getSelection().selectAllChildren($('#script'))); return true; },
  aloud() { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance($('#script').textContent); u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'; u.rate = .9; speechSynthesis.speak(u); return true; },
  open(d) { cur = cases.find(c => c.key === d.key); view = 'case'; scrollTo(0, 0); }, del() { if (!confirm(T().sure)) return true; cases = cases.filter(c => c !== cur); cur = null; },
  sample() { [['उदाहरण 1 · Example 1', 'कल रात ओले गिरे, गेहूं, खसरा 142/3, ढाई एकड़'], ['उदाहरण 2 · Example 2', '3 din pehle khet mein paani bhar gaya, 2 bigha sarson'], ['उदाहरण 3 · Example 3', 'nilgai ne aaj chana kha liya']].forEach(([name, note]) => { const k = cur; cur = null; hear(note); cur.name = name; cur = k; }); view = 'village'; },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; if (act[b.dataset.do](b.dataset, b)) return; save(); if (b.dataset.do !== 'mic') render(); });
document.addEventListener('change', e => {
  const { id, value } = e.target; if (id === 'file') { if (e.target.files[0]) photo(e.target.files[0]).catch(() => alert(T().micfail)); return; }
  if (id === 'note') { draft = value; return; } if (!cur) return;
  const [k, i] = id.split(':'), v = value.trim();
  if (k === 'start') { const t = v ? +new Date(v) : null; cur.start = t && t <= now() ? t : null; } else if (i !== undefined) cur.plots[i][k] = k === 'crop' ? Object.keys(CROP_HI).find(c => c === v.toLowerCase() || CROP_HI[c] === v) || v : k === 'area' ? v.replace(/\S+/g, w => Object.keys(UNIT_HI).find(u => UNIT_HI[u] === w) || w) : v; else cur[k] = v || (k === 'peril' ? null : '');
  delete cur.heard[id]; save(); setTimeout(render);
});
$('#lang').onclick = () => { draft = $('#note')?.value || ''; lang = lang === 'hi' ? 'en' : 'hi'; save(); render(); };
$('#village').onclick = () => { view = 'village'; render(); };
$('#new').onclick = () => { cur = null; view = 'case'; draft = ''; render(); };
setInterval(() => { if (cur && view === 'case' && $('#clock')) $('#clock').outerHTML = clockBox(); }, 30000);
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
render();
