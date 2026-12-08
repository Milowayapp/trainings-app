import { SEED, SEED_DATE, DAYS } from "./seed.js";
import { nextWeight, due } from "./logic.js";

const KEY = "training-v1";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num = n => String(n).replace(".", ",");
const today = () => new Date().toLocaleDateString("sv-SE");
const dateDe = d => d.split("-").reverse().join(".");

function fresh() {
  const exercises = {}, plan = { A: [], B: [] };
  for (const [id,name,group,weight,min,max,step,type,video,inPlan] of SEED) {
    exercises[id] = { id,name,group,weight,min,max,step,type,video };
    if (inPlan) plan[DAYS.A.groups.includes(group) ? "A" : "B"].push(id);
  }
  return { v:1, media:2, exercises, plan, history:[], session:null, rule:"one", password:"", chat:[] };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
// Ältere Speicherstände auf die neue Übungsdatenbank umstellen, deine Werte bleiben erhalten
function migrate(d) {
  if (d.media === 2) return d;
  const base = fresh().exercises;
  for (const e of Object.values(d.exercises)) e.video = base[e.id]?.video ?? null;
  delete d.german; d.media = 2;
  return d;
}
function rename(d) {
  const e = d.exercises["curls-bank"];
  if (e?.name === "Bizeps auf Bank") e.name = "Schrägbank Curls (Bizeps auf Bank)";
  return d;
}
S = rename(migrate(S));
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { alert("Speichern fehlgeschlagen. Bitte sofort ein Backup exportieren."); }
}

let DB = [], view = { tab:"train" }, day = S.session?.day || (S.history.at(-1)?.date === today() ? S.history.at(-1).day : suggestDay()), busy = false, openEx = null, again = false, pwState = "", sorting = false;
fetch("exercises.json").then(r => r.json()).then(d => { DB = d; render(); }).catch(() => {});
const video = id => DB.find(e => e.id === id);
function suggestDay() { return S.history.at(-1)?.day === "A" ? "B" : "A"; }

const unit = e => ({ h:"kg je Hantel", l:"kg je Seite", a:"kg Unterstützung", z:"kg Zusatz" }[e.type] || "kg");
const reps = e => e.max == null ? "Wdh. offen" : e.min === e.max ? `${e.max} Wdh.` : `${e.min}–${e.max} Wdh.`;

/* ---------- Training ---------- */
function startSets(e) {
  // vorausgefüllt mit den Werten vom letzten Mal, sonst mit deinem Ausgangsstand
  const last = [...S.history].reverse().flatMap(h => h.items).find(i => i.id === e.id);
  const up = due(e, S.rule);
  const w = up ? Math.max(0, e.weight + (e.type === "a" ? -e.step : e.step)) : e.weight;
  return [0,1,2].map(i => ({ w, r: up ? 9 : last?.sets[i]?.w === w ? last.sets[i].r : e.min ?? 8, done:false }));
}
function ensureSession() {
  if (!S.session) S.session = { day, date: today(), sets: {} };
  return S.session;
}
const setsFor = id => S.session?.day === day && S.session.sets[id] || startSets(S.exercises[id]);

const lastEntry = id => { for (let i = S.history.length - 1; i >= 0; i--) { const it = S.history[i].items.find(x => x.id === id); if (it) return { date:S.history[i].date, ...it }; } };
const lastDay = k => [...S.history].reverse().find(h => h.day === k);
const standDate = id => lastEntry(id)?.date || S.exercises[id].date || (id.startsWith("eigen-") ? null : SEED_DATE);
const thumb = e => video(e.video) ? `<img class="thumb" src="img/${esc(e.video)}-0.jpg" alt="">` : `<span class="thumb"></span>`;

