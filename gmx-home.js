/* the home page blocks that fill themselves (home v2, 2026-12-09): newest tracklists, open ids, our posts,
   in the news. index.html only. every block keeps its plain links when a fetch fails */
(function(){
/* home v2 (2026-12-09): the blocks that fill themselves. every one keeps its plain links when a fetch fails */
if(!window.fetch)return;
var M=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n}
function day(d){var p=String(d||'').split('-');return p.length===3?(+p[2])+' '+M[(+p[1]||1)-1]:''}
function json(u){return fetch(u).then(function(r){if(!r.ok)throw r.status;return r.json()})}
/* a set picture behind a row (2026-12-16): the still sits under a dark fade so the name stays readable.
   a still that fails to load takes itself out and the row reads as before */
/* id: a youtube still's id, or an artist's own photo when their page has no video (2026-12-31) */
function pic(a,id){var ph=/^\/media\/artists\/[a-z0-9-]+\.jpg$/.test(id||'');if(!ph&&!/^[A-Za-z0-9_-]{11}$/.test(id||''))return;
  var im=new Image();im.alt='';im.loading='lazy';im.decoding='async';im.className='bg';
  im.onerror=function(){if(im.parentNode)im.parentNode.removeChild(im);a.classList.remove('pic')};
  im.src=ph?id:'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';a.classList.add('pic');a.insertBefore(im,a.firstChild)}
var artP=null;function art(){return artP||(artP=json('/tracklist-art.json').catch(function(){return {}}))}
function soon(sec,fn){if(!sec)return;if(!('IntersectionObserver' in window))return fn();
  var io=new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting})){io.disconnect();fn()}},{rootMargin:'400px 0px'});io.observe(sec)}

/* newest tracklists: the fresh.html way. the hub's rows sorted by data-up (when each page was first published,
   written by tracklistpage.py), not the hub's own order, which goes by the day the set happened. six, each with
   its share card */
var ul=document.getElementById('newest'),tl=document.getElementById('tl');
if(ul)fetch('/tracklists/').then(function(r){return r.ok?r.text():''}).then(function(t){
  var doc=new DOMParser().parseFromString(t,'text/html'),rows=[];
  [].slice.call(doc.querySelectorAll('tr[data-src]')).map(function(tr,i){return {tr:tr,i:i,up:+tr.getAttribute('data-up')||0}})
  .sort(function(x,y){return y.up-x.up||x.i-y.i}).some(function(o){
    var tr=o.tr,a=tr.querySelector('a.hrow'),slug=a&&a.getAttribute('href');
    if(!slug||!/^[a-z0-9-]+$/.test(slug))return false;
    var ct=tr.querySelector('td.ct'),dt=ct&&ct.querySelector('.dt'),when=dt?dt.textContent.trim():'';
    rows.push({slug:slug,artist:((a.querySelector('b')||{}).textContent||'').trim(),ev:((a.querySelector('i')||{}).textContent||'').trim(),
      cnt:ct?ct.textContent.replace(when,'').trim():'',when:when});
    return rows.length===6;
  });
  if(!rows.length)throw 0;
  [].slice.call(ul.querySelectorAll('.skel')).forEach(function(n){n.parentNode.removeChild(n)});
  var fb=ul.querySelector('.fallback');fb=fb&&fb.parentNode;
  rows.forEach(function(x){
    var li=el('li'),a=el('a','tlc'),ph=el('span','ph nm'),img=el('span','nmt',x.artist),meta=el('span','meta'),ct=el('span','ct');
    var ar=el('span','ar',x.artist),evn=el('span','ev',x.ev);
    a.href='/tracklists/'+x.slug;a.setAttribute('aria-label',x.artist+(x.ev?', '+x.ev:''));
    /* until its still loads the card is the artist's name on the red grooves (2026-12-17). the share card it used
       to show was cropped to fit and cut long names */
    img.setAttribute('translate','no');img.setAttribute('aria-hidden','true');x.img=img;x.ph=ph;
    ar.setAttribute('translate','no');evn.setAttribute('translate','no');
    ct.appendChild(el('span','',x.cnt));ct.appendChild(el('b','',x.when));
    ph.appendChild(img);meta.appendChild(ar);meta.appendChild(evn);meta.appendChild(ct);a.appendChild(ph);a.appendChild(meta);li.appendChild(a);
    ul.insertBefore(li,fb);
  });
  if(fb)fb.parentNode.removeChild(fb);
  /* the set's own video still, when the page has a video. the id comes from tracklist-art.json (built from the
     pages). a phone on a slow link can be handed a saved copy of that list from before a new set existed, so a set
     the list does not know is asked for its own page, which always names its video (2026-12-17). a set with no
     video, or a still that will not load, keeps the name card */
  fetch('/tracklist-art.json').then(function(r){return r.ok?r.json():{}}).catch(function(){return {}}).then(function(j){
    var yt=(j&&j.yt)||{},pt=(j&&j.photo)||{};
    rows.forEach(function(x){
      if(pt[x.slug])return photo(x,pt[x.slug]);   /* a photo saved for the set, media/sets/<slug>.jpg */
      var known=yt[x.slug];
      (known?Promise.resolve(known):fetch('/tracklists/'+x.slug).then(function(r){return r.ok?r.text():''}).then(function(t){
        var m=/youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})/.exec(t);return m?m[1]:'';
      }).catch(function(){return ''})).then(function(id){still(x,id)});
    });
  }).catch(function(){});
  function photo(x,src){
      var pic=new Image();pic.alt='';pic.decoding='async';pic.width=960;pic.height=540;
      pic.onload=function(){x.ph.classList.remove('nm');x.ph.classList.add('still');x.ph.replaceChild(pic,x.img)};
      pic.src=src;
  }
  function still(x,id){
      if(!id||!/^[A-Za-z0-9_-]{11}$/.test(id))return;
      var pic=new Image(),base='https://i.ytimg.com/vi/'+id+'/',small=false;
      pic.alt='';pic.decoding='async';pic.width=1280;pic.height=720;
      pic.onload=function(){
        /* youtube answers a missing big still with a 120px grey card: take the small one that always exists */
        if(pic.naturalWidth<=120&&!small){small=true;pic.src=base+'mqdefault.jpg';return}
        if(pic.naturalWidth<=120)return;
        x.ph.classList.remove('nm');x.ph.classList.add('still');x.ph.replaceChild(pic,x.img);
      };
      pic.src=base+'maxresdefault.jpg';
  }
}).catch(function(){if(tl)tl.classList.add('failed')});

