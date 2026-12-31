/* a label page opens on its roster (2026-12-16, G-MO: pictures everywhere). up to four stills of artists on the
   label, each one a link to that artist's page, sit above the label's name. the stills come from the list the
   labels index already uses (tracklist-art.json, label). a label with none keeps its page as it was. */
(function(){
  var sec=document.querySelector('section.artist.label');
  if(!sec||!window.fetch)return;
  var key=(location.pathname.replace(/\/+$/,'').split('/').pop()||'').replace(/\.html$/,'');
  if(!/^[a-z0-9-]+$/.test(key))return;
  /* a youtube still's id, or an artist's own photo when their page has no video (2026-12-31) */
  function src(v){return /^[A-Za-z0-9_-]{11}$/.test(v||'')?'https://i.ytimg.com/vi/'+v+'/mqdefault.jpg':/^\/media\/artists\/[a-z0-9-]+\.jpg$/.test(v||'')?v:''}
  fetch('/tracklist-art.json').then(function(r){return r.ok?r.json():null}).then(function(j){
    var ids=j&&j.label&&j.label[key],page=(j&&j.page)||{};
    if(!ids||!ids.length)return;
    var who={};
    for(var s in page)if(!who[page[s]])who[page[s]]=s;
    var st=document.createElement('style');
    st.textContent='.gmx-lhero{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:6px 0 18px}'
      +'.gmx-lhero a,.gmx-lhero span.t{position:relative;display:block;aspect-ratio:16/10;border-radius:12px;overflow:hidden;background:#16161a;text-decoration:none}'
      +'.gmx-lhero img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .3s}'
      +'.gmx-lhero a:hover img{transform:scale(1.05)}'
      +'.gmx-lhero b{position:absolute;left:0;right:0;bottom:0;padding:18px 10px 8px;font-weight:800;font-size:.82rem;line-height:1.15;color:#F2F2EF;background:linear-gradient(180deg,rgba(11,11,13,0),rgba(11,11,13,.9));text-shadow:0 1px 6px rgba(0,0,0,.8)}'
      +'@media(max-width:640px){.gmx-lhero{display:flex;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory;margin:4px -16px 14px;padding:0 16px}.gmx-lhero::-webkit-scrollbar{display:none}.gmx-lhero>*{flex:0 0 62%;scroll-snap-align:start}.gmx-lhero.n1>*{flex-basis:100%}}';
    document.head.appendChild(st);
    var box=document.createElement('div'),n=0;
    box.className='gmx-lhero';
    ids.slice(0,4).forEach(function(id){
      if(!src(id))return;
      var slug=who[id],t=document.createElement(slug?'a':'span'),im=new Image(),name='';
      if(slug){
        t.href='/artists/'+slug;
        var a=document.querySelector('.bio a[href="/artists/'+slug+'"],a.ar[href="/artists/'+slug+'"],a[href="/artists/'+slug+'"]');
        name=a?(a.textContent||'').trim():'';
        if(name)t.setAttribute('aria-label',name);
      }else t.className='t';
      im.alt='';im.decoding='async';im.width=320;im.height=180;
      im.onerror=function(){if(t.parentNode)t.parentNode.removeChild(t);if(!box.children.length&&box.parentNode)box.parentNode.removeChild(box);box.className='gmx-lhero'+(box.children.length===1?' n1':'')};
      im.onload=function(){if(im.naturalWidth<=120)im.onerror()};
      im.src=src(id);
      t.appendChild(im);
      if(name){var b=document.createElement('b');b.textContent=name;t.appendChild(b)}
      box.appendChild(t);n++;
    });
    if(!n)return;
    if(n===1)box.className+=' n1';
    sec.parentNode.insertBefore(box,sec);
  }).catch(function(){});
})();
