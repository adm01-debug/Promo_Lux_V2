import fs from "node:fs";
import path from "node:path";

const ROOT = process.env.REPO_ROOT ?? process.cwd();
const SRC = path.join(ROOT, "src");
const EXTS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (EXTS.includes(path.extname(e.name))) out.push(p);
  }
  return out;
}

const all = walk(SRC)
  .map((p) => path.relative(ROOT, p))
  .sort();

const isTest = (f) =>
  /(^|\/)(__tests__|tests|test)\//.test(f) ||
  /\.(test|spec)\.[tj]sx?$/.test(f) ||
  /(^|\/)setupTests?\./.test(f);
const isStory = (f) => /\.stories\.[tj]sx?$/.test(f);
const isDecl = (f) => f.endsWith(".d.ts");

// ---- parse specifiers ----
const SPEC_RE = [
  /\bimport\s+[^'"();]*?from\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bexport\s+[^'"();]*?from\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\bvi\.mock\s*\(\s*['"]([^'"]+)['"]/g,
  /\bjest\.mock\s*\(\s*['"]([^'"]+)['"]/g,
];
// re-export edges (barrel) tracked separately
const REEXPORT_RE =
  /\bexport\s+(?:\*|\{[^}]*\})\s*(?:as\s+\w+\s*)?from\s*['"]([^'"]+)['"]/g;

function resolve(spec, fromFile) {
  let base;
  if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith("./") || spec.startsWith("../"))
    base = path.resolve(path.dirname(path.join(ROOT, fromFile)), spec);
  else if (spec.startsWith("/src/")) base = path.join(ROOT, spec.slice(1));
  else return null; // bare package
  const cands = [];
  if (path.extname(base) && EXTS.includes(path.extname(base))) cands.push(base);
  // allowImportingTsExtensions: .js -> .ts
  if (base.endsWith(".js"))
    cands.push(base.slice(0, -3) + ".ts", base.slice(0, -3) + ".tsx");
  for (const e of EXTS) cands.push(base + e);
  for (const e of EXTS) cands.push(path.join(base, "index" + e));
  for (const c of cands) {
    if (fs.existsSync(c) && fs.statSync(c).isFile())
      return path.relative(ROOT, c);
  }
  return null;
}

const edges = new Map(); // file -> Set(file)  (all import kinds)
const reexportEdges = new Map(); // barrel -> Set(file)
const unresolved = [];
const srcSet = new Set(all);

function stripComments(s) {
  return s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

const fileText = new Map();
for (const f of all) {
  const raw = fs.readFileSync(path.join(ROOT, f), "utf8");
  fileText.set(f, raw);
  const txt = stripComments(raw);
  const set = new Set();
  for (const re of SPEC_RE) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(txt))) {
      const r = resolve(m[1], f);
      if (r) set.add(r);
      else if (m[1].startsWith("@/") || m[1].startsWith("."))
        unresolved.push([f, m[1]]);
    }
  }
  edges.set(f, set);
  const rx = new Set();
  REEXPORT_RE.lastIndex = 0;
  let m2;
  while ((m2 = REEXPORT_RE.exec(txt))) {
    const r = resolve(m2[1], f);
    if (r) rx.add(r);
  }
  reexportEdges.set(f, rx);
}

// ---- entries ----
const entries = new Set();
// index.html scripts
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
for (const m of html.matchAll(/src="(\/src\/[^"]+)"/g)) {
  const r = resolve(m[1], "index.html");
  if (r) entries.add(r);
}
// extra: files referenced by non-src configs (vite, tailwind, playwright, scripts)
const configFiles = fs
  .readdirSync(ROOT)
  .filter((f) => /\.(ts|js|mjs|cjs|json)$/.test(f));
