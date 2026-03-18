const fs = require('fs');
let html = fs.readFileSync('frontend/design-demo.html', 'utf8');

// 1. Swap Google Fonts import — keep DM Sans, swap Syne for Plus Jakarta Sans (geometric premium sans)
html = html.replace(
  `<link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap" rel="stylesheet">`,
  `<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,600&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap" rel="stylesheet">`
);

// 2. Replace every instance of 'Syne', sans-serif with 'Plus Jakarta Sans', sans-serif
html = html.replace(/'Syne', sans-serif/g, "'Plus Jakarta Sans', sans-serif");

// 3. Body font stays DM Sans (already set) — but upgrade to Plus Jakarta Sans for consistency
html = html.replace(
  `font-family: 'DM Sans', sans-serif;`,
  `font-family: 'Plus Jakarta Sans', 'DM Sans', sans-serif;`
);

// 4. Also replace any standalone 'Syne' references in font-family
html = html.replace(/'Syne'/g, "'Plus Jakarta Sans'");

// 5. Tighten letter-spacing since Jakarta Sans has tighter built-in spacing than Syne
// Hero title — Syne was very tight, Jakarta works at -.03em
html = html.replace(
  `font-size: clamp(52px, 6vw, 96px);\n  font-weight: 800; line-height: .92;\n  letter-spacing: -.04em;`,
  `font-size: clamp(52px, 6vw, 96px);\n  font-weight: 800; line-height: .9;\n  letter-spacing: -.03em;`
);

// Hero bg num — adjust tracking
html = html.replace(
  `font-size: 280px; font-weight: 800;\n  color: var(--border3);\n  line-height: 1; letter-spacing: -.04em;`,
  `font-size: 280px; font-weight: 800;\n  color: var(--border3);\n  line-height: 1; letter-spacing: -.03em;`
);

// CTA big — adjust
html = html.replace(
  `.cta-big {\n  font-family: 'Plus Jakarta Sans', sans-serif;\n  font-size: 36px; font-weight: 800; line-height: 1.05; letter-spacing: -.02em;\n}`,
  `.cta-big {\n  font-family: 'Plus Jakarta Sans', sans-serif;\n  font-size: 36px; font-weight: 800; line-height: 1.05; letter-spacing: -.025em;\n}`
);

fs.writeFileSync('frontend/design-demo.html', html, 'utf8');
console.log('Font swap done.');
console.log('Syne references remaining:', (html.match(/Syne/g)||[]).length);
console.log('Plus Jakarta references:', (html.match(/Plus Jakarta/g)||[]).length);
