/* pictures on the last text-first pages (2026-12-16, G-MO: pictures everywhere, the picture is the whole row).
   badges and coachella rows sit on their artist's still. a calendar card gets a banner from the first artist on
   its bill who has one. a newsletter issue shows the covers inside it. the studio opens on our own posts. the
   about page's lanes and series carry our own playlist covers. every picture comes from a list the site already
   keeps, nothing is fetched from anywhere new. a row or card with no picture stays as it was, or becomes a name
   card on the red grooves where the row is only a name. */
(function(){
  if(!window.fetch)return;
  var D=document,YT='https://i.ytimg.com/vi/',SC='https://i.scdn.co/image/',CV='/media/covers/';
  var badges=D.querySelectorAll('.bsec a.drow[href^="/artists/"]'),
      acts=D.querySelectorAll('.cgh .act'),
      cal=D.querySelectorAll('article.ev[data-n]'),
      issues=D.querySelectorAll('.issues a.issue'),
      looks=D.getElementById('looks'),
      lanes=D.querySelectorAll('.lanes .lane'),series=D.querySelectorAll('.series .serie');
  if(!badges.length&&!acts.length&&!cal.length&&!issues.length&&!looks&&!lanes.length&&!series.length)return;
  var GROOVES='radial-gradient(circle at 86% 50%,rgba(255,28,2,.8) 0 4px,transparent 5px 13px,rgba(255,28,2,.45) 14px 16px,transparent 17px 27px,rgba(255,28,2,.3) 28px 30px,transparent 31px 42px,rgba(255,28,2,.18) 43px 45px,transparent 46px)';
  var st=D.createElement('style');
  st.textContent='.gpa-pic{position:relative;isolation:isolate;overflow:hidden}'
    +'.gpa-pic>img.gpa-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}'
    +'.gpa-pic::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(11,11,13,.93) 0%,rgba(11,11,13,.78) 55%,rgba(11,11,13,.36) 100%)}'
    +'.gpa-pic.gpa-nm{background:#121215 '+GROOVES+'}.gpa-pic.gpa-nm::before{display:none}'
    +'.bsec a.drow.gpa-pic{min-height:60px;padding:10px 14px;margin:5px 0;border-radius:12px;border-bottom:0;align-items:center}'
    +'.bsec a.drow.gpa-pic .dn{font-weight:800;text-shadow:0 1px 8px rgba(0,0,0,.8)}'
    +'.bsec a.drow.gpa-pic .dm{color:#e4e4df;text-shadow:0 1px 6px rgba(0,0,0,.8)}'
    +'.cgh .act.gpa-pic{min-height:108px;border-color:#2a2a30}'
    +'.cgh .act.gpa-pic::before{background:linear-gradient(180deg,rgba(11,11,13,.5) 0%,rgba(11,11,13,.82) 60%,rgba(11,11,13,.94) 100%)}'
    +'.cgh .act.gpa-pic h3,.cgh .act.gpa-pic .ds{text-shadow:0 1px 8px rgba(0,0,0,.85)}'
    +'.cgh .act.gpa-pic .ds{color:#e4e4df}'
    +'.gpa-ban{display:block;overflow:hidden;background:#16161a}'
    +'.gpa-ban img{width:100%;height:100%;object-fit:cover;display:block}'
    +'article.ev.gpa-has{overflow:hidden}article.ev.gpa-has>.gpa-ban{margin:-18px -20px 12px;aspect-ratio:16/6;flex:none}'
    +'.lane.gpa-has{overflow:hidden}.lane.gpa-has>.gpa-ban{margin:-30px -26px 8px;aspect-ratio:16/8;flex:none}'
    +'.serie>.gpa-ban{aspect-ratio:16/8;border-radius:12px;margin:0 0 12px}'
    +'a.issue.gpa-has{overflow:hidden}'
    +'.gpa-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;margin:-22px -24px 16px;background:#0b0b0d}'
    +'.gpa-strip img{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#16161a}'
    +'.gpa-posts{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory;margin:10px 0 0;padding-bottom:2px}'
    +'.gpa-posts::-webkit-scrollbar{display:none}'
    +'.gpa-posts a{flex:0 0 22%;scroll-snap-align:start;border-radius:12px;overflow:hidden;background:#16161a;aspect-ratio:4/5;display:block}'
    +'.gpa-posts img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .3s}.gpa-posts a:hover img{transform:scale(1.04)}'
    +'@media(max-width:640px){.gpa-posts{margin-left:-16px;margin-right:-16px;padding-left:16px;padding-right:16px}.gpa-posts a{flex-basis:46%}}';
  D.head.appendChild(st);
  function ytok(i){return /^[A-Za-z0-9_-]{11}$/.test(i||'')}
  function slugOf(a){return a?(a.getAttribute('href')||'').replace(/^\/(artists|labels)\//,'').replace(/[?#].*$/,''):''}
  function pic(src,cls,gone){
    var im=new Image();
    im.className=cls||'';im.alt='';im.loading='lazy';im.decoding='async';
    im.onerror=function(){if(im.parentNode)im.parentNode.removeChild(im);if(gone)gone()};
    im.onload=function(){if(/ytimg/.test(src)&&im.naturalWidth<=120)im.onerror()};
    im.src=src;return im;
  }
  /* a row or card that sits on a still. name=true turns a row with no still into a name card */
  function onStill(el,id,name){
    if(el.classList.contains('gpa-pic'))return;
    if(!ytok(id)){if(name)el.classList.add('gpa-pic','gpa-nm');return}
    el.classList.add('gpa-pic');
    el.insertBefore(pic(YT+id+'/mqdefault.jpg','gpa-bg',function(){if(name)el.classList.add('gpa-nm');else el.classList.remove('gpa-pic')}),el.firstChild);
  }
  function banner(el,src){
    var box=D.createElement('span');
    box.className='gpa-ban';box.setAttribute('aria-hidden','true');
    box.appendChild(pic(src,'',function(){el.classList.remove('gpa-has');if(box.parentNode)box.parentNode.removeChild(box)}));
    el.classList.add('gpa-has');el.insertBefore(box,el.firstChild);
  }
  function get(u,f){fetch(u).then(function(r){return r.ok?r.json():null}).then(function(j){if(j)f(j)}).catch(function(){})}

  if(badges.length||acts.length||cal.length)get('/tracklist-art.json',function(j){
    var page=j.page||{},label=j.label||{};
    [].forEach.call(badges,function(r){onStill(r,page[slugOf(r)],true)});
    [].forEach.call(acts,function(c){
      var a=c.querySelector('h3 a[href^="/artists/"],h3 a[href^="/labels/"]');
      if(!a)return;
      var s=slugOf(a),id=/^\/labels\//.test(a.getAttribute('href'))?(label[s]||[])[0]:page[s];
      onStill(c,id,false);
    });
    [].forEach.call(cal,function(c){
      var links=c.querySelectorAll('a[href^="/artists/"]'),id='';
      for(var i=0;i<links.length&&!id;i++){var v=page[slugOf(links[i])];if(ytok(v))id=v}
      if(id)banner(c,YT+id+'/mqdefault.jpg');
    });
  });

  if(issues.length)get('/chart-art.json',function(j){
    var map=j.issue||{};
    [].forEach.call(issues,function(a){
      var k=(a.getAttribute('href')||'').replace(/\/+$/,'').split('/').pop(),ids=map[k];
      if(!ids||!ids.length)return;
      var box=D.createElement('span');
      box.className='gpa-strip';box.setAttribute('aria-hidden','true');
      ids.slice(0,4).forEach(function(h){
        if(!/^[A-Za-z0-9]{40}$/.test(h))return;
        box.appendChild(pic(SC+h.replace(/^ab67616d0000b273/,'ab67616d00001e02'),''));
      });
      if(!box.children.length)return;
      a.classList.add('gpa-has');a.insertBefore(box,a.firstChild);
    });
  });

  if(looks)get('/posts/index.json',function(j){
    if(!Array.isArray(j)||!j.length)return;
    var row=D.createElement('div');
    row.className='gpa-posts';
    j.slice(0,8).forEach(function(p){
      if(!/^\/posts\/[A-Za-z0-9._\/-]+\.(webp|jpg|png)$/.test(p.cover||'')||!/^\/posts\/[A-Za-z0-9._\/-]+\/$/.test(p.url||''))return;
      var a=D.createElement('a');
      a.href=p.url;a.setAttribute('aria-label',String(p.title||'one of our posts'));
      a.appendChild(pic(p.cover,'',function(){if(a.parentNode)a.parentNode.removeChild(a)}));
      row.appendChild(a);
    });
    var head=D.querySelector('header.mast')||D.querySelector('header');
    if(row.children.length&&head&&head.parentNode)head.parentNode.insertBefore(row,head);
  });

  var LANE={'lane-vibes':CV+'good-vibe-juice.jpg','lane-bumpy':CV+'bumpy.jpg','lane-nonspoty':CV+'contraband-grooves.jpg'};
  [].forEach.call(lanes,function(l){
    for(var k in LANE)if(l.classList.contains(k)){banner(l,LANE[k]);break}
  });
  var SERIE={'fresh grooves friday':CV+'new-releases.jpg','contraband of the week':CV+'contraband-grooves.jpg','events radar':YT+'Z7Mr3_CfSqg/mqdefault.jpg'};
  [].forEach.call(series,function(s){
    var h=s.querySelector('h3'),src=h?SERIE[(h.textContent||'').trim().toLowerCase()]:'';
    if(src)banner(s,src);
  });
})();