function dayTabs() {
  return `<div class="tabs">${Object.keys(DAYS).map(k => {
    const h = lastDay(k), done = h?.date === today();
    return `<button class="daytab ${k===day?"on":""}" data-act="day" data-id="${k}">
      <b>Split ${DAYS[k].no} ${done ? "✓" : ""}</b><small>${h ? (done ? "heute erledigt" : "zuletzt " + dateDe(h.date)) : "noch nicht trainiert"}</small></button>`;
  }).join("")}</div>`;
}
function doneView(h) {
  return `${dayTabs()}<section class="card hero"><div class="bigcheck">✓</div><h1>Split ${DAYS[day].no} erledigt</h1><p class="muted">${dateDe(h.date)}</p></section>
    <section class="card">${h.items.map(i => `<div class="line"><span class="tick on">✓</span><div><b>${esc(i.name)}</b>
      <p class="muted">${i.sets.map(s => `${num(s.w)} kg × ${s.r}`).join(" · ")}</p>
      ${i.up ? `<p class="good">Nächstes Mal: ${num(i.weight)} kg</p>` : ""}</div></div>`).join("")}</section>
    <button data-act="again">Nochmal trainieren</button>`;
}
function exCard(id) {
  const e = S.exercises[id], sets = setsFor(id), n = sets.filter(s => s.done).length, open = openEx === id, last = lastEntry(id), date = standDate(id);
  return `<section class="card ex ${n === sets.length ? "complete" : ""}">
    <button class="exhead" data-act="toggle" data-id="${esc(id)}" aria-expanded="${open}">${thumb(e)}
      <span class="grow"><b>${esc(e.name)}</b><small>${num(e.weight)} ${unit(e)} · ${reps(e)}${date ? " · " + dateDe(date) : ""}</small>
      ${due(e,S.rule) ? `<small class="good">${e.type==="a"?"Unterstützung senken":"Gewicht erhöhen"}</small>` : ""}</span>
      <span class="tick ${n === sets.length ? "on" : ""}">${n === sets.length ? "✓" : `${n}/${sets.length}`}</span></button>
    ${open ? `<div class="set headrow"><span>Satz</span><span>Letztes Mal</span><span>kg</span><span>Wdh.</span><span></span></div>
      ${sets.map((s,i) => `<div class="set ${s.done?"done":""}" data-id="${esc(id)}" data-i="${i}">
        <span>${i+1}</span>
        <span class="muted">${last?.sets[i] ? `${num(last.sets[i].w)} × ${last.sets[i].r}` : "–"}</span>
        <input inputmode="decimal" data-f="w" value="${num(s.w)}" aria-label="Gewicht Satz ${i+1}">
        <div class="step"><button data-act="minus" aria-label="weniger">−</button><b>${s.r}</b><button data-act="plus" aria-label="mehr">+</button></div>
        <button class="check" data-act="done" aria-label="Satz ${i+1} abhaken">✓</button></div>`).join("")}
      <div class="row actions"><button class="link" data-act="open" data-id="${esc(id)}">Ausführung und Verlauf</button>
      <button class="link muted" data-act="remove" data-id="${esc(id)}">Aus Plan entfernen</button></div>` : ""}
  </section>`;
}
function trainView() {
  const h = lastDay(day);
  if (h?.date === today() && !again && S.session?.day !== day) return doneView(h);
  const ids = S.plan[day];
  const complete = ids.filter(id => setsFor(id).every(s => s.done)).length;
  const groups = DAYS[day].groups;
  const rest = Object.values(S.exercises).filter(e => groups.includes(e.group) && !ids.includes(e.id));
  return `${dayTabs()}
    <div class="row"><h1>${DAYS[day].name}</h1></div>
    <div class="progress"><i style="width:${ids.length ? complete / ids.length * 100 : 0}%"></i></div>
    <p class="muted">${complete} von ${ids.length} Übungen fertig</p>
    <button data-act="sort">${sorting ? "✓ Reihenfolge fertig" : "↕ Reihenfolge ändern"}</button>
    ${sorting ? ids.map((id,i) => `<section class="card line"><b class="muted">${i+1}</b>${thumb(S.exercises[id])}<span class="grow">${esc(S.exercises[id].name)}<small>${S.exercises[id].group}</small></span>
        <button class="move" data-act="up" data-id="${esc(id)}" aria-label="${esc(S.exercises[id].name)} nach oben">↑</button>
        <button class="move" data-act="down" data-id="${esc(id)}" aria-label="${esc(S.exercises[id].name)} nach unten">↓</button></section>`).join("")
      : ids.map((id,i) => (S.exercises[id].group !== S.exercises[ids[i-1]]?.group ? `<h2>${S.exercises[id].group}</h2>` : "") + exCard(id)).join("")}
    <select id="add"><option value="">+ Übung aus deinem Bestand …</option>
    ${groups.map(g => `<optgroup label="${g}">${rest.filter(e=>e.group===g).map(e => `<option value="${esc(e.id)}">${esc(e.name)} (${num(e.weight)} kg)</option>`).join("")}</optgroup>`).join("")}</select>
    <button class="primary" data-act="finish">Training abschließen</button>`;
}

