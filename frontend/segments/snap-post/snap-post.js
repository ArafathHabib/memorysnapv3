// ═══ snap-post.js ═══
function handleFileSelect(e){Array.from(e.target.files).forEach(f=>{if(f.type.startsWith('image/'))addPreview(f)});e.target.value='';}

function addPreview(file){
 selectedFiles.push(file);
 document.getElementById('camera-idle').style.display='none';document.getElementById('camera-previews').style.display='block';
 const container=document.getElementById('snap-previews');const wrap=document.createElement('div');wrap.className='preview-thumb-wrap';
 const idx=selectedFiles.length-1;const img=document.createElement('img');const url=URL.createObjectURL(file);img.src=url;img.onload=()=>URL.revokeObjectURL(url);
 const rm=document.createElement('button');rm.className='preview-remove';rm.innerHTML='✕';rm.onclick=()=>{selectedFiles.splice(idx,1);wrap.remove();if(!selectedFiles.length)clearSnapForm();};
 wrap.appendChild(img);wrap.appendChild(rm);container.appendChild(wrap);
}

function clearSnapForm(){
 snapMode='profile';setSnapMode('profile');stfSelectedFriends=new Set();selectedFiles=[];selectedExpiry='never';
 document.getElementById('snap-previews').innerHTML='';document.getElementById('camera-previews').style.display='none';document.getElementById('camera-idle').style.display='flex';
 document.getElementById('file-camera').value='';document.getElementById('file-gallery').value='';document.getElementById('caption-input').value='';
}

function setSnapMode(mode){
 snapMode=mode;
 document.getElementById('opt-profile')?.classList.toggle('active',mode==='profile');
 document.getElementById('opt-friends')?.classList.toggle('active',mode==='friends');
 const panel=document.getElementById('send-to-friends-panel');if(panel)panel.style.display=mode==='friends'?'block':'none';
 if(mode==='friends'&&!stfAllFriends.length)loadStfFriends();
}

async function loadStfFriends(){
 try{const res=await fetch(`${API}/users/friends`,{headers:Auth.headers()});const data=await res.json();stfAllFriends=data.friends||[];renderStfList(stfAllFriends);}catch{}
}

function renderStfList(friends){
 const el=document.getElementById('stf-friend-list');if(!el)return;
 if(!friends.length){el.innerHTML='<div class="empty" style="padding:1rem"><p>No friends yet.</p></div>';return;}
 el.innerHTML=friends.map(f=>`<div class="send-friend-item ${stfSelectedFriends.has(f.id)?'selected':''}" onclick="toggleStfFriend(this,${f.id})"><div class="send-friend-check">${stfSelectedFriends.has(f.id)?'✓':''}</div><div class="send-friend-av av${avIdx(f.id)}">${(f.username||'?')[0].toUpperCase()}</div><div class="send-friend-name">${esc(f.username)}</div></div>`).join('');
}

function toggleStfFriend(el,id){el.classList.toggle('selected');if(el.classList.contains('selected'))stfSelectedFriends.add(id);else stfSelectedFriends.delete(id);const c=el.querySelector('.send-friend-check');if(c)c.textContent=el.classList.contains('selected')?'✓':'';}

function toggleStfSelectAll(cb){if(cb.checked)stfSelectedFriends=new Set(stfAllFriends.map(f=>f.id));else stfSelectedFriends=new Set();renderStfList(stfAllFriends);}

function filterStfFriends(e){const q=e.target.value.toLowerCase();renderStfList(q?stfAllFriends.filter(f=>f.username.toLowerCase().includes(q)):stfAllFriends);}

async function postSnap(){
 if(!selectedFiles.length){showToast('Add at least one photo 📸');return;}
 if(snapMode==='friends'){if(!stfSelectedFriends.size){showToast('Select at least one friend');return;}await postSnapToFriends();return;}
 const caption=document.getElementById('caption-input').value.trim();
 const privacy=document.getElementById('snap-privacy')?.value||'friends';
 const btn=document.getElementById('post-snap-btn');btn.disabled=true;btn.textContent='Posting…';topBar.start();
 try{
  const compressed=await Promise.all(selectedFiles.map(f=>compressImage(f)));
  const fd=new FormData();compressed.forEach(f=>fd.append('photo',f));fd.append('caption',caption);fd.append('privacy',privacy);fd.append('expiry',selectedExpiry);
  const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Upload failed');
  if(data.streak){localStorage.setItem('ms_streak',JSON.stringify(data.streak));updateSidebarUser();showToast(`Snap posted! 🔥${data.streak.current} day streak!`);}else showToast('Snap posted! ✅');
  clearSnapForm();setTimeout(()=>switchTab('home'),1200);
 }catch(err){showToast(err.message||'Upload failed')}
 finally{btn.disabled=false;btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Post Snap';topBar.done();}
}

async function postSnapToFriends(){
 const caption=document.getElementById('caption-input').value.trim();
 const btn=document.getElementById('post-snap-btn');btn.disabled=true;btn.textContent='Sending…';topBar.start();
 try{
  const compressed=await Promise.all(selectedFiles.map(f=>compressImage(f)));let sent=0;
  for(const fid of stfSelectedFriends){const fd=new FormData();compressed.forEach(f=>fd.append('photo',f));fd.append('caption',caption||'📸');fd.append('direct_to',fid);const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});if(res.ok)sent++;}
  showToast(`Sent to ${sent} friend${sent!==1?'s':''}! 📸`);clearSnapForm();stfSelectedFriends=new Set();setSnapMode('profile');setTimeout(()=>switchTab('home'),1200);
 }catch(err){showToast(err.message||'Failed')}
 finally{btn.disabled=false;btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Post Snap';topBar.done();}
}

