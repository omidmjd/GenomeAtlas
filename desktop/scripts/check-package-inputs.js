const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const required = [
  ["frontend export", path.join(root, "site", "index.html")],
  ["frozen FastAPI service", path.resolve(root, "..", "backend", "dist", "genomeatlas-api.exe")],
  ["offline HGNC seed database", path.resolve(root, "..", "backend", "dist", "genomeatlas-seed.db")],
  ["Windows icon", path.join(root, "assets", "icon.ico")],
];
let failed = false;
for (const [label, file] of required) {
  if (!fs.existsSync(file)) { console.error(`Missing ${label}: ${file}`); failed = true; }
  else console.log(`OK ${label}: ${file}`);
}
if (failed) {
  console.error("Packaging aborted. Build the frontend export and backend executable first.");
  process.exit(1);
}
