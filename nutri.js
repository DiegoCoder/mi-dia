// Calculadora, generador de dietas y de rutinas.
// No depende del navegador: se usa en la app del cliente, en el panel y para armar las plantillas.

/* ======================= CALCULADORA ======================= */
export const ACTIVIDAD = {
  sedentario: { n: "Sedentario (oficina, casi no camino)", f: 1.2 },
  ligero: { n: "Algo activo (camino bastante)", f: 1.35 },
  moderado: { n: "Activo (trabajo de pie o caminando)", f: 1.5 },
  alto: { n: "Muy activo (trabajo físico pesado)", f: 1.65 }
};
export const OBJETIVO = {
  perder_grasa: { n: "Perder grasa", adj: -0.2, prot: 2.2 },
  recomposicion: { n: "Recomposición (bajar grasa y ganar músculo)", adj: -0.08, prot: 2.2 },
  volumen: { n: "Ganar músculo (volumen)", adj: 0.1, prot: 1.9 },
  mantener: { n: "Mantenerme", adj: 0, prot: 1.8 }
};

const r5 = x => Math.round(x / 5) * 5;

export function calcTargets(i) {
  const w = +i.peso, h = +i.altura, a = +i.edad, male = i.sexo !== "m";
  const bmr = 10 * w + 6.25 * h - 5 * a + (male ? 5 : -161);
  let f = (ACTIVIDAD[i.actividad] || ACTIVIDAD.ligero).f + 0.035 * Math.min(6, +i.dias || 0);
  if (+i.pasos >= 10000) f += 0.05;
  f = Math.min(f, 1.95);
  const tdee = bmr * f;
  const O = OBJETIVO[i.objetivo] || OBJETIVO.mantener;
  let adj = tdee * O.adj;
  if (adj < -750) adj = -750;
  const floor = male ? 1500 : 1200;
  let kcal = Math.max(floor, tdee + adj);
  kcal = Math.round(kcal / 10) * 10;
  // Peso de referencia: si hay mucho sobrepeso, la proteína se calcula sobre un peso ajustado
  const hm = h / 100, bmi = w / (hm * hm);
  const ref = bmi > 27 ? 25 * hm * hm + 0.25 * (w - 25 * hm * hm) : w;
  let p = Math.round(O.prot * ref);
  let g = Math.round(Math.max(0.8 * ref, kcal * 0.25 / 9));
  let c = Math.round((kcal - p * 4 - g * 9) / 4);
  if (c < 80) { g = Math.round(Math.max(0.6 * ref, kcal * 0.2 / 9)); c = Math.round((kcal - p * 4 - g * 9) / 4); }
  const notes = [];
  if (kcal === floor) notes.push("Llegamos al mínimo seguro de calorías. Conviene sumar movimiento en vez de comer menos.");
  if (bmi > 27) notes.push("La proteína está calculada sobre un peso ajustado.");
  return { kcal, p, c: Math.max(0, c), g, bmr: Math.round(bmr), tdee: Math.round(tdee), bmi: +bmi.toFixed(1), notes };
}

