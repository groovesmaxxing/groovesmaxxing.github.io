/* the denver venues on the events page, with pictures (2026-12-16, G-MO: pictures on the venues too).
   every venue card gets a still on top from a video shot in that room, picked by eye: the venue's or
   the club group's own video first, else an artist's own upload of a set there. a still that will not
   load leaves the card as it was. the page markup is untouched. the list is keyed by the card's name. */
(function(){
  var cards=document.querySelectorAll('#venues .v');
  if(!cards.length)return;
  var PICK={
    'the church':'QrnJeGwXMr4',
    'club vinyl':'puyyXYXZ5mE',
    'bar standard':'j1t6bK5AOQ0',
    'milk':'Qb0448t4eHQ',
    'the black box':'uHK0dNS6mTs',
    'the beacon':'LX32Tx6mvY0',
    'larimer lounge':'4fLUBx8izPQ',
    'mission ballroom':'1ODJN6u_ZC8',
    'ogden theatre':'0hbMavw2Q-E',
    'fillmore auditorium':'L80dIG7M4vU',
    "cervantes' masterpiece ballroom":'sGrxuspmI74',
    'meow wolf / perplexiplex':'IIbwMDfTuvY',
    'red rocks amphitheatre':'Z7Mr3_CfSqg',
    'reelworks':'ifu1669Sk8w',
    'summit':'PTB6gfzcwmI',
    'gothic theatre':'VX6tHRXPkYo'
  };
  var st=document.createElement('style');
  st.textContent='#venues .v.pic{overflow:hidden}'
    +'#venues .v.pic .vp{display:block;margin:-20px -20px 6px;aspect-ratio:16/9;background:#16161a;overflow:hidden}'
    +'#venues .v.pic .vp img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .3s}'
    +'#venues .v.pic:hover .vp img{transform:scale(1.04)}';
  document.head.appendChild(st);
  [].forEach.call(cards,function(c){
    var h=c.querySelector('h3');if(!h)return;
    var id=PICK[(h.textContent||'').trim().toLowerCase().replace(/’/g,"'")];
    if(!id)return;
    var box=document.createElement('span'),im=new Image();
    box.className='vp';box.setAttribute('aria-hidden','true');
    im.alt='';im.loading='lazy';im.decoding='async';im.width=320;im.height=180;
    function back(){c.classList.remove('pic');if(box.parentNode)box.parentNode.removeChild(box)}
    im.onerror=back;
    im.onload=function(){if(im.naturalWidth<=120)back()};
    im.src='https://i.ytimg.com/vi/'+id+'/mqdefault.jpg';
    box.appendChild(im);c.classList.add('pic');c.insertBefore(box,c.firstChild);
  });
})();

/* the radar and the tour list, with pictures (2026-12-16, G-MO: pictures everywhere, the picture is the whole row).
   a festival card gets a banner still from the first artist on its bill who has one. a tour row sits on its
   artist's still under a dark fade, and an artist with no still gets a name card on the red grooves. the stills
   are the ones the artists list already uses (tracklist-art.json, page). the page's own script still draws the
   rows, this only dresses them each time it does. */
(function(){
  var list=document.getElementById('tlist'),radar=document.getElementById('radar');
  if(!list&&!radar)return;
  if(!window.fetch)return;
  var YT='https://i.ytimg.com/vi/';
  var st=document.createElement('style');
  st.textContent='#tlist .tour.pic{position:relative;isolation:isolate;overflow:hidden;align-items:center;border:1px solid #26262b;border-radius:12px;margin:6px 0;padding:14px 14px;min-height:62px;background:#121215}'
    +'#tlist .tour.pic>img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}'
    +'#tlist .tour.pic::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(11,11,13,.93) 0%,rgba(11,11,13,.8) 55%,rgba(11,11,13,.38) 100%)}'
    +'#tlist .tour.pic.nm{background:#121215 radial-gradient(circle at 88% 50%,rgba(255,28,2,.8) 0 4px,transparent 5px 13px,rgba(255,28,2,.45) 14px 16px,transparent 17px 27px,rgba(255,28,2,.3) 28px 30px,transparent 31px 42px,rgba(255,28,2,.18) 43px 45px,transparent 46px)}'
    +'#tlist .tour.pic.nm::before{display:none}'
    +'#tlist .tour.pic .a{font-weight:800;text-shadow:0 1px 8px rgba(0,0,0,.8)}'
    +'#tlist .tour.pic .w{color:#e4e4df;text-shadow:0 1px 6px rgba(0,0,0,.8)}'
    +'#tlist .tour.pic .go{background:rgba(11,11,13,.8);padding:4px 9px;border-radius:999px}'
    +'#radar .ev.pic{overflow:hidden}'
    +'#radar .ev.pic .ep{display:block;margin:-20px -22px 12px;aspect-ratio:16/7;background:#16161a;overflow:hidden}'
    +'#radar .ev.pic .ep img{width:100%;height:100%;object-fit:cover;display:block}';
  document.head.appendChild(st);
  function slug(n){
    n=String(n||'');
    try{n=n.normalize('NFKD').replace(/[\u0300-\u036f]/g,'')}catch(e){}
    return n.replace(/[^\x00-\x7f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  }
  /* a youtube still's id, or an artist's own photo when their page has no video (2026-12-31) */
  function src(v){return /^[A-Za-z0-9_-]{11}$/.test(v||'')?'https://i.ytimg.com/vi/'+v+'/mqdefault.jpg':/^\/media\/artists\/[a-z0-9-]+\.jpg$/.test(v||'')?v:''}
  /* picked by eye for a card with no bill yet: an artist's own video of his set there */
  var EVPICK={'ev-proper-nye':'VwaxGSHauYQ'};
  var page=null;
  function rows(){
    if(!list||!page)return;
    [].forEach.call(list.querySelectorAll('.tour:not(.pic)'),function(r){
      var a=r.querySelector('.a'),id=a?page[slug(a.textContent)]:'';
      r.classList.add('pic');
      if(!src(id)){r.classList.add('nm');return}
      var im=new Image();
      im.className='bg';im.alt='';im.loading='lazy';im.decoding='async';
      function back(){if(im.parentNode)im.parentNode.removeChild(im);r.classList.add('nm')}
      im.onerror=back;
      im.onload=function(){if(im.naturalWidth<=120)back()};
      im.src=src(id);
      r.insertBefore(im,r.firstChild);
    });
  }
  function cards(){
    if(!radar||!page)return;
    [].forEach.call(radar.querySelectorAll('.ev:not(.pic)'),function(c){
      var links=c.querySelectorAll('a[href^="/artists/"]'),id=EVPICK[c.id]||'';
      for(var i=0;i<links.length&&!id;i++){
        var s=(links[i].getAttribute('href')||'').replace(/^\/artists\//,'').replace(/[?#].*$/,'');
        if(src(page[s]))id=page[s];
      }
      if(!id)return;
      var box=document.createElement('span'),im=new Image();
      box.className='ep';box.setAttribute('aria-hidden','true');
      im.alt='';im.loading='lazy';im.decoding='async';
      function back(){c.classList.remove('pic');if(box.parentNode)box.parentNode.removeChild(box)}
      im.onerror=back;
      im.onload=function(){if(im.naturalWidth<=120)back()};
      im.src=src(id);
      box.appendChild(im);c.classList.add('pic');c.insertBefore(box,c.firstChild);
    });
  }
  fetch('/tracklist-art.json').then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j||!j.page)return;
    page=j.page;cards();rows();
    if(list&&window.MutationObserver)new MutationObserver(rows).observe(list,{childList:true});
  }).catch(function(){});
})();
