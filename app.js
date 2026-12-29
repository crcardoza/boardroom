const $ = (id) => document.getElementById(id);
const key = "boardroom";
const host = /(^|\.)carlosrcardoza\.uk$/.test(location.hostname);
function preference() {
  return host
    ? document.cookie.split("; ").includes("cc_lang=es")
    : localStorage.getItem("cc_lang") === "es";
}
let es = preference();
const t = (en, sp) => (es ? sp : en);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const money = (n) =>
  new Intl.NumberFormat(es ? "es-US" : "en-US", {
    style: "currency",
    currency: "USD",
  }).format(n / 100);
const btn = (action, label, value = "", alt = false) =>
  `<button type="button" data-action="${action}" data-id="${esc(value)}" class="${alt ? "alt" : ""}">${label}</button>`;
const notice = (text) => ($("notice").textContent = text);
function show() {
  document.documentElement.lang = es ? "es" : "en";
  $("lang").textContent = t("Español", "English");
  $("tag").textContent = t("Whiteboard", "Pizarra");
  $("intro").textContent = t(
    "Sketch together in a shared drawing room.",
    "Dibuja en equipo en una pizarra compartida.",
  );
  $("note").textContent = t(
    "Portfolio demo · Use fictional data only.",
    "Demo del portafolio · Usa solo datos ficticios.",
  );
  notice("");
  const drafts = [...document.querySelectorAll("input,select")]
    .filter((e) => e.id && e.type !== "file")
    .map((e) => [e.id, e.value]);
  render();
  for (const [id, value] of drafts) if ($(id)) $(id).value = value;
}
$("lang").onclick = () => {
  es = !es;
  const lang = t("en", "es");
  if (host)
    document.cookie =
      "cc_lang=" +
      lang +
      "; Domain=carlosrcardoza.uk; Path=/; Max-Age=31536000; Secure; SameSite=Lax";
  else localStorage.setItem("cc_lang", lang);
  show();
};
window.addEventListener("focus", () => {
  if (es !== preference()) {
    es = preference();
    show();
  }
});
function failure() {
  notice(
    t(
      "Could not complete this action. Check inputs or try again later.",
      "No se pudo completar la acción. Revisa los datos o vuelve a intentarlo.",
    ),
  );
}
$("stage").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  notice("");
  try {
    await action(b.dataset.action, b.dataset.id);
  } catch {
    failure();
  }
});
$("stage").addEventListener("submit", async (e) => {
  e.preventDefault();
  notice("");
  const b = e.target.querySelector("button:not([type=button])");
  if (b) b.disabled = true;
  try {
    await action(e.target.dataset.form, new FormData(e.target));
  } catch {
    failure();
  } finally {
    if (b) b.disabled = false;
  }
});
async function api(token, method = "GET", value, offset = 0) {
  const response = await fetch("events", {
    method,
    headers: { "X-Room": token, "X-Offset": String(offset) },
    body: JSON.stringify(value),
  });
  if (!response.ok) throw Error("Room unavailable");
  const body = await response.text();
  return body
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}
const room = /^#[a-f0-9-]{36}$/.test(location.hash)
  ? location.hash.slice(1)
  : crypto.randomUUID();
history.replaceState(null, "", "#" + room);
window.addEventListener("hashchange", () => location.reload());
const events = [];
let polling = false;
async function sync() {
  if (polling || document.hidden) return;
  polling = true;
  try {
    const batch = await api(room, "GET", undefined, events.length);
    if (batch.length) {
      events.push(...batch);
      paint();
    }
  } catch {
    failure();
  } finally {
    polling = false;
  }
}
async function send(row) {
  await api(room, "POST", row);
  await sync();
}
function controls() {
  return `<div class="line"><p>${t("Anyone with the link can contribute. Room lasts 30 min from first post.", "Quien tenga el enlace puede participar. Sala de 30 min desde el primer envío.")}</p>${btn("copy", t("Copy invite", "Copiar invitación"))}${btn("new", t("New room", "Nueva sala"), "", true)}</div>`;
}
async function invite(a) {
  if (a === "new") location.hash = crypto.randomUUID();
  if (a === "copy") {
    try {
      await navigator.clipboard.writeText(location.href);
      notice(t("Link copied", "Enlace copiado"));
    } catch {
      notice(location.href);
    }
  }
}
function bindDrawing(canvas, finish) {
  const ctx = canvas.getContext("2d");
  let points = [];
  function point(e) {
    const box = canvas.getBoundingClientRect();
    return [
      Math.round(((e.clientX - box.left) * canvas.width) / box.width),
      Math.round(((e.clientY - box.top) * canvas.height) / box.height),
    ];
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    points = [point(e)];
    stroke(ctx, points, color, size);
  };
  canvas.onpointermove = (e) => {
    if (!points.length || points.length >= 800) return;
    const next = point(e);
    stroke(ctx, [points.at(-1), next], color, size);
    points.push(next);
  };
  canvas.onlostpointercapture = () => {
    if (points.length) finish(points);
    points = [];
  };
}
function stroke(ctx, points, ink, width) {
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = width;
  ctx.strokeStyle = ink;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const pt of points) ctx.lineTo(...pt);
  ctx.stroke();
}
const colors = ["#142e45", "#159366", "#ca493f", "#3565d6"];
let color = colors[0],
  size = 5;
function render() {
  $("stage").innerHTML =
    controls() +
    `<section><div class="tools"><strong>${t("Ink color","Color de tinta")}</strong>${colors.map((c, i) => `<button data-action="color" data-id="${i}" style="background:${c}" aria-pressed="${color===c}" aria-label="${t(["Navy","Green","Red","Blue"][i],["Azul marino","Verde","Rojo","Azul"][i])}">${color === c ? "✓" : "●"}</button>`).join("")}${btn("undo", t("Undo", "Deshacer"), "", true)}${btn("png", t("Download PNG","Descargar PNG"))}<strong id="count"></strong></div><canvas width="1000" height="600" style="background-image:radial-gradient(#b8c8d1 1px,transparent 1px);background-size:20px 20px" id="canvas"></canvas></section>`;
  bindDrawing($("canvas"), (points) => send({ points, color }).catch(failure));
  paint();
}
function paint() {
  const lines = [];
  for (const e of events) {
    if (e?.undo) lines.pop();
    else if (
      colors.includes(e?.color) &&
      Array.isArray(e.points) &&
      e.points.length &&
      e.points.every(
        (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite),
      )
    )
      lines.push(e);
  }
  const ctx = $("canvas").getContext("2d");
  ctx.clearRect(0, 0, 1000, 600);
  for (const l of lines) stroke(ctx, l.points, l.color, size);
  $("count").textContent =
    lines.length + " " + t("stroke", "trazo") + (lines.length === 1 ? "" : "s");
}
function action(a, i) {
  if (a === "undo") return send({ undo: true });
  if (a === "color") {
    color = colors[i];
    return render();
  }
  if (a === "png") {
    const link = document.createElement("a");
    link.download = "board.png";
    link.href = $("canvas").toDataURL();
    return link.click();
  }
  return invite(a);
}
show();
sync();
setInterval(sync, 1600);
