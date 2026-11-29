// The home-screen icon is the crest (v144). The apple-touch-icon and the
// manifest's icons are square, opaque (iOS fills transparency with black),
// the right size, and show the crest's green at the centre and white at the
// corners. Set SHOTS to keep the 180px icon as a screenshot.
const { open, tally } = require("./lib.js");
const { ok, done } = tally("app-icon");

(async () => {
  const { browser, page, errors } = await open();
  const touch = await page.getAttribute('link[rel="apple-touch-icon"]', "href");
  const manifest = await page.evaluate(async () => (await fetch("manifest.webmanifest")).json());
  const icons = [{ src: touch, sizes: "180x180" }, ...manifest.icons];
  // v146: new file names, so no cache on the phone can hand back the old bird.
  ok(icons.every(({ src }) => /\/crest-/.test(src)), `icons are the crest-* files (${icons.map((i) => i.src)})`);
  ok(icons.length === 4, "apple-touch-icon and three manifest icons");
  // v145: the name under the icon is the wordmark, not Xerra.
  const title = await page.getAttribute('meta[name="apple-mobile-web-app-title"]', "content");
  ok(title === "fin·o·lingo", `home-screen title is fin·o·lingo (${title})`);
  ok(manifest.short_name === "fin·o·lingo", `manifest short_name is fin·o·lingo (${manifest.short_name})`);
  ok((await page.title()) === "fin·o·lingo", "document title is fin·o·lingo");
  for (const { src, sizes } of icons) {
    const got = await page.evaluate(async (src) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0);
      const px = (x, y) => [...g.getImageData(x, y, 1, 1).data];
      const all = g.getImageData(0, 0, c.width, c.height).data;
      let opaque = true; for (let i = 3; i < all.length; i += 4) if (all[i] !== 255) { opaque = false; break; }
      return { w: c.width, h: c.height, opaque, corner: px(1, 1), mid: px(c.width >> 1, Math.round(c.height * 0.2)) };
    }, src);
    const [w, h] = sizes.split("x").map(Number);
    ok(got.w === w && got.h === h, `${src} is ${sizes} (got ${got.w}x${got.h})`);
    ok(got.opaque, `${src} has no transparent pixel`);
    ok(got.corner.slice(0, 3).every((v) => v > 245), `${src} corner is white (${got.corner})`);
    ok(got.mid[1] > got.mid[0] + 20 && got.mid[1] > got.mid[2] + 10, `${src} shows the crest's green (${got.mid})`);
  }
  if (process.env.SHOTS) {
    await page.setContent(`<body style="margin:0;background:#ddd"><img src="${new URL(touch, page.url())}" style="margin:20px;border-radius:40px">`);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${process.env.SHOTS}/app-icon.png`, clip: { x: 0, y: 0, width: 220, height: 220 } });
  }
  await done(browser, errors);
})();