/* ---------- Werte ---------- */
function valuesView() {
  const groups = Object.values(DAYS).flatMap(d => d.groups);
  return `<h1>Meine Werte</h1>
    <section class="card"><h3>Letzte Trainings</h3>${S.history.length ? [...S.history].reverse().slice(0,6).map(h => `<div class="line"><span class="tick on">✓</span><span class="grow">Split ${DAYS[h.day].no} · ${DAYS[h.day].name}</span><span class="muted">${dateDe(h.date)}</span></div>`).join("") : `<p class="muted">Noch keins abgeschlossen.</p>`}</section>
    ${groups.map(g => `<h2>${g}</h2><section class="card">${Object.values(S.exercises).filter(e => e.group === g).map(e => { const d = standDate(e.id); return `<button class="value" data-act="open" data-id="${esc(e.id)}">
      <span class="grow">${esc(e.name)}<small>${d ? dateDe(d) : "neu"}${S.plan.A.includes(e.id) || S.plan.B.includes(e.id) ? " · im Plan" : ""}</small></span>
      <span class="num"><b>${num(e.weight)} kg</b><small>${reps(e)}${due(e,S.rule) ? " ↑" : ""}</small></span></button>`; }).join("")}</section>`).join("")}`;
}
function finish() {
  const ses = S.session;
  const items = ses ? Object.entries(ses.sets).filter(([,s]) => s.some(x => x.done)).map(([id,all]) => {
    const e = S.exercises[id], sets = all.filter(x => x.done).map(({w,r}) => ({w,r,done:true}));
    const n = nextWeight(e, sets, S.rule);
    const used = (e.type === "a" ? Math.min : Math.max)(...sets.map(s => s.w));
    const rr = sets.filter(s => s.w === used).map(s => s.r);
    e.weight = used; e.min = Math.min(...rr); e.max = Math.max(...rr); e.date = ses.date;
    return { id, name:e.name, sets: sets.map(({w,r}) => ({w,r})), weight:n.weight, up:n.up };
  }) : [];
  if (!items.length) return alert("Noch kein Satz abgehakt.");
  S.history.push({ date: ses.date, day: ses.day, items });
  S.session = null; day = ses.day; again = false; openEx = null; save();
  render(); scrollTo(0,0);
}

/* ---------- Übungen ---------- */
const media = v => v ? `<div class="anim"><img src="img/${esc(v.id)}-0.jpg" alt="${esc(v.n)}, Startposition"><img class="b" src="img/${esc(v.id)}-1.jpg" alt="${esc(v.n)}, Endposition"></div>` : `<p class="muted">Noch kein Bild zugeordnet.</p>`;
const info = v => `<section class="card"><h3>Ausführung</h3><ol>${v.s.map(x => `<li>${esc(x)}</li>`).join("")}</ol><h3>Darauf achten</h3><p>${esc(v.t)}</p></section>`;

