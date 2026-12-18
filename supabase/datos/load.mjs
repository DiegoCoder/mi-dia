import fs from "fs";
import { RECIPES } from "./recipes.mjs";
export const FOODS = fs.readFileSync(new URL("./foods.tsv", import.meta.url), "utf8").split("\n").filter(l => l && !l.startsWith("#")).map(l => { const [name, cat, kcal, p, c, g, unit, unit_g, tags] = l.split("\t"); return { name, cat, kcal: +kcal, p: +p, c: +c, g: +g, unit: unit || null, unit_g: unit_g ? +unit_g : null, tags: tags ? tags.split(",") : [] }; });
export const RECS = RECIPES.map(([name, slots, time_min, emoji, ings, method]) => ({ name, slots, time_min, emoji, photo_url: null, ingredients: ings.map(([food, g, role]) => ({ food, g, role })), method }));
