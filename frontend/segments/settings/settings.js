// ═══ settings.js ═══
// ── SETTINGS ──
function initSettings(){
 const u=Auth.getUser();if(!u)return;
 initThemeToggle();
 const iLbl=document.getElementById('identity-val-label');if(iLbl)iLbl.textContent=(u.full_name||u.username||'-')+' · @'+(u.username||'');
 const pLbl=document.getElementById('privacy-val-label');if(pLbl)pLbl.textContent={public:'Public',friends:'Friends only',private:'Private'}[u.profile_lock||'public']||'Public';
 const noteEl=document.getElementById('profile-note-input');if(noteEl)noteEl.value=u.profile_note||'';
}

async function saveProfileNote(){
 const note=document.getElementById('profile-note-input').value.trim().slice(0,120);
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({profile_note:note})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});showToast('Bio saved! ✅');
 }catch(err){showToast(err.message)}
}

function openPrivacySettings(){
 const u=Auth.getUser();const lock=u?.profile_lock||'public';
 openModal(`<h3 class="modal-title">Profile Privacy</h3>
  <p class="modal-sub">Who can see your profile?</p>
  <div class="privacy-opts">
   <label class="privacy-opt"><input type="radio" name="lock" value="public" ${lock==='public'?'checked':''}> 🌍 Public</label>
   <label class="privacy-opt"><input type="radio" name="lock" value="friends" ${lock==='friends'?'checked':''}> 👥 Friends only</label>
   <label class="privacy-opt"><input type="radio" name="lock" value="private" ${lock==='private'?'checked':''}> 🔒 Private</label>
  </div>
  <button class="btn-primary full" style="margin-top:1rem" onclick="savePrivacy()">Save</button>`);
}

async function savePrivacy(){
 const lock=document.querySelector('input[name="lock"]:checked')?.value||'public';
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({profile_lock:lock})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});closeModal();
  const lbl=document.getElementById('privacy-val-label');if(lbl)lbl.textContent={public:'Public',friends:'Friends only',private:'Private'}[lock]||lock;
  showToast('Privacy updated! ✅');
 }catch(err){showToast(err.message)}
}

function openEditIdentity(){
 const u=Auth.getUser();
 openModal(`<h3 class="modal-title">Name & Username</h3>
  <label style="font-size:12px;color:var(--t3);display:block;margin-bottom:4px;margin-top:12px">Full Name</label>
  <input id="identity-name" class="field" value="${esc(u?.full_name||'')}">
  <label style="font-size:12px;color:var(--t3);display:block;margin-bottom:4px;margin-top:12px">Username</label>
  <input id="identity-username" class="field" value="${esc(u?.username||'')}">
  <p id="identity-err" style="color:var(--rose);font-size:13px;min-height:18px;margin-top:6px"></p>
  <button class="btn-primary full" style="margin-top:.5rem" onclick="saveIdentity()">Save</button>`);
}

async function saveIdentity(){
 const full_name=document.getElementById('identity-name')?.value.trim()||'';
 const username=document.getElementById('identity-username')?.value.trim()||'';
 const errEl=document.getElementById('identity-err');if(errEl)errEl.textContent='';
 try{
  const res=await fetch(`${API}/auth/me/identity`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({full_name,username})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Failed');
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});
  updateSidebarUser();closeModal();showToast('Updated! ✅');
 }catch(err){if(errEl)errEl.textContent=err.message;else showToast(err.message);}
}