function mineView(id) {
  const e = S.exercises[id], v = video(e.video);
  const hist = S.history.flatMap(h => h.items.filter(i => i.id === id).map(i => ({ date:h.date, ...i }))).reverse();
  return `<button class="link" data-act="back">← zurück</button><h1>${esc(e.name)}</h1>
    ${media(v)}
    <button data-act="assign" data-id="${esc(id)}">${v ? "Anderes Bild wählen" : "Bild zuordnen"}</button>
    <section class="card"><h3>Stand anpassen</h3>
      <label class="field">Gewicht (${unit(e)}) <input id="e-w" inputmode="decimal" value="${num(e.weight)}"></label>
      <label class="field">Steigerungsschritt (kg) <input id="e-s" inputmode="decimal" value="${num(e.step)}"></label>
      <button data-act="saveEx" data-id="${esc(id)}">Speichern</button></section>
    <section class="card"><h3>Verlauf</h3>${hist.length ? hist.map(h => `<p>${dateDe(h.date)}: ${h.sets.map(s => `${num(s.w)}×${s.r}`).join(", ")}</p>`).join("") : `<p class="muted">Erscheint nach dem ersten Training.</p>`}</section>
    ${v ? info(v) : ""}`;
}
let query = "", body = "Brust";
const GROUPS = ["Brust","Bizeps","Schultern","Rücken","Trizeps","Beine"];
function results() {
  const q = query.trim().toLowerCase();
  const hits = DB.filter(e => (q || body === "" || e.g === body) && (!q || `${e.n} ${e.id} ${e.g}`.toLowerCase().includes(q)));
  return hits.map(e => `<button class="item" data-act="db" data-id="${esc(e.id)}"><img src="img/${esc(e.id)}-0.jpg" alt="" loading="lazy"><span>${esc(e.n)}<small>${e.g}</small></span></button>`).join("") || `<p class="muted">Nichts gefunden.</p>`;
}
function dbView() {
  return `<h1>${view.assign ? "Bild wählen für " + esc(S.exercises[view.assign].name) : "Übungen"}</h1>
    <input id="q" placeholder="Suchen, z. B. Rudern" value="${esc(query)}">
    <div class="chips">${["",...GROUPS].map(g => `<button class="chip ${g===body?"on":""}" data-act="body" data-id="${g}">${g || "Alle"}</button>`).join("")}</div>
    <div id="res">${results()}</div>`;
}
function dbDetail(id) {
  const v = video(id);
  const groups = Object.values(DAYS).flatMap(d => d.groups);
  return `<button class="link" data-act="back">← zurück</button><h1>${esc(v.n)}</h1>${media(v)}
    <section class="card"><h3>In dein Training übernehmen</h3>
    <label class="field">Name <input id="n-name" value="${esc(v.n)}"></label>
    <label class="field">Gruppe <select id="n-group">${groups.map(g => `<option ${g===v.g?"selected":""}>${g}</option>`).join("")}</select></label>
    <label class="field">Art <select id="n-type"><option value="m">Maschine / Kabel</option><option value="h">Hanteln (je Hantel)</option><option value="l">Langhantel (je Seite)</option><option value="z">Zusatzgewicht</option><option value="a">Unterstützung</option></select></label>
    <label class="field">Startgewicht (kg) <input id="n-w" inputmode="decimal" value="10"></label>
    <button class="primary" data-act="adopt" data-id="${esc(id)}">Zum Plan hinzufügen</button></section>${info(v)}`;
}

/* ---------- Coach ---------- */
function proposal(text) {
  const m = text.match(/```plan\s*([\s\S]*?)```/);
  if (!m) return null;
  try {
    const p = JSON.parse(m[1]);
    const ok = k => Array.isArray(p[k]) && p[k].length && p[k].every(id => S.exercises[id]);
    return ok("A") && ok("B") ? p : null;
  } catch { return null; }
}
function coachView() {
  return `<h1>Coach</h1>
    ${S.chat.map((m,i) => {
      const p = m.role === "assistant" && proposal(m.content);
      return `<div class="card pre ${m.role}">${esc(m.content.replace(/```plan[\s\S]*?(```|$)/, "").trim())}${p ? `
        <h3>Vorgeschlagener Plan</h3>${["A","B"].map(k => `<p>Split ${DAYS[k].no}: ${p[k].map(id => esc(S.exercises[id].name)).join(", ")}</p>`).join("")}
        <button data-act="apply" data-id="${i}">Plan übernehmen</button>` : ""}</div>`;
    }).join("")}
    <div class="chips"><button data-act="ask" data-id="Analysiere meinen aktuellen Plan und optimiere ihn für Muskelaufbau.">Plan optimieren</button>
    <button data-act="ask" data-id="Werte mein letztes Training aus.">Letztes Training auswerten</button></div>
    <textarea id="msg" rows="3" placeholder="Frag deinen Coach"></textarea>
    <button class="primary" data-act="send">Senden</button>
    ${S.chat.length ? `<button class="link" data-act="clear">Verlauf löschen</button>` : ""}`;
}
async function callCoach(payload) {
  let res;
  try {
    res = await fetch("/api/coach", { method:"POST",
      headers:{ "content-type":"application/json", "x-app-password": encodeURIComponent(S.password.trim()) },
      body: JSON.stringify(payload) });
  } catch { throw new Error("Keine Internetverbindung."); }
  if (!res.ok) throw new Error((await res.text()).slice(0, 300) || `Fehler ${res.status}`);
  return res;
}
async function claude(messages, onText) {
  const context = { regelErhoehung: S.rule === "all" ? "alle 3 Sätze 12" : "ein Satz 12", plan: S.plan,
    uebungen: Object.values(S.exercises).map(({id,name,group,weight,min,max,type}) => ({id,name,group,weight,min,max,einheit:unit({type})})),
    letzteEinheiten: S.history.slice(-8) };
  const res = await callCoach({ context, messages });
  const reader = res.body.getReader(), dec = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream:true }); onText?.(text);
  }
  if (!text) throw new Error("Keine Antwort erhalten.");
  return text;
}
async function ask(q) {
  if (busy || !q.trim()) return;
  busy = true;
  S.chat.push({ role:"user", content:q.trim() });
  const history = S.chat.slice(-9);
  const answer = { role:"assistant", content:"…" };
  S.chat.push(answer); render();
  try {
    answer.content = await claude(history, t => { answer.content = t; if (view.tab === "coach") { const el = document.querySelectorAll(".assistant"); el[el.length-1].textContent = t; } });
    save();
  } catch (err) {
    S.chat.splice(-2); alert(err.message || "Keine Verbindung.");
  }
  busy = false; render();
}
async function testPassword() {
  S.password = $("#pw").value.trim(); save();
  if (!S.password) { pwState = "Bitte zuerst ein Passwort eingeben."; return render(); }
  pwState = "Prüfe …"; render();
  try { await callCoach({ test:true }); pwState = "✓ Gespeichert. Coach ist verbunden."; }
  catch (err) { pwState = err.message; }
  render();
}

