import fs from "fs";
import { FOODS, RECS } from "./load.mjs";
import { buildPlan, EXERCISE_NAMES } from "../../nutri.js";
const q = s => s == null ? "null" : "'" + String(s).replace(/'/g, "''") + "'";
const arr = a => "array[" + a.map(q).join(",") + "]::text[]";
const js = o => q(JSON.stringify(o)) + "::jsonb";
let out = fs.readFileSync(new URL("./02-head.sql", import.meta.url), "utf8");
out += "\n-- ---------- Base de alimentos (valores aproximados cada 100 g) ----------\ninsert into public.food_db (name, cat, kcal, p, c, g, unit, unit_g, tags) values\n" +
  FOODS.map(f => `(${q(f.name)},${q(f.cat)},${f.kcal},${f.p},${f.c},${f.g},${q(f.unit)},${f.unit_g ?? "null"},${arr(f.tags)})`).join(",\n") + "\non conflict (name) do nothing;\n";
out += "\n-- ---------- Recetario ----------\ninsert into public.recipes (name, slots, time_min, emoji, ingredients, method) values\n" +
  RECS.map(r => `(${q(r.name)},${arr(r.slots)},${r.time_min},${q(r.emoji)},${js(r.ingredients)},${js(r.method)})`).join(",\n") + "\non conflict (name) do nothing;\n";
out += "\n-- ---------- Ejercicios de las rutinas (pegales el link de tu video desde el panel) ----------\ninsert into public.exercises (name) values\n" + EXERCISE_NAMES.map(n => `(${q(n)})`).join(",\n") + "\non conflict (name) do nothing;\n";
// Plantillas por objetivo
const base = { actividad: "ligero", dieta: "omnivora", gusta: [], no_gusta: [], alergias: [], cocina: "normal", pasos: 8000 };
const T = [
  ["Pérdida de grasa · Hombre 85 kg · 4 días", { sexo: "h", edad: 30, altura: 178, peso: 85, dias: 4, objetivo: "perder_grasa", comidas: 4, nivel: "intermedio" }],
  ["Pérdida de grasa · Mujer 68 kg · 3 días", { sexo: "m", edad: 32, altura: 165, peso: 68, dias: 3, objetivo: "perder_grasa", comidas: 4, nivel: "principiante" }],
  ["Recomposición · Hombre 80 kg · 4 días", { sexo: "h", edad: 28, altura: 178, peso: 80, dias: 4, objetivo: "recomposicion", comidas: 4, nivel: "intermedio" }],
  ["Recomposición · Mujer 62 kg · 3 días", { sexo: "m", edad: 29, altura: 163, peso: 62, dias: 3, objetivo: "recomposicion", comidas: 4, nivel: "intermedio" }],
  ["Volumen · Hombre 72 kg · 5 días", { sexo: "h", edad: 24, altura: 176, peso: 72, dias: 5, objetivo: "volumen", comidas: 5, nivel: "intermedio", actividad: "moderado" }],
  ["Volumen · Mujer 56 kg · 4 días", { sexo: "m", edad: 25, altura: 162, peso: 56, dias: 4, objetivo: "volumen", comidas: 4, nivel: "intermedio" }],
  ["Volumen · Hombre principiante 65 kg · 3 días", { sexo: "h", edad: 20, altura: 175, peso: 65, dias: 3, objetivo: "volumen", comidas: 4, nivel: "principiante", actividad: "moderado" }],
  ["Pérdida de grasa vegetariana · Mujer 70 kg · 3 días", { sexo: "m", edad: 35, altura: 166, peso: 70, dias: 3, objetivo: "perder_grasa", comidas: 4, nivel: "principiante", dieta: "vegetariana" }],
];
out += "\n-- ---------- Plantillas por objetivo ----------\ndelete from public.templates where plan->>'seed' = '1';\ninsert into public.templates (name, plan) values\n" + T.map(([n, i]) => {
  const intake = { ...base, ...i }; const p = buildPlan(intake, FOODS, RECS); p.seed = "1";
  p.msg = ""; p.ref = `Calculada para: ${intake.sexo === "h" ? "hombre" : "mujer"}, ${intake.edad} años, ${intake.altura} cm, ${intake.peso} kg, ${intake.dias} días de entreno. Ajustá las porciones si tu cliente es distinto.`;
  return `(${q(n)},${js(p)})`; }).join(",\n") + ";\n";
fs.writeFileSync(new URL("../02-generador.sql", import.meta.url), out);
console.log("ok", (out.length / 1024).toFixed(0) + " KB");
