// Relative to mobile/. The page and offline worker use the same two door images.
globalThis.CabinetArt=Object.freeze({
  fridge:'./assets/moon-tide.png',
  spices:'./assets/peony.png'
});
if(typeof document!=='undefined'){
  for(const [name,path] of Object.entries(globalThis.CabinetArt)){
    document.documentElement.style.setProperty('--cabinet-'+name,'url("'+path+'")');
  }
}