/* ---------- Mehr ---------- */
function moreView() {
  return `<h1>Mehr</h1>
    <section class="card"><h3>Erhöhen, sobald</h3>
      <select id="rule"><option value="one" ${S.rule==="one"?"selected":""}>ein Satz 12 erreicht</option><option value="all" ${S.rule==="all"?"selected":""}>alle 3 Sätze 12 erreichen</option></select></section>
    <section class="card"><h3>Coach</h3><form id="pwform"><label class="field">App-Passwort (APP_PASSWORD aus Netlify)
      <input id="pw" type="password" autocomplete="current-password" value="${esc(S.password)}"></label>
      <label class="show"><input type="checkbox" id="showpw"> Passwort anzeigen</label>
      <button class="primary" type="submit">Speichern und testen</button></form>
      <p role="status" class="${pwState.startsWith("✓") ? "good" : "warn"}">${esc(pwState)}</p></section>
    <section class="card"><h3>Backup</h3><p class="muted">Deine Daten liegen nur auf diesem Handy.</p>
      <button data-act="export">Backup exportieren</button>
      <label class="field">Backup einspielen <input type="file" id="import" accept="application/json"></label></section>`;
}

/* ---------- Rahmen ---------- */
function render() {
  const t = view.tab;
  $("main").innerHTML = view.mine ? mineView(view.mine) : view.db ? dbDetail(view.db)
    : t === "train" ? trainView() : t === "values" ? valuesView() : t === "db" ? dbView() : t === "coach" ? coachView() : moreView();
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.id === t));
}
const parse = v => { const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };

function editSet(row, change) {
  const id = row.dataset.id, i = +row.dataset.i;
  if (S.session && S.session.day !== day) {
    if (Object.values(S.session.sets).flat().some(s => s.done) && !confirm(`Offenes Training von Split ${DAYS[S.session.day].no} verwerfen?`)) return;
    S.session = null;
  }
  const ses = ensureSession();
  const sets = ses.sets[id] ||= startSets(S.exercises[id]);
  change(sets[i], sets, i); save(); render();
}