for (const cf of configFiles) {
  let txt;
  try {
    txt = fs.readFileSync(path.join(ROOT, cf), "utf8");
  } catch {
    continue;
  }
  for (const m of txt.matchAll(/['"]((?:\.\/)?src\/[^'"]+?\.[tj]sx?)['"]/g)) {
    const p = path.join(ROOT, m[1].replace(/^\.\//, ""));
    if (fs.existsSync(p)) entries.add(path.relative(ROOT, p));
  }
}
// e2e/ and scripts/ referencing src
function extRefs(dir) {
  if (!fs.existsSync(path.join(ROOT, dir))) return;
  for (const f of walk(path.join(ROOT, dir))) {
    const txt = fs.readFileSync(f, "utf8");
    for (const re of SPEC_RE) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(txt))) {
        if (m[1].startsWith("@/") || m[1].includes("/src/")) {
          const r = resolve(
            m[1].startsWith("@/") ? m[1] : m[1].slice(m[1].indexOf("/src/")),
            path.relative(ROOT, f),
          );
          if (r) entries.add("EXT:" + r);
        }
      }
    }
  }
}
extRefs("e2e");
extRefs("scripts");
const extOnly = new Set(
  [...entries].filter((e) => e.startsWith("EXT:")).map((e) => e.slice(4)),
);
for (const e of [...entries]) if (e.startsWith("EXT:")) entries.delete(e);

// ---- BFS (prod only: skip test files as sources) ----
function bfs(startSet, { useReexport, includeTests }) {
  const seen = new Set();
  const q = [...startSet];
  for (const s of q) seen.add(s);
  while (q.length) {
    const f = q.shift();
    if (!includeTests && isTest(f)) continue;
    const outs = new Set(edges.get(f) || []);
    if (!useReexport)
      for (const rx of reexportEdges.get(f) || []) outs.delete(rx);
    for (const t of outs)
      if (!seen.has(t)) {
        seen.add(t);
        q.push(t);
      }
  }
  return seen;
}

const reachLenient = bfs(entries, { useReexport: true, includeTests: false });
const reachStrict = bfs(entries, { useReexport: false, includeTests: false });

// test-reachable
const testFiles = all.filter(isTest);
const reachTests = bfs(
  new Set([...entries, ...testFiles, ...all.filter(isStory)]),
  { useReexport: true, includeTests: true },
);

// has export?
function hasExport(f) {
  const t = stripComments(fileText.get(f) || "");
  return /\bexport\s/.test(t) || /\bmodule\.exports\b/.test(t);
}

const orphans = all.filter(
  (f) => !reachLenient.has(f) && !extOnly.has(f) && hasExport(f) && !isDecl(f),
);
const barrelOnly = all.filter(
  (f) => reachLenient.has(f) && !reachStrict.has(f) && hasExport(f),
);

const out = {
  built_at_commit: fs
    .readFileSync(path.join(ROOT, "graphify-out/.session-built-commit"), "utf8")
    .trim(),
  totals: {
    src_files: all.length,
    entries: [...entries],
    reachable_prod: [...reachLenient].filter((f) => srcSet.has(f)).length,
    reachable_prod_strict_no_barrel: [...reachStrict].filter((f) =>
      srcSet.has(f),
    ).length,
    used_only_by_external_dirs: extOnly.size,
    orphans: orphans.length,
  },
  orphans: orphans.map((f) => ({
    file: f,
    test_only: reachTests.has(f),
    is_test: isTest(f),
    is_story: isStory(f),
    size: fs.statSync(path.join(ROOT, f)).size,
  })),
  barrel_only_reachable: barrelOnly,
  ext_only: [...extOnly],
  unresolved: unresolved.slice(0, 50),
};
fs.mkdirSync(path.join(ROOT, ".orfaos"), { recursive: true });
fs.writeFileSync(
  path.join(ROOT, ".orfaos/inventario.json"),
  JSON.stringify(out, null, 2),
);
console.log(JSON.stringify(out.totals, null, 2));
console.log("unresolved:", unresolved.length);