/* ======================= PREFERENCIAS ======================= */
// Etiquetas que excluye cada tipo de dieta / alergia
export const DIETAS = {
  omnivora: { n: "Como de todo", ex: [] },
  pescetariana: { n: "Sin carnes (sí pescado)", ex: ["carne", "pollo", "cerdo"] },
  vegetariana: { n: "Vegetariana", ex: ["carne", "pollo", "cerdo", "pescado", "marisco"] },
  vegana: { n: "Vegana", ex: ["carne", "pollo", "cerdo", "pescado", "marisco", "huevo", "lacteo"] }
};
export const ALERGIAS = {
  gluten: "Gluten (celiaquía)", lacteo: "Lácteos / lactosa", mani: "Maní", frutos_secos: "Frutos secos",
  marisco: "Mariscos", pescado: "Pescado", huevo: "Huevo", soja: "Soja"
};
// Alimentos que el cliente puede marcar como "me gusta" o "no me gusta"
export const GUSTOS = {
  pollo: { n: "Pollo", tag: "pollo" }, carne: { n: "Carne vacuna", tag: "carne" }, cerdo: { n: "Cerdo", tag: "cerdo" },
  pescado: { n: "Pescado", tag: "pescado" }, marisco: { n: "Mariscos", tag: "marisco" }, huevo: { n: "Huevo", tag: "huevo" },
  lacteo: { n: "Lácteos", tag: "lacteo" }, legumbres: { n: "Legumbres", re: /garbanzo|lenteja|poroto|hummus/i },
  tofu: { n: "Tofu / soja", re: /tofu|tempeh|edamame|soja texturizada/i }, arroz: { n: "Arroz", re: /arroz/i },
  pasta: { n: "Pastas", re: /fideo|cuscús/i }, papa: { n: "Papa", re: /^papa/i }, batata: { n: "Batata / calabaza", re: /batata|calabaza|zapallo/i },
  pan: { n: "Pan / wraps", re: /pan |pan$|wrap|tortilla|pita|muffin|bagel/i }, avena: { n: "Avena / cereales", re: /avena|granola|weet/i },
  palta: { n: "Palta", re: /palta/i }, frutas: { n: "Frutas", cat: "Frutas" }, champi: { n: "Champiñones", re: /champiñ/i },
  cebolla: { n: "Cebolla", re: /cebolla/i }, picante: { n: "Picante", re: /chili|curry/i }
};

function matches(key, ing, food, recipeName) {
  const G = GUSTOS[key]; if (!G) return false;
  if (G.tag) return (food?.tags || []).includes(G.tag);
  if (G.cat) return food?.cat === G.cat;
  if (G.re) return G.re.test(ing) || (key === "picante" && G.re.test(recipeName));
  return false;
}

/* ======================= GENERADOR DE DIETA ======================= */
export const SLOTS = {
  3: [["desayuno", "Desayuno", .30], ["almuerzo", "Almuerzo", .35], ["cena", "Cena", .35]],
  4: [["desayuno", "Desayuno", .25], ["almuerzo", "Almuerzo", .30], ["merienda", "Merienda", .15], ["cena", "Cena", .30]],
  5: [["desayuno", "Desayuno", .22], ["snack", "Media mañana", .10], ["almuerzo", "Almuerzo", .28], ["merienda", "Merienda", .12], ["cena", "Cena", .28]]
};
const COUNTABLE = /huevo|clara|rebanada|tortilla|wrap|galleta|bizcocho|pan$|pan |muffin|bagel|scoop|sobre|barra|botella|filete/i;

let _id = 0;
const nid = () => (Date.now().toString(36).slice(-4) + (++_id).toString(36) + Math.random().toString(36).slice(2, 5));

// foods: [{name, cat, kcal, p, c, g, unit, unit_g, tags[]}]   recipes: [{name, slots[], time_min, emoji, photo_url, ingredients:[{food,g,role}], method[]}]
export function recipeAllowed(r, intake, F) {
  const ex = new Set([...(DIETAS[intake.dieta] || DIETAS.omnivora).ex, ...(intake.alergias || [])]);
  const no = intake.no_gusta || [];
  for (const ing of r.ingredients) {
    const f = F[ing.food];
    const bad = (f?.tags || []).some(t => ex.has(t));
    const dis = no.some(k => matches(k, ing.food, f, r.name));
    if ((bad || dis) && ing.g > 0 && ing.role !== "x") return false;
    if (bad && ing.role === "x" && ing.g > 0 && (f?.tags || []).length) return false;
  }
  if (no.includes("picante") && GUSTOS.picante.re.test(r.name)) return false;
  return true;
}
function score(r, intake, F, used) {
  let s = Math.random() * 0.6;
  for (const ing of r.ingredients) if ((intake.gusta || []).some(k => matches(k, ing.food, F[ing.food], r.name))) s += 1;
  if (intake.cocina === "rapido") s += r.time_min <= 15 ? 1.5 : r.time_min > 25 ? -1.5 : 0;
  if (intake.cocina === "me_gusta") s += r.time_min >= 20 ? 0.5 : 0;
  if (used.has(r.name)) s -= 3;
  return s;
}
function macros(f, g) { return { p: f.p * g / 100, c: f.c * g / 100, g: f.g * g / 100, k: f.kcal * g / 100 }; }

