const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// Fix "let window._searchMemoryMode" → should just be "window._searchMemoryMode"
js = js.replace(/let window\._searchMemoryMode=false;/g, 'window._searchMemoryMode=false;');
js = js.replace(/var window\._searchMemoryMode/g, 'window._searchMemoryMode');

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('fixed');
