var js=require('fs').readFileSync('frontend/app.js','utf8');
var idx=js.indexOf('} else {');
var count=0;
while(idx!==-1&&count<20){
  console.log('idx:',idx,'line:',js.slice(0,idx).split('\n').length,'ctx:',JSON.stringify(js.slice(idx,idx+60)));
  idx=js.indexOf('} else {',idx+1);
  count++;
}
