// ═══ discover.js ═══
async function loadDiscover(){
 topBar.start();
 const grid=document.getElementById('discover-grid');
 grid.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/snaps/discover`,{headers:Auth.headers()});
  const data=await res.json();
  discoverAllSnaps=data.snaps||[];discoverAllAccounts=data.accounts||[];
  renderDiscoverGrid(discoverAllSnaps);renderDiscoverAccounts(discoverAllAccounts);
  const near=document.getElementById('discover-near');
  if(near)near.innerHTML=discoverAllSnaps.slice(0,8).map(s=>`
   <div class="near-item" onclick="openLightboxById(${s.id})">
    <div class="near-thumb">${s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%"></div>`}</div>
    <div class="near-info"><div class="near-name">${esc(s.username)}</div><div class="near-loc">${esc((s.caption||'').slice(0,40))} · ${timeAgo(s.created_at)}</div></div>
   </div>`).join('');
 }catch{grid.innerHTML='<div class="empty"><p>No snaps to discover yet.</p></div>'}
 topBar.done();
}

function renderDiscoverGrid(snaps){
 const grid=document.getElementById('discover-grid');if(!grid)return;
 if(!snaps.length){grid.innerHTML='<div class="empty"><p>No snaps yet.</p></div>';return}
 grid.innerHTML=snaps.map((s,i)=>{
  storeSnap(s);
  const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover" loading="lazy">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%"></div>`;
  return`<div class="disc-item" style="animation-delay:${i*.03}s" onclick="openLightboxById(${s.id})"><div style="width:100%;height:100%;position:relative">${img}</div><div class="disc-hover"><div class="disc-name">${esc(s.username)}</div><div class="disc-streak">🔥${s.streak||0}d</div></div></div>`;
 }).join('');
}

function renderDiscoverAccounts(accounts){
 const el=document.getElementById('discover-accounts');if(!el)return;
 if(!accounts.length){el.innerHTML='<div class="empty"><p>No accounts to discover.</p></div>';return}
 el.innerHTML=accounts.map((u,i)=>`
  <div class="disc-acc-item" style="animation-delay:${i*.03}s" onclick="viewProfile('${esc(u.username)}')">
   <div class="disc-acc-av av${avIdx(u.id)}">${(u.username||'?')[0].toUpperCase()}</div>
   <div class="disc-acc-info"><div class="disc-acc-name">${esc(u.username)}</div><div class="disc-acc-bio">${esc(u.bio||'No bio')} · 🔥${u.streak||0}d</div></div>
   <button class="add-friend-btn" onclick="event.stopPropagation();toggleFollowById(this,${u.id})">Add</button>
  </div>`).join('');
}

function switchDiscTab(mode,btn){
 document.querySelectorAll('.disc-tab').forEach(t=>t.classList.remove('active'));btn.classList.add('active');
 document.getElementById('discover-grid').style.display=mode==='grid'?'grid':'none';
 const acc=document.getElementById('discover-accounts');if(acc){acc.style.display=mode==='accounts'?'flex':'none';if(mode==='accounts')acc.style.flexDirection='column';}
 const near=document.getElementById('discover-near');if(near)near.style.display=mode==='near'?'flex':'none';
}

