/* the tracklists hub, picture first (2026-12-16). every set row becomes a card with the set's own
   video still on top. a set with no video shows a still from the artist's own page, else its share card. the page markup is untouched, so the
   laptop render, the platform filter and the builders that read the rows keep working.
   data: /tracklist-art.json from build_tracklist_art.py. */
(function(){
  var tb=document.querySelector('table.tl');
  if(!tb||!tb.querySelector('a.hrow'))return;
  var css='table.tl.art{display:block}'
    +'table.tl.art tbody{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}'
    +'@media(min-width:700px){table.tl.art tbody{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}}'
    +'table.tl.art tr{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;transition:border-color .2s}'
    +'table.tl.art tr.hid{display:none}'
    +'table.tl.art tr:hover,table.tl.art tr:focus-within{border-color:rgba(255,28,2,.55)}'
    +'table.tl.art td{display:block;border:0;padding:0;width:auto}'
    +'table.tl.art td.x{flex:1}'
    +'table.tl.art td.x>a.hrow{flex-direction:column;align-items:stretch;gap:0;padding:0;height:100%}'
    +'table.tl.art .em{display:none}'
    +'table.tl.art .ph{display:block;position:relative;aspect-ratio:16/9;background:#111114;overflow:hidden}'
    +'table.tl.art .ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}'
    +'table.tl.art .nm{padding:10px 12px 4px}'
    +'table.tl.art .nm b{font-size:.95rem;font-weight:700}'
    +'table.tl.art .nm i{font-size:.78rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'
    +'table.tl.art td.ct{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:4px 12px 11px;font-size:.72rem;text-align:left}'
    +'table.tl.art td.ct .dt{display:inline;margin:0;color:var(--racing);font-size:.72rem}';
  function build(yt,ar){
    var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    var rows=tb.querySelectorAll('a.hrow');
    for(var i=0;i<rows.length;i++){
      var a=rows[i],slug=(a.getAttribute('href')||'').replace(/^.*\//,''),id=yt[slug]||ar[slug];
      var ph=document.createElement('span');ph.className='ph';ph.setAttribute('aria-hidden','true');
      var im=document.createElement('img');im.alt='';im.decoding='async';im.width=320;im.height=180;
      if(i>5)im.loading='lazy';
      var card='/og/tracklists/'+slug+'.jpg';
      im.onerror=(function(im,card,ph){return function(){if(im.getAttribute('src')!==card){im.src=card}else{ph.removeChild(im)}}})(im,card,ph);
      im.src=id?'https://i.ytimg.com/vi/'+id+'/mqdefault.jpg':card;
      ph.appendChild(im);a.insertBefore(ph,a.firstChild);
    }
    tb.classList.add('art');
  }
  fetch('/tracklist-art.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){build(j.yt||{},j.artist||{})}).catch(function(){build({},{})});
})();
