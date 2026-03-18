// ═══ profile.js ═══
async function loadProfile(username){
 topBar.start();
 const u=username?{username}:Auth.getUser();if(!u){topBar.done();return}
 try{
  const res=await fetch(`${API}/users/${u.username}`,{headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  renderProfile(data);
  const me=Auth.getUser();
  if(data.user?.id!==me?.id)fetch(`${API}/users/${data.user.id}/view`,{method:'POST',headers:Auth.headers()}).catch(()=>{});
 }catch(e){showToast('Could not load profile');console.error(e)}
 topBar.done();
}

function viewProfile(un){
 document.querySelectorAll('.overlay.open').forEach(o=>o.classList.remove('open'));
 document.body.style.overflow='';
 switchTab('profile');loadProfile(un);
}

function renderProfile(data){
 const{user,streak,snapCount,followers,isFollowing,canView,snaps,loveCount,viewCount,iLoved,followStatus}=data;
 const me=Auth.getUser();const isMe=me&&me.id===user.id;
 currentProfileUserId=user.id;
 const av=document.getElementById('profile-av');
 renderAvatarEl(av,user);if(av)av.className=`profile-av av${avIdx(user.id)}`;
 const nameEl=document.getElementById('profile-name');if(nameEl)nameEl.textContent=user.username;
 const handleEl=document.getElementById('profile-handle');
 if(handleEl)handleEl.innerHTML='@'+esc(user.username)+(data.is_online?'<span class="profile-online-badge"> ● Active</span>':(user.last_seen?'<span class="profile-lastseen"> · Last seen '+timeAgo(user.last_seen)+'</span>':''));
 const sb=document.getElementById('profile-streak-badge');if(sb)sb.textContent=`🔥 ${streak?.current||0} day`;
 const sn=document.getElementById('stat-snaps');if(sn)sn.textContent=snapCount||0;
 const sf=document.getElementById('stat-friends');if(sf)sf.textContent=followers||0;
 const st=document.getElementById('stat-streak');if(st)st.textContent=`${streak?.current||0}🔥`;
 const noteBanner=document.getElementById('profile-bio-banner');const noteText=document.getElementById('profile-bio-text');
 if(user.profile_note&&noteBanner&&noteText){noteText.textContent=user.profile_note;noteBanner.style.display='block';}
 else if(noteBanner)noteBanner.style.display='none';
 const loveBtn=document.getElementById('profile-love-btn');
 const loveCount2=document.getElementById('profile-love-count');if(loveCount2)loveCount2.textContent=loveCount||0;
 if(loveBtn){if(isMe)loveBtn.style.display='none';else{loveBtn.style.display='flex';loveBtn.classList.toggle('loved',!!iLoved);}}
 const viewCount2=document.getElementById('profile-view-count');if(viewCount2)viewCount2.textContent=viewCount||0;
 const acts=document.getElementById('profile-acts');
 if(acts){
  if(isMe){acts.innerHTML=`<button class="btn-ghost-sm" onclick="triggerAvatarUpload()">Change Photo</button>`;}
  else{let bTxt='Add Friend',bCls='btn-primary';if(followStatus==='pending'){bTxt='Requested';bCls='btn-outline'}else if(isFollowing){bTxt='Friends ✓';bCls='btn-friends'}
   acts.innerHTML=`<button class="${bCls}" style="width:auto;padding:9px 20px;font-size:13px;min-width:auto" data-uid="${user.id}" onclick="toggleFollow(this)">${bTxt}</button><button class="btn-ghost-sm" onclick="openDM(${user.id},'${esc(user.username)}')">Message</button>`;
  }
 }
 const editBtn=document.querySelector('.edit-profile-btn');if(editBtn)editBtn.style.display=isMe?'':'none';
 const grid=document.getElementById('profile-grid');if(!grid)return;
 if(!canView){grid.innerHTML='<div class="empty" style="grid-column:1/-1"><div class="empty-icon">🔒</div><p>This profile is private.</p></div>';return;}
 if(!snaps?.length){grid.innerHTML='<div class="empty" style="grid-column:1/-1"><p>No snaps yet.</p></div>';return;}
 grid.innerHTML=snaps.map((s,i)=>{
  storeSnap(s);
  const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0" loading="lazy">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%;position:absolute;inset:0"></div>`;
  const del=isMe?`<button class="pgrid-delete" onclick="event.stopPropagation();deleteSnap(${s.id},this)">🗑</button>`:'';
  return`<div class="pgrid-item" style="animation-delay:${i*.03}s;position:relative" onclick="openLightboxById(${s.id})">${img}<div class="pgrid-date">${s.snap_date?.slice(5)||''}</div>${del}</div>`;
 }).join('');
 const fab=document.getElementById('profile-fire-fab');const fabTxt=document.getElementById('profile-fire-fab-text');
 if(fab&&fabTxt){const sv=streak?.current||0;fab.style.display=sv>0?'flex':'none';fabTxt.textContent=`🔥 ${sv} day${sv!==1?'s':''}`;}
}

async function toggleProfileLove(){
 if(!currentProfileUserId)return;
 try{
  const res=await fetch(`${API}/users/${currentProfileUserId}/love`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  const btn=document.getElementById('profile-love-btn');if(btn)btn.classList.toggle('loved',data.loved);
  const lc=document.getElementById('profile-love-count');if(lc)lc.textContent=data.love_count;
  showToast(data.loved?'Loved! ❤️':'Love removed');
 }catch(e){showToast(e.message||'Could not react')}
}

async function toggleFollow(btn){
 const uid=btn.dataset.uid;
 try{
  const res=await fetch(`${API}/users/${uid}/follow`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();
  if(!data.following&&data.status==='pending'){btn.textContent='Requested';btn.className='btn-outline';btn.style.cssText='width:auto;padding:9px 20px;font-size:13px;min-width:auto';showToast('Friend request sent! 🤝');}
  else if(!data.following&&!data.status){btn.textContent='Add Friend';btn.className='btn-primary';btn.style.cssText='width:auto;padding:9px 20px;font-size:13px;min-width:auto';showToast('Unfollowed');}
 }catch{showToast('Could not update')}
}

async function deleteSnap(snapId,btn){
 if(!confirm('Delete this snap?'))return;
 try{
  const res=await fetch(`${API}/snaps/${snapId}`,{method:'DELETE',headers:Auth.headers()});
  if(!res.ok){const d=await res.json();throw new Error(d.error)}
  btn.closest('.pgrid-item')?.remove();showToast('Snap deleted');
 }catch(err){showToast(err.message||'Could not delete')}
}

async function addSnapToProfile(){
 const snapId=document.getElementById('lb-like-btn').dataset.snap;
 const btn=document.getElementById('lb-add-profile-btn');btn.disabled=true;btn.textContent='Adding…';
 try{const res=await fetch(`${API}/snaps/${snapId}/add-to-profile`,{method:'POST',headers:Auth.headers()});const data=await res.json();if(!res.ok)throw new Error(data.error);showToast('Added! ✅');document.getElementById('lb-add-profile-row').style.display='none';}
 catch(err){showToast(err.message||'Failed')}finally{btn.disabled=false;btn.textContent='＋ Add to Profile';}
}