// Ajusta los gramos de proteína, carbohidrato y grasa de la receta para acercarse a la meta de la comida
export function scaleRecipe(r, target, F, intake) {
  const no = intake?.no_gusta || [];
  const ings = r.ingredients.filter(i => !(i.role === "x" && no.some(k => matches(k, i.food, F[i.food], r.name))));
  const roles = ["p", "c", "g"], vec = { p: [0, 0, 0], c: [0, 0, 0], g: [0, 0, 0] }, fixed = [0, 0, 0];
  for (const i of ings) { const f = F[i.food]; if (!f || !i.g) continue; const m = macros(f, i.g), v = [m.p, m.c, m.g]; (i.role in vec ? vec[i.role] : fixed).forEach((_, k, a) => a[k] += v[k]); }
  const T = [target.p, target.c, target.g].map((t, k) => t - fixed[k]);
  const W = [1.6, 1, 1.4];
  const act = roles.filter(rl => vec[rl].some(x => x > 0.5));
  // mínimos cuadrados con pesos (sistema chico, se resuelve a mano)
  const n = act.length, A = [], b = [];
  for (let a = 0; a < n; a++) { A.push(new Array(n).fill(0)); b.push(0); }
  for (let k = 0; k < 3; k++) for (let a = 0; a < n; a++) { b[a] += W[k] * vec[act[a]][k] * T[k]; for (let c = 0; c < n; c++) A[a][c] += W[k] * vec[act[a]][k] * vec[act[c]][k]; }
  for (let a = 0; a < n; a++) A[a][a] += 1e-6 + 0.02 * A[a][a];
  const s = solve(A, b);
  const mult = { p: 1, c: 1, g: 1 };
  act.forEach((rl, a) => { mult[rl] = Math.min({ p: 2.2, c: 2.4, g: 2 }[rl], Math.max(rl === "g" ? 0.3 : 0.45, s[a] || 1)); });
  const items = [], tot = { p: 0, c: 0, g: 0, k: 0 };
  for (const i of ings) {
    const f = F[i.food];
    let g = i.role in mult ? i.g * mult[i.role] : i.g;
    let q;
    if (!i.g) { items.push({ n: i.food, q: "a gusto", seasoning: true }); continue; }
    if (f && f.unit_g && COUNTABLE.test(f.unit)) {
      const u = Math.max(1, Math.round(g / f.unit_g)); g = u * f.unit_g;
      q = `${u} ${u === 1 ? f.unit.replace(/^1 /, "") : plural(f.unit.replace(/^1 /, ""))} (${Math.round(g)} g)`;
    } else { g = g >= 20 ? r5(g) : Math.max(1, Math.round(g)); q = `${g} ${/leche|bebida|caldo|café|jugo/i.test(i.food) ? "ml" : "g"}`; }
    const m = f ? macros(f, g) : { p: 0, c: 0, g: 0, k: 0 };
    for (const x in tot) tot[x] += m[x];
    items.push({ id: nid(), n: i.food, q, gr: Math.round(g), p: +m.p.toFixed(1), c: +m.c.toFixed(1), g: +m.g.toFixed(1), k: Math.round(m.k), per100: f ? { p: f.p, c: f.c, g: f.g, k: f.kcal } : null });
  }
  return { items, tot: { p: Math.round(tot.p), c: Math.round(tot.c), g: Math.round(tot.g), k: Math.round(tot.k) } };
}
function plural(u) { return u.split(" ").map((w, i) => i === 0 ? (/[aeiou]$/.test(w) ? w + "s" : /z$/.test(w) ? w.slice(0, -1) + "ces" : w + "es") : w).join(" "); }
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let mx = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[mx][i])) mx = k;
    [M[i], M[mx]] = [M[mx], M[i]];
    if (Math.abs(M[i][i]) < 1e-9) continue;
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  return M.map((r, i) => Math.abs(r[i]) < 1e-9 ? 1 : r[n] / r[i]);
}

