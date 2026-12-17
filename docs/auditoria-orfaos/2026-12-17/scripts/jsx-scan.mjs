import fs from "node:fs";
import path from "node:path";
const ROOT = process.env.REPO_ROOT ?? process.cwd();
function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}
const files = walk(path.join(ROOT, "src")).map((p) => path.relative(ROOT, p));
const isTest = (f) =>
  /(^|\/)(__tests__|tests|test)\//.test(f) || /\.(test|spec)\.[tj]sx?$/.test(f);
const prod = files.filter((f) => !isTest(f));
// all JSX tag usages across prod files
const jsxUse = new Map(); // name -> [files]
const txtOf = new Map();
for (const f of prod) {
  const t = fs.readFileSync(path.join(ROOT, f), "utf8");
  txtOf.set(f, t);
  for (const m of t.matchAll(/<([A-Z][A-Za-z0-9_]*)/g)) {
    if (!jsxUse.has(m[1])) jsxUse.set(m[1], new Set());
    jsxUse.get(m[1]).add(f);
  }
  // also React.createElement / element={X} / component={X} / lazy(() => import)
  for (const m of t.matchAll(
    /(?:element|component|as|icon|Icon)=\{([A-Z][A-Za-z0-9_]*)\}/g,
  )) {
    if (!jsxUse.has(m[1])) jsxUse.set(m[1], new Set());
    jsxUse.get(m[1]).add(f);
  }
}
const orphanComponents = [];
for (const f of prod) {
  if (!f.endsWith(".tsx")) continue;
  const t = txtOf.get(f);
  // exported component declarations
  const names = new Set();
  for (const m of t.matchAll(
    /export\s+(?:default\s+)?(?:function|const)\s+([A-Z][A-Za-z0-9_]*)/g,
  ))
    names.add(m[1]);
  for (const m of t.matchAll(/export\s+default\s+([A-Z][A-Za-z0-9_]*)\s*;/g))
    names.add(m[1]);
  for (const n of names) {
    const users = [...(jsxUse.get(n) || new Set())].filter((u) => u !== f);
    const selfUse = (jsxUse.get(n) || new Set()).has(f);
    if (users.length === 0) {
      orphanComponents.push({ file: f, name: n, self_only: selfUse });
    }
  }
}
console.log(
  "componentes exportados sem uso JSX fora do proprio arquivo:",
  orphanComponents.length,
);
for (const o of orphanComponents)
  console.log(
    `  ${o.file} :: ${o.name}${o.self_only ? " (usado so no proprio arquivo)" : " (NENHUM uso)"}`,
  );
