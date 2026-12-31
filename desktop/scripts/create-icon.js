const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const pngToIco = require("png-to-ico");

async function main() {
  const assets = path.join(__dirname, "..", "assets");
  const svg = fs.readFileSync(path.join(assets, "icon.svg"));
  const png = await sharp(svg).resize(256, 256).png().toBuffer();
  const ico = await pngToIco(png);
  fs.writeFileSync(path.join(assets, "icon.ico"), ico);
  console.log("Created assets/icon.ico");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
