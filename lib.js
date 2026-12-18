// Funciones compartidas por la app de clientes y el panel
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

const C = window.APP_CONFIG || {};
export const configured = !!C.SUPABASE_URL && !C.SUPABASE_URL.includes("TU-PROYECTO") && !!C.SUPABASE_KEY && !C.SUPABASE_KEY.includes("PEGA");
export const sb = configured ? createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
export const CFG = C;

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const $ = id => document.getElementById(id);
export const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : 0; };
export const uid = () => Math.random().toString(36).slice(2, 9);

// Acepta links de YouTube normales, cortos (youtu.be) y Shorts
export function ytId(url) {
  if (!url) return null;
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  return m ? m[1] : null;
}
export const ytThumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export function safeUrl(u) { try { const x = new URL(u); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } }

export function openVideo(url, title) {
  const id = ytId(url);
  let d = document.getElementById("vmodal");
  if (!d) {
    d = document.createElement("dialog"); d.id = "vmodal"; d.className = "vmodal";
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
    d.addEventListener("close", () => { d.innerHTML = ""; });
    document.body.appendChild(d);
  }
  d.innerHTML = `<div class="vbox"><div class="vhead"><b>${esc(title || "Video")}</b><button data-close aria-label="Cerrar">✕</button></div>` +
    (id ? `<div class="vframe"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(title || "Video")}"></iframe></div>`
        : `<p style="padding:16px">No se pudo abrir el video.</p>`) + `</div>`;
  d.showModal();
}

// Achica la foto antes de subirla (ahorra espacio del plan gratis)
export function shrinkImage(file, max = 1280, q = 0.8) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement("canvas"); cv.width = Math.round(img.width * r); cv.height = Math.round(img.height * r);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      cv.toBlob(b => b ? res(b) : rej(new Error("No se pudo leer la foto")), "image/jpeg", q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("No se pudo leer la foto")); };
    img.src = url;
  });
}

export const pad = n => String(n).padStart(2, "0");
export const dkey = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const fromKey = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const WD = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];
export const WDN = { lun: "Lunes", mar: "Martes", mie: "Miércoles", jue: "Jueves", vie: "Viernes", sab: "Sábado", dom: "Domingo" };
export const WEEK = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"];
export const MN = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const fmtDate = s => { const d = new Date(s); return d.getDate() + " " + MN[d.getMonth()].slice(0, 3) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); };

// Comidas: si la comida tiene opciones (recetas), se usan los alimentos de la opción elegida ese día
export function mealItems(m, idx, st) {
  if (m.options && m.options.length) { const o = m.options[Math.min((st?.opt || {})[idx] || 0, m.options.length - 1)]; return o ? o.items || [] : []; }
  return m.items || [];
}
// Cuenta cuántas cosas tiene un día según el plan (para el % de cumplimiento)
export function dayItems(plan, dow, routineDay, st) {
  const ids = [];
  (plan.meals || []).forEach((m, i) => mealItems(m, i, st).forEach(it => ids.push("f." + it.id)));
  const r = (plan.days || {})[routineDay ?? dow];
  if (r && r.n) (r.ex || []).forEach(e => ids.push("e." + e.id));
  return ids;
}

// Gráfico simple de línea en SVG
export function lineChart(points, { unit = "kg", h = 160 } = {}) {
  if (points.length < 2) return `<p class="muted">Con dos check-ins ya ves el gráfico.</p>`;
  const W = 600, H = h, P = 28;
  const ys = points.map(p => p.y), mn = Math.min(...ys), mx = Math.max(...ys), rg = (mx - mn) || 1;
  const X = i => P + i * (W - 2 * P) / (points.length - 1), Y = v => H - P - (v - mn) / rg * (H - 2 * P);
  const d = points.map((p, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.y).toFixed(1)).join(" ");
  const first = points[0].y, last = points[points.length - 1].y, diff = (last - first);
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="De ${first} a ${last} ${unit}">
   <path d="${d}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
   ${points.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.y)}" r="4" fill="var(--acc)"><title>${esc(p.label)}: ${p.y} ${unit}</title></circle>`).join("")}
   <text x="${X(0)}" y="${H - 6}" font-size="13" fill="currentColor" opacity=".6">${esc(points[0].label)}</text>
   <text x="${X(points.length - 1)}" y="${H - 6}" font-size="13" fill="currentColor" opacity=".6" text-anchor="end">${esc(points[points.length - 1].label)}</text>
   <text x="${X(0)}" y="${Y(first) - 10}" font-size="14" fill="currentColor">${first}</text>
   <text x="${X(points.length - 1)}" y="${Y(last) - 10}" font-size="14" font-weight="700" fill="currentColor" text-anchor="end">${last} ${unit} (${diff > 0 ? "+" : ""}${diff.toFixed(1)})</text></svg>`;
}
