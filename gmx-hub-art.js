/* the tracklists hub, picture first (2026-12-16). every set row becomes a card with the set's own
   video still on top. a set with no video shows a still from the artist's own page, else its share card. a photo saved for the set (media/sets/<slug>.jpg) wins over both. the page markup is untouched, so the
   laptop render, the platform filter and the builders that read the rows keep working.
   data: /tracklist-art.json from build_tracklist_art.py.
   v3: the platform filter shows each service as its logo, never its name (G-MO 2026-12-15), and on a phone the
   top is tighter so the cards start on the first screen: one filter row that scrolls sideways, and the
   "how do we do it" links move under the cards. */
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
    +'table.tl.art td.ct .dt{display:inline;margin:0;color:var(--racing);font-size:.72rem}'
    +'.srcbar button{display:inline-flex;align-items:center;gap:7px}'
    +'.srcbar button svg{width:18px;height:18px;display:block;fill:currentColor}'
    +'.srcbar button b{font-weight:400}'
    +'.hub-how{margin:26px 0 0;display:flex;gap:18px;flex-wrap:wrap}.hub-how .how{margin:0!important}'
    +'@media(max-width:699px){.top{padding:16px 0 0}.mast{padding:14px 0 0}.mast h1{margin:8px 0 2px}.rule{margin:12px 0;background:none;height:0}'
    +'.srcbar.on{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -26px 14px;padding:0 26px}.srcbar::-webkit-scrollbar{display:none}.srcbar button{flex:none}}';
  var LOGO={youtube:'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',soundcloud:'M23.999 14.165c-.052 1.796-1.612 3.169-3.4 3.169h-8.18a.68.68 0 0 1-.675-.683V7.862a.747.747 0 0 1 .452-.724s.75-.513 2.333-.513a5.364 5.364 0 0 1 2.763.755 5.433 5.433 0 0 1 2.57 3.54c.282-.08.574-.121.868-.12.884 0 1.73.358 2.347.992s.948 1.49.922 2.373ZM10.721 8.421c.247 2.98.427 5.697 0 8.672a.264.264 0 0 1-.53 0c-.395-2.946-.22-5.718 0-8.672a.264.264 0 0 1 .53 0ZM9.072 9.448c.285 2.659.37 4.986-.006 7.655a.277.277 0 0 1-.55 0c-.331-2.63-.256-5.02 0-7.655a.277.277 0 0 1 .556 0Zm-1.663-.257c.27 2.726.39 5.171 0 7.904a.266.266 0 0 1-.532 0c-.38-2.69-.257-5.21 0-7.904a.266.266 0 0 1 .532 0Zm-1.647.77a26.108 26.108 0 0 1-.008 7.147.272.272 0 0 1-.542 0 27.955 27.955 0 0 1 0-7.147.275.275 0 0 1 .55 0Zm-1.67 1.769c.421 1.865.228 3.5-.029 5.388a.257.257 0 0 1-.514 0c-.21-1.858-.398-3.549 0-5.389a.272.272 0 0 1 .543 0Zm-1.655-.273c.388 1.897.26 3.508-.01 5.412-.026.28-.514.283-.54 0-.244-1.878-.347-3.54-.01-5.412a.283.283 0 0 1 .56 0Zm-1.668.911c.4 1.268.257 2.292-.026 3.572a.257.257 0 0 1-.514 0c-.241-1.262-.354-2.312-.023-3.572a.283.283 0 0 1 .563 0Z',spotify:'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z',substack:'M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z'};
  function top(){
    var bs=document.querySelectorAll('#srcbar button[data-k]');
    for(var i=0;i<bs.length;i++){
      var b=bs[i],k=b.getAttribute('data-k'),d=LOGO[k],n=b.querySelector('b');if(!d)continue;
      b.setAttribute('aria-label',k+(n?' '+n.textContent:''));b.title=k;
      for(var c=b.firstChild;c;){var nx=c.nextSibling;if(c.nodeType===3)b.removeChild(c);c=nx}
      var s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
      var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);s.appendChild(p);b.insertBefore(s,b.firstChild);
    }
    if(window.matchMedia&&matchMedia('(max-width:699px)').matches){
      var hs=document.querySelectorAll('.mast>.how');
      if(hs.length){var box=document.createElement('p');box.className='hub-how';for(var j=0;j<hs.length;j++)box.appendChild(hs[j]);tb.parentNode.insertBefore(box,tb.nextSibling)}
    }
  }
  function build(yt,ar,pt){
    var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    var rows=tb.querySelectorAll('a.hrow');
    for(var i=0;i<rows.length;i++){
      var a=rows[i],slug=(a.getAttribute('href')||'').replace(/^.*\//,''),id=yt[slug]||ar[slug],own=pt[slug];
      var ph=document.createElement('span');ph.className='ph';ph.setAttribute('aria-hidden','true');
      var im=document.createElement('img');im.alt='';im.decoding='async';im.width=320;im.height=180;
      if(i>5)im.loading='lazy';
      var card='/og/tracklists/'+slug+'.jpg';
      im.onerror=(function(im,card,ph){return function(){if(im.getAttribute('src')!==card){im.src=card}else{ph.removeChild(im)}}})(im,card,ph);
      im.src=own?own:id?'https://i.ytimg.com/vi/'+id+'/mqdefault.jpg':card;
      ph.appendChild(im);a.insertBefore(ph,a.firstChild);
    }
    tb.classList.add('art');
    try{top()}catch(e){}
  }
  fetch('/tracklist-art.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){build(j.yt||{},j.artist||{},j.photo||{})}).catch(function(){build({},{},{})});
})();