export function buildDiet(intake, targets, foods, recipes, nOptions = 3) {
  const F = Object.fromEntries(foods.map(f => [f.name, f]));
  const slots = SLOTS[intake.comidas] || SLOTS[4];
  const used = new Set(), meals = [];
  for (const [slot, label, share] of slots) {
    const tgt = { p: targets.p * share, c: targets.c * share, g: targets.g * share };
    const tk = tgt.p * 4 + tgt.c * 4 + tgt.g * 9;
    const pool = recipes.filter(r => (r.slots || []).includes(slot) && recipeAllowed(r, intake, F)).map(r => {
      const sc = scaleRecipe(r, tgt, F, intake);
      const err = Math.abs(sc.tot.p - tgt.p) / Math.max(10, tgt.p) + Math.abs(sc.tot.k - tk) / tk;
      return { r, sc, s: score(r, intake, F, used) - 5 * err };
    }).sort((a, b) => b.s - a.s);
    const options = [];
    for (const { r, sc } of pool.slice(0, nOptions)) {
      used.add(r.name);
      options.push({ id: nid(), n: r.name, emoji: r.emoji || "🍽️", photo: r.photo_url || "", time: r.time_min, method: r.method || [], items: sc.items.filter(x => !x.seasoning), extras: sc.items.filter(x => x.seasoning).map(x => x.n), tot: sc.tot });
    }
    meals.push({ n: label, slot, options, items: [] });
  }
  return meals;
}

/* ======================= RUTINAS ======================= */
const EX = {
  sentadilla: "Sentadilla", prensa: "Prensa", rdl: "Peso muerto rumano", hip: "Hip thrust", zancada: "Zancadas con mancuernas",
  extcuad: "Extensión de cuádriceps", femoral: "Curl femoral", gemelo: "Gemelos en máquina", hack: "Sentadilla hack",
  banca: "Press banca", inclinado: "Press inclinado con mancuernas", pressmaq: "Press de pecho en máquina", cruces: "Cruces en polea",
  militar: "Press militar con mancuernas", lateral: "Elevaciones laterales", posterior: "Vuelos posteriores en peck deck",
  jalon: "Jalón al pecho", remo: "Remo con barra", remomaq: "Remo sentado en polea", remo1: "Remo con mancuerna a una mano",
  dominada: "Dominadas (o asistidas)", pullover: "Pullover en polea",
  curl: "Curl de bíceps con mancuernas", martillo: "Curl martillo", triceps: "Extensión de tríceps en polea", frances: "Press francés",
  fondos: "Fondos en paralelas (o asistidos)", plancha: "Plancha", crunch: "Crunch en polea", elevpiernas: "Elevación de piernas colgado", rueda: "Rueda abdominal"
};
export const EXERCISE_NAMES = Object.values(EX);

const DAYS_FOR = { 2: ["lun", "jue"], 3: ["lun", "mie", "vie"], 4: ["lun", "mar", "jue", "vie"], 5: ["lun", "mar", "mie", "vie", "sab"], 6: ["lun", "mar", "mie", "jue", "vie", "sab"] };