document.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  const { act, id } = b.dataset, row = b.closest(".set");
  if (act === "tab") { view = { tab:id }; render(); scrollTo(0,0); }
  else if (act === "toggle") { openEx = openEx === id ? null : id; render(); }
  else if (act === "again") { again = true; render(); }
  else if (act === "sort") { sorting = !sorting; openEx = null; render(); }
  else if (act === "up" || act === "down") {
    const list = S.plan[day], i = list.indexOf(id), j = i + (act === "up" ? -1 : 1);
    if (j >= 0 && j < list.length) { [list[i], list[j]] = [list[j], list[i]]; save(); render(); }
  }
  else if (act === "body") { body = id; query = ""; render(); }
  else if (act === "day") { day = id; again = false; openEx = null; sorting = false; render(); }
  else if (act === "plus") editSet(row, s => s.r++);
  else if (act === "minus") editSet(row, s => s.r = Math.max(0, s.r - 1));
  else if (act === "done") editSet(row, s => s.done = !s.done);
  else if (act === "open") { view.mine = id; render(); scrollTo(0,0); }
  else if (act === "back") { delete view.mine; delete view.db; render(); }
  else if (act === "remove") { if (confirm("Aus dem Plan entfernen? Die Übung bleibt gespeichert.")) { S.plan[day] = S.plan[day].filter(x => x !== id); delete S.session?.sets[id]; save(); render(); } }
  else if (act === "finish") finish();
  else if (act === "assign") { view = { tab:"db", assign:id }; body = ""; query = ""; render(); }
  else if (act === "db") {
    if (view.assign) { const ex = view.assign; S.exercises[ex].video = id; save(); view = { tab:"train", mine:ex }; }
    else view.db = id;
    render(); scrollTo(0,0);
  }
  else if (act === "saveEx") {
    const w = parse($("#e-w").value), s = parse($("#e-s").value);
    if (w === null || !s) return alert("Bitte gültige Zahlen eingeben.");
    const e = S.exercises[id];
    if (w !== e.weight) { e.weight = w; e.min = e.max = null; }
    e.step = s; delete S.session?.sets[id]; save(); render();
  }
  else if (act === "adopt") {
    const w = parse($("#n-w").value), name = $("#n-name").value.trim(), group = $("#n-group").value, type = $("#n-type").value;
    if (w === null || !name) return alert("Name und gültiges Gewicht fehlen.");
    const key = "eigen-" + Date.now(), k = DAYS.A.groups.includes(group) ? "A" : "B";
    S.exercises[key] = { id:key, name, group, weight:w, min:null, max:null, step:{h:2,l:1.25,m:5,z:2.5,a:5}[type], type, video:id };
    S.plan[k].push(key); day = k; again = true; openEx = key; save(); view = { tab:"train" }; render(); scrollTo(0,0);
  }
  else if (act === "ask") ask(id);
  else if (act === "send") ask($("#msg").value);
  else if (act === "clear") { S.chat = []; save(); render(); }
  else if (act === "apply") { const p = proposal(S.chat[+id].content); if (p && confirm("Deinen Plan ersetzen?")) { S.plan = { A:p.A, B:p.B }; S.session = null; save(); view = { tab:"train" }; render(); } }
  else if (act === "export") {
    const { password, ...data } = S, a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type:"application/json" }));
    a.download = `training-backup-${today()}.json`; a.click(); URL.revokeObjectURL(a.href);
  }
});
document.addEventListener("input", ev => {
  if (ev.target.id === "q") { query = ev.target.value; $("#res").innerHTML = results(); }
  if (ev.target.id === "pw") { S.password = ev.target.value; pwState = ""; save(); }
});
document.addEventListener("change", async ev => {
  const t = ev.target;
  if (t.id === "add" && t.value) { S.plan[day].push(t.value); openEx = t.value; save(); render(); }
  else if (t.id === "showpw") $("#pw").type = t.checked ? "text" : "password";
  else if (t.id === "rule") { S.rule = t.value; save(); }
  else if (t.dataset.f === "w") {
    const w = parse(t.value);
    if (w === null) return render();
    // gilt auch für die folgenden, noch offenen Sätze
    editSet(t.closest(".set"), (s, all, i) => all.forEach((x, j) => { if (j === i || (j > i && !x.done)) x.w = w; }));
  }
  else if (t.id === "import" && t.files[0]) {
    try {
      const d = JSON.parse(await t.files[0].text());
      if (d.v !== 1 || !d.exercises || !d.plan?.A || !d.plan?.B || !Array.isArray(d.history)) throw 0;
      if (!confirm("Aktuelle Daten durch das Backup ersetzen?")) return;
      S = { ...fresh(), ...rename(migrate({ ...d, media:d.media })), password:S.password }; save(); render();
    } catch { alert("Das ist keine gültige Backup-Datei."); }
  }
});
document.addEventListener("submit", ev => { ev.preventDefault(); if (ev.target.id === "pwform") testPassword(); });
render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
navigator.storage?.persist?.();
