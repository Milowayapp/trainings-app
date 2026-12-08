import { SEED, DAYS } from "./seed.js";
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
  return { v:1, exercises, plan, history:[], session:null, rule:"one", password:"", chat:[], german:{} };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { alert("Speichern fehlgeschlagen. Bitte sofort ein Backup exportieren."); }
}

let DB = [], view = { tab:"train" }, day = S.session?.day || suggestDay(), busy = false;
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

function trainView() {
  const cards = S.plan[day].map(id => {
    const e = S.exercises[id], sets = setsFor(id);
    return `<section class="card">
      <div class="row"><button class="link title" data-act="open" data-id="${esc(id)}">${esc(e.name)}</button>
      <button class="icon" data-act="remove" data-id="${esc(id)}" aria-label="Aus Plan entfernen">✕</button></div>
      <p class="muted">Stand: ${num(e.weight)} ${unit(e)} · ${reps(e)}</p>
      ${due(e,S.rule) ? `<p class="good">12 erreicht: ${e.type==="a"?"Unterstützung senken":"Gewicht erhöhen"}</p>` : ""}
      ${sets.map((s,i) => `<div class="set ${s.done?"done":""}" data-id="${esc(id)}" data-i="${i}">
        <span>${i+1}</span>
        <label><input inputmode="decimal" data-f="w" value="${num(s.w)}" aria-label="Gewicht Satz ${i+1}"> kg</label>
        <div class="step"><button data-act="minus" aria-label="weniger">−</button><b>${s.r}</b><button data-act="plus" aria-label="mehr">+</button></div>
        <button class="check" data-act="done" aria-label="Satz ${i+1} abhaken">✓</button></div>`).join("")}
    </section>`;
  }).join("");
  const groups = DAYS[day].groups;
  const rest = Object.values(S.exercises).filter(e => groups.includes(e.group) && !S.plan[day].includes(e.id));
  return `<div class="tabs">${Object.keys(DAYS).map(k => `<button class="${k===day?"on":""}" data-act="day" data-id="${k}">Tag ${k}</button>`).join("")}</div>
    <h1>${DAYS[day].name}</h1>${cards}
    <select id="add"><option value="">Übung aus deinem Bestand hinzufügen …</option>
    ${groups.map(g => `<optgroup label="${g}">${rest.filter(e=>e.group===g).map(e => `<option value="${esc(e.id)}">${esc(e.name)} (${num(e.weight)} kg)</option>`).join("")}</optgroup>`).join("")}</select>
    <button class="primary" data-act="finish">Training abschließen</button>`;
}
function finish() {
  const ses = S.session;
  const items = ses ? Object.entries(ses.sets).filter(([,s]) => s.some(x => x.done)).map(([id,all]) => {
    const e = S.exercises[id], sets = all.filter(x => x.done).map(({w,r}) => ({w,r,done:true}));
    const n = nextWeight(e, sets, S.rule);
    const used = (e.type === "a" ? Math.min : Math.max)(...sets.map(s => s.w));
    const rr = sets.filter(s => s.w === used).map(s => s.r);
    e.weight = used; e.min = Math.min(...rr); e.max = Math.max(...rr);
    return { id, name:e.name, sets: sets.map(({w,r}) => ({w,r})), weight:n.weight, up:n.up };
  }) : [];
  if (!items.length) return alert("Noch kein Satz abgehakt.");
  S.history.push({ date: ses.date, day: ses.day, items });
  S.session = null; day = suggestDay(); save();
  const ups = items.filter(i => i.up);
  alert(ups.length ? "Gespeichert. Nächstes Mal:\n" + ups.map(i => `${i.name}: ${num(i.weight)} kg`).join("\n") : "Gespeichert. Stark!");
  render();
}

