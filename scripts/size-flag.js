// Lists hand-written files over 350 lines. Run with: npm run size
// 350 is a flag, not a limit. A file may stay over it if it is listed below with a reason.
// The check fails when a file crosses the flag without a reason, or grows past its recorded ceiling.
const fs = require("node:fs");
const path = require("node:path");
const { execSync } = require("node:child_process");

const FLAG = 350;
const ROOT = path.join(__dirname, "..");

// file: [ceiling in lines, reason it stays whole for now]
const ALLOWED = {
  "src/player-map/js/11-traffic.js": [
    540,
    "The traffic layer: one self-contained block with no inner sections yet. Split when it is next worked on.",
  ],
  "american-soccer-in-numbers.html": [420, "One self-contained animation page."],
  "museum/app.js": [370, "The museum app. Just over the flag; split when it next grows."],
};

// Generated or data files: fix their source, not the output.
const SKIP = [
  /^(es|fr|pt)\//,
  /^museum\/(1[89]|20)\d0s\//,
  /^museum\/(data\d*|paths|years)\.js$/,
  /^assets\/journey\/sharepost\.(es|fr|pt)\.js$/,
  /^films\/[^/]+\/index\.html$/,
  /^films\/index\.html$/,
  /^museum\/index\.html$/,
  /^assets\/journey\/player-map\.(js|css)$/, // built by scripts/build-map.js

  /^node_modules\//,
  /package-lock\.json$/,
];

const files = execSync("git ls-files", { cwd: ROOT, encoding: "utf8" })
  .split("\n")
  .filter(f => /\.(html|js|css|ts|py|sql)$/.test(f) && !SKIP.some(re => re.test(f)));

let failed = false;
const over = [];
for (const file of files) {
  const lines = fs.readFileSync(path.join(ROOT, file), "utf8").split("\n").length - 1;
  if (lines <= FLAG) continue;
  const allowed = ALLOWED[file];
  if (!allowed) {
    failed = true;
    over.push(
      `FAIL  ${String(lines).padStart(5)}  ${file}  (over ${FLAG} with no reason listed in scripts/size-flag.js)`,
    );
  } else if (lines > allowed[0]) {
    failed = true;
    over.push(`FAIL  ${String(lines).padStart(5)}  ${file}  (grew past its ceiling of ${allowed[0]})`);
  } else {
    over.push(`flag  ${String(lines).padStart(5)}  ${file}  ${allowed[1]}`);
  }
}
console.log(over.length ? over.join("\n") : `No hand-written file is over ${FLAG} lines.`);
process.exit(failed ? 1 : 0);