/* open ids: the three newest sets with rows still unnamed, from open-ids.json (big, so only when the block nears the screen) */
var ids=document.getElementById('ids');
soon(ids,function(){json('/open-ids.json').then(function(j){
  var list=document.getElementById('ids-list'),stat=document.getElementById('ids-stat'),n=0;
  (j.list||[]).some(function(s){
    if(!s||!/^[a-z0-9-]+$/.test(s.slug||'')||!(s.open||[]).length)return false;
    var li=el('li'),a=el('a'),w=el('span','w');a.href='/open-ids#'+s.slug;
    var b=el('b','',s.h1||'');b.setAttribute('translate','no');w.appendChild(b);
    w.appendChild(el('span','wh',[s.where,s.when].filter(Boolean).join(', ')));
    a.appendChild(w);a.appendChild(el('span','n',s.open.length+' open'));li.appendChild(a);list.appendChild(li);
    pic(a,s.still);
    return ++n===3;
  });
  if(n)list.hidden=false;
  if(j.count&&j.sets){stat.appendChild(el('b','',String(j.count)));stat.appendChild(document.createTextNode(' open across '));
    stat.appendChild(el('b','',String(j.sets)));stat.appendChild(document.createTextNode(' sets right now'));stat.hidden=false}
}).catch(function(){})});

/* our posts: the four newest from /posts/index.json. no file or an empty one keeps the block hidden */
var ps=document.getElementById('posts');
json('/posts/index.json').then(function(a){
  if(!Array.isArray(a))return;
  var list=document.getElementById('posts-list'),n=0;
  a.some(function(p){
    if(!p||!/^\/posts\/[a-z0-9-]+\/?$/.test(p.url||'')||!/^\/posts\/[a-z0-9-]+\/[\w.-]+$/.test(p.cover||''))return false;
    var li=el('li'),lk=el('a'),cv=el('span','cv'),img=new Image(),m=el('span','m');
    lk.href=p.url;img.alt='';img.loading='lazy';img.decoding='async';img.src=p.cover;cv.appendChild(img);
    m.appendChild(el('span','t',p.title||''));
    m.appendChild(el('span','d',[day(p.date),p.slides?p.slides+(p.slides===1?' slide':' slides'):''].filter(Boolean).join(', ')));
    lk.appendChild(cv);lk.appendChild(m);li.appendChild(lk);list.appendChild(li);
    return ++n===4;
  });
  if(n)ps.hidden=false;
}).catch(function(){});

/* in the news: the five newest rows of /news/news.json, each opening its entry on /news */
var ns=document.getElementById('news');
json('/news/news.json').then(function(a){
  if(!Array.isArray(a))return;
  var list=document.getElementById('news-list'),n=0;
  a.some(function(r){
    if(!r||!/^[a-z0-9-]+$/.test(r.id||'')||!r.head)return false;
    var li=el('li'),lk=el('a');lk.href='/news#'+r.id;
    lk.appendChild(el('b','',r.head));lk.appendChild(el('span','s',[r.source,day(r.date)].filter(Boolean).join(', ')));
    li.appendChild(lk);list.appendChild(li);
    /* the story's own still when it has one, else a still from the page of an artist the headline names */
    var m=/^https:\/\/i\.ytimg\.com\/vi\/([A-Za-z0-9_-]{11})\//.exec(r.image||'');
    if(m)pic(lk,m[1]);else (function(lk,head){art().then(function(t){
      var pg=(t&&t.page)||{},h=' '+String(head).toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ',best='';
      Object.keys(pg).forEach(function(k){var nm=k.replace(/-/g,' ');
        if(nm.length>=5&&nm.length>best.length&&h.indexOf(' '+nm+' ')>-1)best=k});
      if(best)pic(lk,pg[best])})})(lk,r.head);
    return ++n===5;
  });
  if(n)ns.hidden=false;
}).catch(function(){});
})();
