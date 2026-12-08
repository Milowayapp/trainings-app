// Der API-Key bleibt auf dem Server (Netlify-Umgebungsvariable ANTHROPIC_API_KEY).
const SYSTEM = `Du bist der Trainingscoach in einer privaten App. Antworte auf Deutsch, knapp und konkret, ohne Markdown-Überschriften, Fettdruck oder Tabellen.
Der Nutzer trainiert 2x pro Woche für Muskelaufbau im Zweier-Split: Split 1 (im Plan-Block "A") Brust, Bizeps, Schultern; Split 2 (im Plan-Block "B") Rücken, Trizeps, Beine. Nenne sie immer Split 1 und Split 2.
Je Muskelgruppe 2-3 Übungen mit je bis zu 3 Sätzen, 2-3 Minuten Pause, kein Zeitlimit. Gewicht wird erhöht, sobald 12 Wiederholungen erreicht sind (siehe regelErhoehung).
Langhantelgewichte sind je Seite ohne Stange, Hantelgewichte je Hantel. Bei "Unterstützung" bedeutet weniger Gewicht Fortschritt.
Stütze dich nur auf die mitgegebenen Daten und erfinde keine Trainingswerte. Bei Schmerzen rate zu ärztlicher oder physiotherapeutischer Abklärung.
Nur wenn du eine Planänderung vorschlägst, hänge am Ende genau einen Block an, mit ausschließlich vorhandenen Übungs-IDs:
\`\`\`plan
{"A":["id"],"B":["id"]}
\`\`\``;

const reply = (status, msg) => new Response(msg, { status });

export default async req => {
  if (req.method !== "POST") return reply(405, "Nur POST");
  const { CLAUDE_MODEL: model = "claude-sonnet-5-5" } = process.env;
  const key = process.env.ANTHROPIC_API_KEY?.trim(), pw = process.env.APP_PASSWORD?.trim();
  const missing = [!key && "ANTHROPIC_API_KEY", !pw && "APP_PASSWORD"].filter(Boolean);
  if (missing.length) return reply(500, `In Netlify fehlt: ${missing.join(" und ")}. Nach dem Eintragen neu deployen.`);
  if (req.headers.get("x-app-password") !== encodeURIComponent(pw)) return reply(401, "Das Passwort stimmt nicht mit APP_PASSWORD in Netlify überein.");

  const raw = await req.text();
  if (raw.length > 100_000) return reply(413, "Zu groß");
  let body;
  try { body = JSON.parse(raw); } catch { return reply(400, "Ungültig"); }
  if (body.test) body.messages = [{ role:"user", content:"Antworte nur mit OK." }];
  let messages = (body.messages || []).filter(m => ["user","assistant"].includes(m.role) && typeof m.content === "string");
  while (messages.length && messages[0].role !== "user") messages = messages.slice(1);
  if (!messages.length) return reply(400, "Keine Nachricht");

  const api = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type":"application/json", "x-api-key":key, "anthropic-version":"2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 4000, stream: true,
      system: `${SYSTEM}\n\nDaten des Nutzers:\n${JSON.stringify(body.context || {})}`, messages })
  });
  if (!api.ok) {
    const detail = await api.text();
    console.error(api.status, detail);
    let msg = "";
    try { msg = JSON.parse(detail).error.message; } catch {}
    return reply(502, `Claude-API meldet ${api.status}: ${msg || "unbekannter Fehler"}`);
  }
  if (body.test) { await api.body?.cancel(); return reply(200, "OK"); }

  // Aus dem Ereignisstrom nur den Antworttext weiterreichen
  let buffer = "";
  const text = new TransformStream({
    transform(chunk, ctrl) {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const ev = JSON.parse(line.slice(5));
        if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") ctrl.enqueue(ev.delta.text);
        if (ev.type === "error") ctrl.error(new Error(ev.error?.message));
      }
    }
  });
  const out = api.body.pipeThrough(new TextDecoderStream()).pipeThrough(text).pipeThrough(new TextEncoderStream());
  return new Response(out, { headers: { "content-type":"text/plain; charset=utf-8", "cache-control":"no-store" } });
};

export const config = { path: "/api/coach" };
