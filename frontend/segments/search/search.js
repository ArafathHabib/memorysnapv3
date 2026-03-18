// ═══ search.js ═══
function onSearchInput(e){clearTimeout(searchTimer);const q=e.target.value.trim();if(!q){document.getElementById('search-results').innerHTML='';return}searchTimer=setTimeout(()=>doSearch(q),350);}

async function doSearch(q){
 const el=document.getElementById('search-results');el.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/users/search?q=${encodeURIComponent(q)}`,{headers:Auth.headers()});
  const data=await res.json();
  if(!data.users?.length){el.innerHTML='<div class="empty"><p>No users found.</p></div>';return}
  el.innerHTML=data.users.map((u,i)=>{
   let btnTxt='Add',btnCls='add-friend-btn';
   if(u.follow_status==='pending'){btnTxt='Requested';btnCls='add-friend-btn pending'}
   else if(u.follow_status==='accepted'){btnTxt='✓ Friends';btnCls='add-friend-btn added'}
   return`<div class="search-item" style="animation-delay:${i*.04}s" onclick="viewProfile('${esc(u.username)}')">
    <div class="search-av av${avIdx(u.id)}">${(u.username||'?')[0].toUpperCase()}</div>
    <div class="search-info"><div class="search-name">${esc(u.username)}</div><div class="search-bio">${esc(u.bio||'No bio')} · 🔥${u.streak||0}d</div></div>
    <button class="${btnCls}" onclick="event.stopPropagation();toggleFollowById(this,${u.id})">${btnTxt}</button>
   </div>`;
  }).join('');
 }catch{el.innerHTML='<div class="empty"><p>Search failed.</p></div>'}
}

async function toggleFollowById(btn,uid){
 try{
  const res=await fetch(`${API}/users/${uid}/follow`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();
  if(data.status==='pending'){btn.textContent='Requested';btn.className='add-friend-btn pending';showToast('Friend request sent! 🤝');}
  else if(!data.following){btn.textContent='Add';btn.className='add-friend-btn';showToast('Unfollowed');}
 }catch{showToast('Could not update')}
}

