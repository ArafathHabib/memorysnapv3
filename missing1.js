
// ── RESTORED MISSING FUNCTIONS ──

async function toggleProfileLove(){
 if(!currentProfileUserId)return;
 try{
  const res=await fetch(`${API}/users/${currentProfileUserId}/love`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  const btn=document.getElementById('profile-love-btn');
  btn.classList.toggle('loved',data.loved);
  document.getElementById('profile-love-count').textContent=data.love_count;
  const sl=document.getElementById('stat-loves');if(sl)sl.textContent=data.love_count;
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
 const snapId=document.getElementById('lb-like-btn')?.dataset.snap;if(!snapId)return;
 const btn=document.getElementById('lb-add-profile-btn');btn.disabled=true;btn.textContent='Adding…';
 try{
  const res=await fetch(`${API}/snaps/${snapId}/add-to-profile`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  showToast('Added to profile! ✅');document.getElementById('lb-add-profile-row').style.display='none';
 }catch(err){showToast(err.message||'Failed')}finally{btn.disabled=false;btn.textContent='＋ Add to Profile'}
}
function openSnapProfile(){
 const snapId=parseInt(document.getElementById('lb-like-btn')?.dataset.snap);
 const snap=getSnap(snapId);if(snap?.username)viewProfile(snap.username);
}

// ── SETTINGS ──
function openEditProfile(){
 const u=Auth.getUser();const bio=u?.bio||'';
 openModal(`<h3 class="modal-title">Edit Profile</h3>
  <label style="font-size:12px;color:var(--t3);display:block;margin-bottom:4px">Bio</label>
  <textarea id="bio-inp" class="field" placeholder="Write a bio…" style="min-height:80px;resize:vertical">${esc(bio)}</textarea>
  <button class="btn-primary full" style="margin-top:.875rem" onclick="saveProfile()">Save</button>`);
}
function openPrivacySettings(){
 const u=Auth.getUser();const lock=u?.profile_lock||'public';
 openModal(`<h3 class="modal-title">Profile Privacy</h3>
  <p class="modal-sub">Who can see your profile and snaps?</p>
  <div class="privacy-opts">
   <label class="privacy-opt"><input type="radio" name="lock" value="public" ${lock==='public'?'checked':''}> 🌍 Public</label>
   <label class="privacy-opt"><input type="radio" name="lock" value="friends" ${lock==='friends'?'checked':''}> 👥 Friends only</label>
   <label class="privacy-opt"><input type="radio" name="lock" value="private" ${lock==='private'?'checked':''}> 🔒 Private</label>
  </div>
  <button class="btn-primary full" style="margin-top:1rem" onclick="savePrivacy()">Save Privacy</button>`);
}
async function saveProfile(){
 const bio=document.getElementById('bio-inp').value.trim();
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({bio})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});
  closeModal();loadProfile();showToast('Profile updated! ✅');
 }catch(err){showToast(err.message)}
}
async function savePrivacy(){
 const lock=document.querySelector('input[name="lock"]:checked')?.value||'public';
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({profile_lock:lock})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});closeModal();
  const lbl=document.getElementById('privacy-val-label');
  if(lbl)lbl.textContent={public:'Public',friends:'Friends only',private:'Private'}[lock]||lock;
  showToast('Privacy updated! ✅');
 }catch(err){showToast(err.message)}
}
async function saveProfileNote(){
 const note=document.getElementById('profile-note-input').value.trim().slice(0,120);
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({profile_note:note})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});showToast('Bio saved! ✅');
 }catch(err){showToast(err.message)}
}

// ── MODAL ──
function openModal(html){
 closeModal();
 const wrap=document.createElement('div');wrap.className='overlay';wrap.id='gen-modal';
 wrap.onclick=e=>{if(e.target===wrap)closeModal()};
 const card=document.createElement('div');card.className='modal-card';card.style.maxWidth='400px';
 card.onclick=e=>e.stopPropagation();card.innerHTML=html;wrap.appendChild(card);document.body.appendChild(wrap);
 requestAnimationFrame(()=>wrap.classList.add('open'));
}
function closeModal(){document.querySelectorAll('#gen-modal').forEach(el=>el.remove())}
