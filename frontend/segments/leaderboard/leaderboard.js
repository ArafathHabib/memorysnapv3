// ═══ leaderboard.js ═══
async function loadLeaderboard(){
 topBar.start();
 const el=document.getElementById('lb-list');const podium=document.getElementById('lb-podium');
 el.innerHTML='<div class="loading"></div>';if(podium)podium.innerHTML='';
 try{
  const res=await fetch(`${API}/users/leaderboard?type=${lbType}&scope=${lbScope}`,{headers:Auth.headers()});
  const data=await res.json();const rows=data.rows||[];const me=Auth.getUser();
  if(!rows.length){el.innerHTML='<div class="empty"><p>No data yet. Start snapping! 📸</p></div>';topBar.done();return;}
  const medals=['🥇','🥈','🥉'];
  if(podium&&rows.length>=3){
   const order=[1,0,2];
   podium.innerHTML=order.map(oi=>{const r=rows[oi];if(!r)return'';const isMe=me&&r.id===me.id;const sizes=[64,76,56];const sz=sizes[order.indexOf(oi)];
    return`<div class="lb-podium-item" onclick="viewProfile('${esc(r.username)}')"><div class="lb-podium-medal">${medals[oi]||''}</div><div class="lb-podium-av av${avIdx(r.id)}" style="width:${sz}px;height:${sz}px;font-size:${oi===0?28:20}px;${isMe?'border:3px solid var(--acc)':''}">${(r.username||'?')[0].toUpperCase()}</div><div class="lb-podium-name">${esc(r.username)}</div><div class="lb-podium-score">${r.score||0}${lbType==='streak'?'🔥':''}</div><div class="lb-podium-bar"></div></div>`;
   }).join('');
  }
  el.innerHTML=rows.slice(3).map((r,i)=>{const isMe=me&&r.id===me.id;
   return`<div class="lb-row ${isMe?'me':''}" style="animation-delay:${i*.04}s" onclick="viewProfile('${esc(r.username)}')"><div class="lb-rank-num">${i+4}</div><div class="lb-av av${avIdx(r.id)}">${(r.username||'?')[0].toUpperCase()}</div><div class="lb-info"><div class="lb-name">${esc(r.username)}</div><div class="lb-unit">${esc(r.unit||'')}</div></div><div class="lb-score">${r.score||0}${lbType==='streak'?'🔥':''}</div></div>`;
  }).join('');
 }catch{el.innerHTML='<div class="empty"><p>Could not load leaderboard.</p></div>'}
 topBar.done();
}

function switchLbScope(scope,btn){lbScope=scope;document.querySelectorAll('.lb-scope-tab').forEach(b=>b.classList.remove('active'));btn.classList.add('active');loadLeaderboard()}

function switchLbType(type,btn){lbType=type;document.querySelectorAll('.lb-type-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');loadLeaderboard()}

