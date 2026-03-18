const fs=require('fs');
let js=fs.readFileSync('frontend/app.js','utf8');
const before=js.indexOf('    if(dmThread) dmThread.style.display=\'none\';\n  }\n}\n}');
if(before!==-1){
  js=js.slice(0,before)+'    if(dmThread) dmThread.style.display=\'none\';\n  }\n}'+js.slice(before+'    if(dmThread) dmThread.style.display=\'none\';\n  }\n}\n}'.length);
  console.log('extra brace removed');
} else {
  console.log('pattern not found, trying line approach');
  const lines=js.split('\n');
  // find two consecutive lines that are both just '}'
  for(let i=0;i<lines.length-1;i++){
    if(lines[i].trim()==='}' && lines[i+1].trim()==='}' && lines[i+2].trim()===''){
      // check if this is the closeMemoryThread end
      const ctx=lines.slice(Math.max(0,i-5),i+3).join('\n');
      if(ctx.includes('dmThread')){
        lines.splice(i+1,1);
        js=lines.join('\n');
        console.log('removed extra brace at line',i+1);
        break;
      }
    }
  }
}
fs.writeFileSync('frontend/app.js',js,'utf8');