/* ---------- Übungen ---------- */
const media = v => v ? `<video src="${esc(v.v)}" poster="${esc(v.p)}" autoplay loop muted playsinline controls></video>` : `<p class="muted">Noch kein Video zugeordnet.</p>`;
const list = (title, arr) => `<h3>${title}</h3><ul>${arr.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
const info = v => `${S.german[v.id]
    ? `<div class="card pre">${esc(S.german[v.id])}</div>`
    : `<button data-act="german" data-id="${esc(v.id)}">Auf Deutsch erklären (Claude)</button>`}
  ${list("Ausführung", v.s)}${list("Darauf achten", v.c)}${list("Häufige Fehler", v.m)}`;

function mineView(id) {
  const e = S.exercises[id], v = video(e.video);
  const hist = S.history.flatMap(h => h.items.filter(i => i.id === id).map(i => ({ date:h.date, ...i }))).reverse();
  return `<button class="link" data-act="back">← zurück</button><h1>${esc(e.name)}</h1>
    ${media(v)}
    <button data-act="assign" data-id="${esc(id)}">${v ? "Anderes Video wählen" : "Video zuordnen"}</button>
    <section class="card"><h3>Stand anpassen</h3>
      <label class="field">Gewicht (${unit(e)}) <input id="e-w" inputmode="decimal" value="${num(e.weight)}"></label>
      <label class="field">Steigerungsschritt (kg) <input id="e-s" inputmode="decimal" value="${num(e.step)}"></label>
      <button data-act="saveEx" data-id="${esc(id)}">Speichern</button></section>
    <section class="card"><h3>Verlauf</h3>${hist.length ? hist.map(h => `<p>${dateDe(h.date)}: ${h.sets.map(s => `${num(s.w)}×${s.r}`).join(", ")}</p>`).join("") : `<p class="muted">Erscheint nach dem ersten Training.</p>`}</section>
    ${v ? info(v) : ""}`;
}
const BODY = { chest:"Brust", back:"Rücken", shoulders:"Schultern", "upper arms":"Arme", "upper legs":"Beine", waist:"Bauch", "lower legs":"Waden", "lower arms":"Unterarme", hips:"Hüfte", cardio:"Cardio" };
let query = "", body = "chest";
function results() {
  const q = query.trim().toLowerCase();
  const hits = DB.filter(e => (body === "" || e.b === body) && (!q || `${e.n} ${e.e}`.toLowerCase().includes(q)));
  return hits.map(e => `<button class="item" data-act="db" data-id="${esc(e.id)}"><img src="${esc(e.p)}" alt="" loading="lazy"><span>${esc(e.n)}</span></button>`).join("") || `<p class="muted">Nichts gefunden.</p>`;
}
function dbView() {
  return `<h1>${view.assign ? "Video wählen für " + esc(S.exercises[view.assign].name) : "Übungsdatenbank"}</h1>
    <input id="q" placeholder="Suchen, englisch: curl, row, press" value="${esc(query)}">
    <select id="body"><option value="">Alle Körperteile</option>${Object.entries(BODY).map(([k,v]) => `<option value="${k}" ${k===body?"selected":""}>${v}</option>`).join("")}</select>
    <div id="res">${results()}</div>`;
}
function dbDetail(id) {
  const v = video(id);
  const groups = Object.values(DAYS).flatMap(d => d.groups);
  return `<button class="link" data-act="back">← zurück</button><h1>${esc(v.n)}</h1>${media(v)}
    <section class="card"><h3>In dein Training übernehmen</h3>
    <label class="field">Name <input id="n-name" value="${esc(v.n)}"></label>
    <label class="field">Gruppe <select id="n-group">${groups.map(g => `<option>${g}</option>`).join("")}</select></label>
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
        <h3>Vorgeschlagener Plan</h3>${["A","B"].map(k => `<p>Tag ${k}: ${p[k].map(id => esc(S.exercises[id].name)).join(", ")}</p>`).join("")}
        <button data-act="apply" data-id="${i}">Plan übernehmen</button>` : ""}</div>`;
    }).join("")}
    <div class="chips"><button data-act="ask" data-id="Analysiere meinen aktuellen Plan und optimiere ihn für Muskelaufbau.">Plan optimieren</button>
    <button data-act="ask" data-id="Werte mein letztes Training aus.">Letztes Training auswerten</button></div>
    <textarea id="msg" rows="3" placeholder="Frag deinen Coach"></textarea>
    <button class="primary" data-act="send">Senden</button>
    ${S.chat.length ? `<button class="link" data-act="clear">Verlauf löschen</button>` : ""}`;
}
async function claude(messages, onText) {
  const context = { regelErhoehung: S.rule === "all" ? "alle 3 Sätze 12" : "ein Satz 12", plan: S.plan,
    uebungen: Object.values(S.exercises).map(({id,name,group,weight,min,max,type}) => ({id,name,group,weight,min,max,einheit:unit({type})})),
    letzteEinheiten: S.history.slice(-8) };
  const res = await fetch("/api/coach", { method:"POST",
    headers:{ "content-type":"application/json", "x-app-password": encodeURIComponent(S.password) },
    body: JSON.stringify({ context, messages }) });
  if (!res.ok) throw new Error(res.status === 401 ? "App-Passwort falsch oder nicht gesetzt (unter Mehr)." : `Coach nicht erreichbar (${res.status}).`);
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
async function german(id, btn) {
  const v = video(id);
  btn.disabled = true; btn.textContent = "Claude schreibt …";
  try {
    S.german[id] = await claude([{ role:"user", content:`Erkläre die Ausführung der Übung "${v.n}" kurz auf Deutsch, ohne Markdown: Schritte, worauf achten, häufige Fehler. Grundlage: ${JSON.stringify({s:v.s,c:v.c,m:v.m})}` }]);
    save(); render();
  } catch (err) { alert(err.message); btn.disabled = false; btn.textContent = "Auf Deutsch erklären (Claude)"; }
}

/* ---------- Mehr ---------- */
function moreView() {
  return `<h1>Mehr</h1>
    <section class="card"><h3>Erhöhen, sobald</h3>
      <select id="rule"><option value="one" ${S.rule==="one"?"selected":""}>ein Satz 12 erreicht</option><option value="all" ${S.rule==="all"?"selected":""}>alle 3 Sätze 12 erreichen</option></select></section>
    <section class="card"><h3>Coach</h3><label class="field">App-Passwort <input id="pw" type="password" value="${esc(S.password)}"></label></section>
    <section class="card"><h3>Backup</h3><p class="muted">Deine Daten liegen nur auf diesem Handy.</p>
      <button data-act="export">Backup exportieren</button>
      <label class="field">Backup einspielen <input type="file" id="import" accept="application/json"></label></section>`;
}

/* ---------- Rahmen ---------- */
function render() {
  const t = view.tab;
  $("main").innerHTML = view.mine ? mineView(view.mine) : view.db ? dbDetail(view.db)
    : t === "train" ? trainView() : t === "db" ? dbView() : t === "coach" ? coachView() : moreView();
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.id === t));
}
const parse = v => { const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };

function editSet(row, change) {
  const id = row.dataset.id, i = +row.dataset.i;
  if (S.session && S.session.day !== day) {
    if (Object.values(S.session.sets).flat().some(s => s.done) && !confirm(`Offenes Training von Tag ${S.session.day} verwerfen?`)) return;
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
  else if (act === "day") { day = id; render(); }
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
    S.plan[k].push(key); day = k; save(); view = { tab:"train" }; render(); scrollTo(0,0);
  }
  else if (act === "german") german(id, b);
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
  if (ev.target.id === "pw") { S.password = ev.target.value; save(); }
});
document.addEventListener("change", async ev => {
  const t = ev.target;
  if (t.id === "add" && t.value) { S.plan[day].push(t.value); save(); render(); }
  else if (t.id === "body") { body = t.value; $("#res").innerHTML = results(); }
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
      S = { ...fresh(), ...d, password:S.password }; save(); render();
    } catch { alert("Das ist keine gültige Backup-Datei."); }
  }
});
render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
navigator.storage?.persist?.();
