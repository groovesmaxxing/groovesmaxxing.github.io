/* the artists list, with pictures (2026-12-16, G-MO: the picture is the whole row, not a bubble). a row
   whose artist has a still in the stills map sits on that still, under a dark fade so the name stays
   readable, and drops its lettered disc. a row with no still becomes a picture of the name: the same
   card shape on the brand's red glow and grooves, the name set large. the
   page markup is untouched, so the laptop render, the search and the builders that read the rows keep
   working. data: /tracklist-art.json from build_tracklist_art.py. */
(function(){
  var rows=document.querySelectorAll('a.drow[href^="/artists/"]');
  if(!rows.length||!window.fetch)return;
  var W='.wrap:has(#az-open) .drow.pic',st=document.createElement('style');
  st.textContent=W+'{position:relative;isolation:isolate;overflow:hidden;min-height:64px;padding:10px 14px;margin:5px 0;border-radius:12px;border-bottom:0}'
    +W+' .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;transition:transform .3s}'
    +W+' .bg.ph{object-position:50% 18%}'
    +W+'::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(11,11,13,.92) 0%,rgba(11,11,13,.7) 45%,rgba(11,11,13,.25) 100%)}'
    +W+':hover .bg{transform:scale(1.04)}'
    +W+' .dav{display:none}'
    +W+' .dn{font-weight:700;text-shadow:0 1px 8px rgba(0,0,0,.7)}'
    +'.wrap:has(#az-open) details.az .drow.pic:last-child{border-bottom:0}'
    /* the name card: grooves on the right, a red glow, no photo */
    +W+'.nm{background:#121215 radial-gradient(circle at 72% 50%,rgba(255,28,2,.85) 0 5px,transparent 6px 15px,rgba(255,28,2,.5) 16px 18px,transparent 19px 30px,rgba(255,28,2,.34) 31px 33px,transparent 34px 46px,rgba(255,28,2,.2) 47px 49px,transparent 50px)}'
    +W+'.nm::before{background:linear-gradient(90deg,rgba(11,11,13,.55) 0%,rgba(60,8,2,.35) 60%,rgba(255,28,2,.12) 100%)}'
    +W+'.nm .dn{font-weight:900;letter-spacing:-.01em}';
  document.head.appendChild(st);
  /* a youtube still's id, or the artist's own photo when their page has no video (2026-12-31) */
  function src(v){return /^[A-Za-z0-9_-]{11}$/.test(v||'')?'https://i.ytimg.com/vi/'+v+'/mqdefault.jpg':/^\/media\/artists\/[a-z0-9-]+\.jpg$/.test(v||'')?v:''}
  fetch('/tracklist-art.json').then(function(r){return r.ok?r.json():{}}).then(function(j){
    var pg=(j&&j.page)||{};
    [].forEach.call(rows,function(a){
      var slug=(a.getAttribute('href')||'').slice(9),u=src(pg[slug]);
      if(!u){a.classList.add('pic','nm');return}
      var im=new Image();
      im.alt='';im.loading='lazy';im.decoding='async';im.className=u.charAt(0)==='/'?'bg ph':'bg';
      /* a still that will not load, or youtube's grey placeholder, turns the row into a name card */
      function back(){a.classList.add('nm');if(im.parentNode)im.parentNode.removeChild(im)}
      im.onerror=back;
      im.onload=function(){if(im.naturalWidth<=120)back()};
      im.src=u;
      a.classList.add('pic');a.insertBefore(im,a.firstChild);
    });
  }).catch(function(){});
})();
