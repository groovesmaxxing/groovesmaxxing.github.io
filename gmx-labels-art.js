/* the labels list, with pictures (2026-12-16, G-MO: pictures on the labels page too). a label has no
   picture of its own, so its row shows who is on it: up to four stills from the pages of artists the
   label page names, side by side under a dark fade. a label with none becomes a name card on the red
   grooves, the same card the artists list uses. the page markup is untouched, so the laptop render and
   the builders that read the rows keep working. data: /tracklist-art.json from build_tracklist_art.py. */
(function(){
  var rows=document.querySelectorAll('a.drow[href^="/labels/"]');
  if(!rows.length||!window.fetch)return;
  var W='a.drow.pic',st=document.createElement('style');
  st.textContent=W+'{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-wrap:wrap;align-items:center;align-content:center;column-gap:10px;row-gap:2px;min-height:76px;padding:12px 14px;margin:6px 0;border-radius:12px;border-bottom:0;break-inside:avoid}'
    +W+' .bg{position:absolute;inset:0;display:flex;z-index:-2}'
    +W+' .bg img{flex:1 1 0;min-width:0;height:100%;object-fit:cover;display:block;transition:transform .3s}'
    +W+':hover .bg img{transform:scale(1.04)}'
    +W+'::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(11,11,13,.93) 0%,rgba(11,11,13,.74) 50%,rgba(11,11,13,.38) 100%)}'
    +W+' .dn{font-weight:800;text-shadow:0 1px 8px rgba(0,0,0,.75)}'
    +W+' .dm{flex-basis:100%;margin-left:0;padding-left:30px;text-align:left;white-space:normal;overflow-wrap:anywhere;color:#d6d6d2;text-shadow:0 1px 6px rgba(0,0,0,.8)}'
    +W+' .dlane{order:-1}'
    +W+'.nm{background:#121215 radial-gradient(circle at 78% 50%,rgba(255,28,2,.85) 0 5px,transparent 6px 15px,rgba(255,28,2,.5) 16px 18px,transparent 19px 30px,rgba(255,28,2,.34) 31px 33px,transparent 34px 46px,rgba(255,28,2,.2) 47px 49px,transparent 50px)}'
    +W+'.nm::before{background:linear-gradient(90deg,rgba(11,11,13,.55) 0%,rgba(60,8,2,.35) 60%,rgba(255,28,2,.12) 100%)}';
  document.head.appendChild(st);
  /* a youtube still's id, or an artist's own photo when their page has no video (2026-12-31) */
  function src(v){return /^[A-Za-z0-9_-]{11}$/.test(v||'')?'https://i.ytimg.com/vi/'+v+'/mqdefault.jpg':/^\/media\/artists\/[a-z0-9-]+\.jpg$/.test(v||'')?v:''}
  fetch('/tracklist-art.json').then(function(r){return r.ok?r.json():{}}).then(function(j){
    var lb=(j&&j.label)||{};
    [].forEach.call(rows,function(a){
      var slug=(a.getAttribute('href')||'').slice(8),ids=(lb[slug]||[]).filter(src).slice(0,4);
      a.classList.add('pic');
      if(!ids.length){a.classList.add('nm');return}
      var bg=document.createElement('span');bg.className='bg';bg.setAttribute('aria-hidden','true');
      ids.forEach(function(id){
        var im=new Image();
        im.alt='';im.loading='lazy';im.decoding='async';
        /* a still that will not load, or youtube's grey placeholder, leaves the strip. an empty strip is a name card */
        function drop(){if(im.parentNode)im.parentNode.removeChild(im);if(!bg.children.length){a.classList.add('nm');if(bg.parentNode)bg.parentNode.removeChild(bg)}}
        im.onerror=drop;
        im.onload=function(){if(im.naturalWidth<=120)drop()};
        im.src=src(id);
        bg.appendChild(im);
      });
      a.insertBefore(bg,a.firstChild);
    });
  }).catch(function(){});
})();
