// Regenerates the PNG brand assets from the Shopfront mark. Run: node scripts/brand-assets.mjs
import sharp from "sharp";

const mark = (shop, door) => `
  <rect x="15" y="30" width="34" height="24" rx="2" fill="${shop}"/>
  <rect x="28" y="40" width="8" height="14" rx="4" fill="${door}"/>
  <g fill="#F6B40E"><path d="M15 10h8.5L21 24H10z"/><path d="M10 24a5.5 5.5 0 0 0 11 0z"/><path d="M32 10h8.5L43 24H32z"/><path d="M32 24a5.5 5.5 0 0 0 11 0z"/></g>
  <g fill="#4338CA"><path d="M23.5 10H32v14H21z"/><path d="M21 24a5.5 5.5 0 0 0 11 0z"/><path d="M40.5 10H49l5 14H43z"/><path d="M43 24a5.5 5.5 0 0 0 11 0z"/></g>`;

const apple = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="180" height="180"><rect width="64" height="64" fill="#EEF0FF"/><g transform="translate(6 6) scale(0.8125)">${mark("#14163F", "#EEF0FF")}</g></svg>`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><radialGradient id="g" cx="85%" cy="10%" r="70%"><stop offset="0" stop-color="#4338CA" stop-opacity=".55"/><stop offset="1" stop-color="#14163F" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="630" fill="#14163F"/><rect width="1200" height="630" fill="url(#g)"/>
  <g transform="translate(90 90) scale(1.6)">${mark("#EEF0FF", "#14163F")}</g>
  <text x="210" y="160" font-family="Georgia, serif" font-weight="700" font-size="58" fill="#EEF0FF">Storehub</text>
  <text x="90" y="345" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="86" letter-spacing="-3" fill="#EEF0FF">Stop taking orders</text>
  <text x="90" y="440" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="86" letter-spacing="-3" fill="#EEF0FF">in DMs.</text>
  <rect x="90" y="500" width="430" height="64" rx="32" fill="#F6B40E"/>
  <text x="305" y="542" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="26" fill="#12142B">Your shop, one link away</text>
</svg>`;

await sharp(Buffer.from(apple)).png().toFile("src/app/apple-icon.png");
await sharp(Buffer.from(og)).png().toFile("src/app/opengraph-image.png");
console.log("wrote apple-icon.png and opengraph-image.png");