function sets(level, kind) {
  const s = level === "principiante" ? 3 : level === "avanzado" ? 4 : 3;
  const rir = level === "principiante" ? "RIR 2-3" : level === "avanzado" ? "RIR 0-1" : "RIR 1-2";
  if (kind === "comp") return `${s} × ${level === "principiante" ? "8-12" : "6-10"} · ${rir}`;
  if (kind === "core") return `3 × 10-15`;
  return `${s} × 10-15 · ${rir}`;
}
export function buildRoutine(intake) {
  const d = Math.min(6, Math.max(2, +intake.dias || 3)), L = intake.nivel || "intermedio";
  const e = (k, kind = "acc") => ({ id: nid(), n: EX[k], s: sets(L, kind), video: "" });
  const FB = {
    A: { n: "Full body A", ex: [e("sentadilla", "comp"), e("banca", "comp"), e("remomaq", "comp"), e("rdl"), e("lateral"), e("curl"), e("plancha", "core")] },
    B: { n: "Full body B", ex: [e("prensa", "comp"), e("militar", "comp"), e("jalon", "comp"), e("hip"), e("inclinado"), e("triceps"), e("crunch", "core")] },
    C: { n: "Full body C", ex: [e("hack", "comp"), e("inclinado", "comp"), e("remo1", "comp"), e("femoral"), e("lateral"), e("martillo"), e("rueda", "core")] }
  };
  const UL = {
    T1: { n: "Torso A", ex: [e("banca", "comp"), e("remo", "comp"), e("militar"), e("jalon"), e("lateral"), e("curl"), e("triceps")] },
    P1: { n: "Pierna A", ex: [e("sentadilla", "comp"), e("rdl", "comp"), e("prensa"), e("femoral"), e("gemelo"), e("crunch", "core")] },
    T2: { n: "Torso B", ex: [e("inclinado", "comp"), e("dominada", "comp"), e("pressmaq"), e("remomaq"), e("posterior"), e("martillo"), e("frances")] },
    P2: { n: "Pierna B", ex: [e("hack", "comp"), e("hip", "comp"), e("zancada"), e("extcuad"), e("femoral"), e("elevpiernas", "core")] }
  };
  const PPL = {
    E1: { n: "Empuje (pecho, hombro, tríceps)", ex: [e("banca", "comp"), e("militar", "comp"), e("inclinado"), e("cruces"), e("lateral"), e("triceps")] },
    T1: { n: "Tirón (espalda, bíceps)", ex: [e("dominada", "comp"), e("remo", "comp"), e("remomaq"), e("pullover"), e("posterior"), e("curl")] },
    P1: { n: "Pierna", ex: [e("sentadilla", "comp"), e("rdl", "comp"), e("prensa"), e("femoral"), e("gemelo"), e("crunch", "core")] },
    E2: { n: "Empuje B", ex: [e("inclinado", "comp"), e("pressmaq", "comp"), e("fondos"), e("lateral"), e("frances"), e("triceps")] },
    T2: { n: "Tirón B", ex: [e("jalon", "comp"), e("remo1", "comp"), e("remomaq"), e("posterior"), e("martillo"), e("curl")] },
    P2: { n: "Pierna B", ex: [e("hack", "comp"), e("hip", "comp"), e("zancada"), e("extcuad"), e("femoral"), e("elevpiernas", "core")] }
  };
  const seq = { 2: [FB.A, FB.B], 3: [FB.A, FB.B, FB.C], 4: [UL.T1, UL.P1, UL.T2, UL.P2], 5: [UL.T1, UL.P1, PPL.E1, PPL.T1, UL.P2], 6: [PPL.E1, PPL.T1, PPL.P1, PPL.E2, PPL.T2, PPL.P2] }[d];
  const days = {}; for (const k of ["lun", "mar", "mie", "jue", "vie", "sab", "dom"]) days[k] = { n: "", ex: [] };
  DAYS_FOR[d].forEach((k, i) => { const t = seq[i]; days[k] = { n: t.n, note: "Entrada en calor: 5-10 min de movilidad y 2 series de aproximación en el primer ejercicio.", ex: t.ex.map(x => ({ ...x, id: nid() })) }; });
  return days;
}

/* ======================= PLAN COMPLETO ======================= */
export function buildPlan(intake, foods, recipes) {
  const t = calcTargets(intake);
  const meals = buildDiet(intake, t, foods, recipes);
  const sum = meals.reduce((a, m) => { const o = m.options[0]; if (o) for (const x in a) a[x] += o.tot[x]; return a; }, { p: 0, c: 0, g: 0, k: 0 });
  return {
    goal: { p: t.p, c: t.c, g: t.g, k: t.kcal },
    calc: { ...t, opt1: sum, fecha: new Date().toISOString().slice(0, 10) },
    meals,
    days: buildRoutine(intake),
    steps: { train: intake.objetivo === "perder_grasa" ? 9000 : 8000, rest: intake.objetivo === "perder_grasa" ? 11000 : 10000 },
    generated: true
  };
}
