var js=require('fs').readFileSync('frontend/app.js','utf8');
var fns=['doSearch','toggleFollowById','openDM','closeDM','loadDMThread','sendDM',
  'handleLogin','handleRegister','handleLogout','openNotifications','shareSnap',
  'openLightbox','closeLightbox','toggleLbLike','openSnapProfile','buildFriendRow',
  'openMemoryThread','initSettings','registerPW','loadSnapFriends',
  'handleMthCam','openDirectSnapModal','setSnapMode','loadStfFriends'];
fns.forEach(function(f){
  console.log(f+':', js.includes('function '+f+'(')?'OK':'MISSING');
});
