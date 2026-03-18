const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// Find and fix the broken toggleOrbitSearch section
const badIdx = js.indexOf('function _old_toggleOrbitSearch');
if (badIdx !== -1) {
  // Find the end of the second closing brace
  let depth = 0, i = badIdx;
  let firstClose = -1, secondClose = -1;
  while (i < js.length) {
    if (js[i] === '{') depth++;
    else if (js[i] === '}') {
      depth--;
      if (depth === 0) {
        if (firstClose === -1) firstClose = i;
        else { secondClose = i; break; }
      }
    }
    i++;
  }
  const badBlock = js.slice(badIdx, secondClose + 1);
  const goodBlock = `function toggleOrbitSearch(btn){
  window._searchMemoryMode=true;
  switchTab('search');
  setTimeout(()=>document.getElementById('search-input')?.focus(),150);
}`;
  js = js.slice(0, badIdx) + goodBlock + js.slice(secondClose + 1);
  console.log('toggleOrbitSearch fixed');
}

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('saved');
