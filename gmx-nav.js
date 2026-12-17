/* groovesmaxxing shell (shell v2, 2026-10-12). vanilla, no dependencies. the one tab bar for every page:
   home, tracklists, the raised scan button, artists, more. the search tab is gone: search is the floating
   button above the bar, and the sheet it opens reads /search-index.json (plus the tracks from every tracklist
   in /tracks-index.json), scoped to the tab the page sits under, with an "everything" chip to widen it. the
   button lifts out of the way while the follow-along bar (#gmx-now) is showing. this script is the only
   source of the bar: a page that still carries one inline loses it here. it also loads gmx-account.js, which
   paints the "sign in" or "@handle" chip into the header of every page.
   "/" and ctrl/cmd+k open the sheet, as before. a plain tap on any /search link opens it too; a modified
   click (cmd, ctrl, shift, middle) still opens /search in a tab. on /search itself the button focuses the box. */
/* halloween skin (2026-10-27 to 2026-11-01): the shell no longer loads /gmx-spooky.js; the file stays in the repo and index.html still carries its own tag for next october. */
/* language switch (2026-11-01): every page that loads the shell also gets /gmx-lang.js, the en / es circle in the header
   row and the swap of the site's own words. its dictionary file loads only for a visitor who picked another language. */
if (!document.querySelector('script[src^="/gmx-lang.js"]')) { var gmxLng = document.createElement('script'); gmxLng.src = '/gmx-lang.js?v=26'; document.head.appendChild(gmxLng); }

(function(){
'use strict';
if(window.gmxNav)return;
var ICON={
  home:'<path d="M3.8 11.2 12 4.4l8.2 6.8"/><path d="M6.2 9.4v10.1h11.6V9.4"/><path d="M10 19.5v-5.2h4v5.2"/>',
  tracklists:'<path d="M4 6.5h9"/><path d="M4 12h9"/><path d="M4 17.5h6"/><circle cx="17.5" cy="15.5" r="2.6"/><path d="M20.1 15.5V6.2l-4.4 1.3"/>',
  artists:'<circle cx="12" cy="8.6" r="3.8"/><path d="M4.6 20.2c.9-3.8 3.9-5.8 7.4-5.8s6.5 2 7.4 5.8"/>',
  more:'<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/>'
};
/* the homepage logo (logo 2026-12-04, the fgf cover mark, the same artwork as the index.html hero): three red grooves
   with night keylines, the night centre, the wave cut through the grooves, its glow, its keyline and the white wave,
   on a night disc ringed in red. the cut is a night stroke (the disc behind it is night), so it swells with the wave.
   gmx-nav.css swells the waveform and sends the grooves out in a slow ripple. */
var WAVE='6,120 30,120 48,84 68,150 88,96 108,138 120,114 132,138 152,96 172,150 192,84 210,120 234,120';
var MARK='<svg viewBox="0 0 240 240" aria-hidden="true"><defs><filter id="gx-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>'+
  '<g class="gx-r gx-r3" fill="none"><circle cx="120" cy="120" r="107.4" stroke="#0B0B0D" stroke-width="3.4"/><circle cx="120" cy="120" r="104" stroke="#FF1E24" stroke-width="5"/></g>'+
  '<g class="gx-r gx-r2" fill="none"><circle cx="120" cy="120" r="79.4" stroke="#0B0B0D" stroke-width="3.4"/><circle cx="120" cy="120" r="76" stroke="#FF1E24" stroke-width="5"/></g>'+
  '<g class="gx-r" fill="none"><circle cx="120" cy="120" r="51.4" stroke="#0B0B0D" stroke-width="3.4"/><circle cx="120" cy="120" r="48" stroke="#FF1E24" stroke-width="5"/></g>'+
  '<circle cx="120" cy="120" r="18" fill="#0B0B0D"/>'+
  '<polyline class="gx-wv" points="'+WAVE+'" fill="none" stroke="#0B0B0D" stroke-width="21.8" stroke-linecap="round" stroke-linejoin="round"/>'+
  '<polyline class="gx-wv" points="'+WAVE+'" fill="none" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" filter="url(#gx-glow)"/>'+
  '<polyline class="gx-wv" points="'+WAVE+'" fill="none" stroke="#0B0B0D" stroke-opacity=".8" stroke-width="10.4" stroke-linecap="round" stroke-linejoin="round"/>'+
  '<polyline class="gx-wv" points="'+WAVE+'" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var TABS=[['/','home'],['/tracklists/','tracklists'],['/scan','scan'],['/artists','artists'],['/more','more']];
var path=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/');
function under(p){return path===p||path.indexOf(p+'/')===0;}
/* the active-state rules: which tab a page sits under */
function tabOf(){
  if(document.body&&document.body.classList.contains('gmx-404'))return null; /* the 404 page sits under no tab, whatever path it was served at */
  if(path==='/')return 'home';
  if(path==='/scan')return 'scan';
  if(under('/sets')||under('/tracklists')||path==='/interviews'||path==='/radio'||path==='/open-ids')return 'tracklists';
  if(under('/artists')||under('/labels')||path==='/roster'||path==='/badges')return 'artists';
  if(under('/more')||under('/newsletter')||under('/upcoming')||path==='/events'||path==='/calendar'||path==='/moods'||path==='/tours'||path==='/venues'||path==='/friday'||path==='/picks'||path==='/exchange'||path==='/dj-support'||path==='/privacy'||path==='/terms'||path==='/crate'||path==='/search')return 'more';
  return null;
}
var tab=tabOf();
function smooth(){try{return window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}catch(e){return 'smooth'}}
function buildTabs(){
  var old=document.querySelectorAll('.gmx-tabs');for(var i=0;i<old.length;i++)old[i].parentNode.removeChild(old[i]);
  var nav=document.createElement('nav');nav.className='gmx-tabs';nav.setAttribute('aria-label','app tabs');
  var ul=document.createElement('ul');
  TABS.forEach(function(t){
    var li=document.createElement('li'),a=document.createElement('a');
    a.href=t[0];if(tab===t[1])a.setAttribute('aria-current','page');
    if(t[1]==='scan'){li.className='gmx-scan';a.innerHTML='<span class="gmx-disc">'+MARK+'</span>scan';a.setAttribute('aria-label','scan what is playing')}
    else a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICON[t[1]]+'</svg>'+t[1];
    if(t[1]==='scan'&&tab==='scan')a.addEventListener('click',function(e){var go=document.getElementById('go');if(!go)return;e.preventDefault();go.click();try{go.scrollIntoView({block:'center',behavior:smooth()})}catch(x){}});
    li.appendChild(a);ul.appendChild(li);
  });
  nav.appendChild(ul);document.body.appendChild(nav);
  /* a skip link for keyboard and screen reader users. the href is the fallback; a click resolves the real target (skipTarget) */
  if(!document.querySelector('.gmx-skip')){var main=document.querySelector('main')||document.querySelector('.wrap');if(main){if(!main.id)main.id='gmx-main';var sk=document.createElement('a');sk.className='gmx-skip';sk.href='#'+main.id;sk.textContent='skip to content';document.body.insertBefore(sk,document.body.firstChild);}}
}
/* the skip link lands past the header: the back row (.top or .gmx-top, where gmx-account.js mounts the header row after
   this runs) sits inside .wrap, so the target is the first visible element after it, resolved at click time */
function shown(n){return !!n&&!n.hidden&&n.getClientRects().length>0}
function after(el){var n=el&&el.nextElementSibling;while(n&&!shown(n))n=n.nextElementSibling;return n}
function skipTarget(){
  var m=document.querySelector('main,[role="main"]');if(shown(m))return m;
  /* the homepage has no back row: its header is header.hero, and the first .wrap can be a hidden band (next up) */
  return after(document.querySelector('.wrap > .top, .wrap > .gmx-top'))||after(document.querySelector('body > header.hero'))||[].filter.call(document.querySelectorAll('.wrap'),shown)[0]||null;
}
document.addEventListener('click',function(e){
  var sk=e.target.closest&&e.target.closest('a.gmx-skip');if(!sk)return;
  var t=skipTarget();if(!t)return;
  e.preventDefault();
  if(!t.hasAttribute('tabindex')){t.setAttribute('tabindex','-1');t.classList.add('gmx-skip-to')}
  try{t.focus({preventScroll:true})}catch(x){t.focus()}
  try{t.scrollIntoView({block:'start'})}catch(x){}
});
/* the wide-screen nav (over 1024px there is no tab bar): the same tab links, minus home (the header logo is home),
   as a slim row in the header (.gmx-hdr, painted by gmx-account.js). gmx-nav.css hides it at 1024px and under. */
function buildHnav(){
  if(document.querySelector('.gmx-hnav'))return true;
  var r=document.querySelector('.gmx-hdr');if(!r)return false;
  var nav=document.createElement('nav');nav.className='gmx-hnav';nav.setAttribute('aria-label','site');
  TABS.forEach(function(t){if(t[1]==='home')return;var a=document.createElement('a');a.href=t[0];a.textContent=t[1];if(tab===t[1])a.setAttribute('aria-current','page');nav.appendChild(a)});
  var m=r.querySelector('.gmx-hmark');r.insertBefore(nav,m?m.nextSibling:r.firstChild);
  return true;
}
function watchHdr(){
  if(buildHnav()||!window.MutationObserver)return;
  var mo=new MutationObserver(function(){if(buildHnav()){mo.disconnect();clearTimeout(t)}});
  mo.observe(document.body,{childList:true,subtree:true});
  var t=setTimeout(function(){mo.disconnect()},10000);
}
/* ---- the search sheet ---- */
var KIND={artist:['artists','🎤'],track:['tracks','🎵'],label:['labels','🏷️'],set:['sets','▶️'],tracklist:['tracklists','🎧'],talk:['talks','🎙️'],issue:['newsletter','📨']};
var ORDER=['artist','track','label','set','tracklist','talk','issue'],PER=4,MAX=16,RECENT='gmx_quick_recent';
/* what each tab narrows the sheet to. the other tabs are everything. */
var SCOPE={tracklists:{label:'tracklists',kinds:['set','tracklist','track']},artists:{label:'artists',kinds:['artist','label']}};
var scope=SCOPE[tab]?SCOPE[tab].kinds:null;
var index=null,loading=null,opener=null,lit=-1,rows=[],timer=null,sheet,box,res,hint,recent,count,chips,msg;
function fold(t){return (t||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim()}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* the highlighter: one pass over the raw string, longest word first, every piece escaped on its own, so a later word
   never matches inside an earlier <mark> or an &amp; (search.html keeps a copy of this for its first paint) */
function hl(s,terms){
  s=String(s==null?'':s);
  var ts=(terms||[]).filter(function(t){return t&&t.length>1}).sort(function(a,b){return b.length-a.length}).map(function(t){return t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')});
  if(!ts.length)return esc(s);
  return s.split(new RegExp('('+ts.join('|')+')','ig')).map(function(p,i){return i%2?'<mark>'+esc(p)+'</mark>':esc(p)}).join('');
}
var mark=hl;
function score(it,terms){var k=it.k,n=fold(it.n),s=0;for(var i=0;i<terms.length;i++){var t=terms[i];if(k.indexOf(t)<0)return 0;s+=n.indexOf(t)===0?3:n.indexOf(t)>-1?2:1}return s}
function tracks(j){
  return ((j&&j.rows)||[]).filter(function(r){return r.q&&!/^id\b/.test(r.q)}).map(function(r){return {t:'track',n:r.n,s:(r.set||'')+(r.at?' · '+r.at:''),u:r.u,k:r.q+' '+fold(r.set)}});
}
function load(){
  if(index)return Promise.resolve(index);
  if(!loading)loading=Promise.all([
    fetch('/search-index.json').then(function(r){return r.json()}),
    fetch('/tracks-index.json').then(function(r){return r.json()}).catch(function(){return null})
  ]).then(function(a){index={items:a[0].items.concat(tracks(a[1]))};return index}).catch(function(){loading=null;return null});
  return loading;
}
function getRecent(){try{var a=JSON.parse(localStorage.getItem(RECENT)||'[]');return Array.isArray(a)?a.slice(0,5):[]}catch(e){return []}}
function remember(q){q=q.trim();if(!q)return;try{var a=getRecent().filter(function(x){return x!==q});a.unshift(q);localStorage.setItem(RECENT,JSON.stringify(a.slice(0,5)))}catch(e){}}
function build(){
  sheet=document.createElement('div');sheet.className='gmx-quick';sheet.hidden=true;
  var sc=SCOPE[tab]?'<button type="button" class="gmx-quick-chip" data-scope="tab" aria-pressed="true">'+SCOPE[tab].label+'</button><button type="button" class="gmx-quick-chip" data-scope="all" aria-pressed="false">everything</button>':'<button type="button" class="gmx-quick-chip" data-scope="all" aria-pressed="true">everything</button>';
  sheet.innerHTML='<div class="gmx-quick-back" data-close></div>'+
    '<div class="gmx-quick-panel" role="dialog" aria-modal="true" aria-label="search">'+
      '<div class="gmx-quick-top"><input type="search" class="gmx-quick-box" placeholder="'+(SCOPE[tab]?'search the '+SCOPE[tab].label+'…':'artist, set, label, sound…')+'" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="search the site" role="combobox" aria-expanded="false" aria-controls="gmx-quick-res" aria-autocomplete="list">'+
      '<button type="button" class="gmx-quick-x" data-close aria-label="close search">×</button></div>'+
      '<div class="gmx-quick-scope" role="group" aria-label="search in"><span class="gmx-quick-rl">in</span>'+sc+'</div>'+
      '<div class="gmx-quick-recent"></div>'+
      '<div class="gmx-quick-msg"></div>'+
      '<div class="gmx-quick-res" id="gmx-quick-res" role="listbox" aria-label="results"></div>'+
      '<p class="gmx-quick-count" aria-live="polite"></p>'+
      '<a class="gmx-quick-all" href="/search">full search →</a>'+
    '</div>';
  document.body.appendChild(sheet);
  box=sheet.querySelector('.gmx-quick-box');res=sheet.querySelector('.gmx-quick-res');hint=sheet.querySelector('.gmx-quick-all');recent=sheet.querySelector('.gmx-quick-recent');count=sheet.querySelector('.gmx-quick-count');chips=sheet.querySelector('.gmx-quick-scope');msg=sheet.querySelector('.gmx-quick-msg');
  sheet.addEventListener('click',function(e){
    if(e.target.closest('[data-close]'))close();
    var s=e.target.closest('[data-scope]');if(s){setScope(s.getAttribute('data-scope'));run();box.focus();return}
    var r=e.target.closest('[data-q]');if(r){box.value=r.getAttribute('data-q');run();box.focus()}
  });
  box.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(run,60)});
  box.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){e.preventDefault();light(Math.min(lit+1,rows.length-1))}
    else if(e.key==='ArrowUp'){e.preventDefault();light(Math.max(lit-1,-1))}
    else if(e.key==='Enter'){e.preventDefault();var t=rows[lit]||null;remember(box.value);if(t)location.href=t.getAttribute('href');else if(box.value.trim())location.href='/search?q='+encodeURIComponent(box.value.trim())}
  });
  res.addEventListener('click',function(){remember(box.value)});
}
function setScope(which){
  scope=which==='tab'&&SCOPE[tab]?SCOPE[tab].kinds:null;
  [].slice.call(chips.querySelectorAll('[data-scope]')).forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-scope')===which?'true':'false')});
}
function light(i){
  lit=i;rows.forEach(function(r,n){r.classList.toggle('lit',n===i);r.setAttribute('aria-selected',n===i?'true':'false')});
  if(i>-1&&rows[i]){box.setAttribute('aria-activedescendant',rows[i].id);rows[i].scrollIntoView({block:'nearest'})}else box.removeAttribute('aria-activedescendant');
}
function drawRecent(){
  var a=getRecent();
  recent.innerHTML=a.length?'<span class="gmx-quick-rl">recent</span>'+a.map(function(q){return '<button type="button" class="gmx-quick-chip" data-q="'+esc(q)+'">'+esc(q)+'</button>'}).join(''):'';
  recent.hidden=!a.length||!!box.value;
}
function run(){
  var v=fold(box.value),terms=v.split(' ').filter(Boolean);
  hint.href=terms.length?'/search?q='+encodeURIComponent(box.value.trim()):'/search';
  drawRecent();
  if(!terms.length){res.innerHTML='';msg.innerHTML='';rows=[];lit=-1;count.textContent='';box.setAttribute('aria-expanded','false');box.removeAttribute('aria-activedescendant');return}
  load().then(function(j){
    if(fold(box.value)!==v)return;
    if(!j){res.innerHTML='';rows=[];lit=-1;msg.innerHTML='<p class="gmx-quick-none">the index did not load. try the full search.</p>';count.textContent='';box.setAttribute('aria-expanded','false');box.removeAttribute('aria-activedescendant');return}
    var hits={},total=0,outside=0;
    j.items.forEach(function(it){var sc=score(it,terms);if(!sc)return;if(scope&&scope.indexOf(it.t)<0){outside++;return}(hits[it.t]=hits[it.t]||[]).push([sc,it]);total++});
    var out='',n=0;
    ORDER.forEach(function(k){
      var h=hits[k];if(!h||!h.length||n>=MAX)return;
      h.sort(function(a,b){return b[0]-a[0]||a[1].n.localeCompare(b[1].n)});
      out+='<div role="group" aria-labelledby="gmx-quick-g'+k+'"><div class="gmx-quick-grp" id="gmx-quick-g'+k+'">'+KIND[k][0]+'<span>'+h.length+'</span></div>';
      h.slice(0,PER).forEach(function(p){if(n>=MAX)return;var it=p[1];out+='<a class="gmx-quick-hit" role="option" id="gmx-quick-'+(n++)+'" href="'+esc(it.u)+'"><span class="k" aria-hidden="true">'+KIND[k][1]+'</span><span class="n">'+mark(it.n,terms)+'</span><span class="s">'+mark(it.s,terms)+'</span></a>'});
      out+='</div>';
    });
    /* the no-result line sits outside the listbox (.gmx-quick-msg), which holds only groups of options */
    msg.innerHTML=out?'':'<p class="gmx-quick-none">'+(outside?'nothing in the '+SCOPE[tab].label+' for that, but '+outside+' elsewhere. <button type="button" class="gmx-quick-chip" data-scope="all">search everything</button>':'nothing for that. fewer letters, or the full search.')+'</p>';
    res.innerHTML=out;
    rows=[].slice.call(res.querySelectorAll('.gmx-quick-hit'));light(rows.length?0:-1);
    box.setAttribute('aria-expanded',rows.length?'true':'false');
    count.textContent=total?(total+' result'+(total===1?'':'s')+(total>rows.length?', the first '+rows.length+' here':'')+(scope&&outside?' · '+outside+' more in everything':'')):'';
  });
}
function open(from){
  if(path==='/search'){var q=document.getElementById('q');if(q){q.focus();try{q.scrollIntoView({block:'center'})}catch(e){}}return}
  if(!sheet)build();
  opener=from||document.activeElement;
  sheet.hidden=false;document.documentElement.classList.add('gmx-quick-open');
  box.value='';run();load();
  setTimeout(function(){box.focus()},20);
}
function close(){
  if(!sheet||sheet.hidden)return;
  sheet.hidden=true;document.documentElement.classList.remove('gmx-quick-open');
  if(opener&&opener.focus)try{opener.focus()}catch(e){}
}
function typing(t){return t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable)}
document.addEventListener('click',function(e){
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  var a=e.target.closest('a[href="/search"],a[href="/search.html"],[data-gmx-quick]');
  if(!a||a.closest('.gmx-quick')||path==='/search')return;
  e.preventDefault();open(a);
});
/* keep Tab inside the open sheet (it is aria-modal): wrap from the last control to the first and back. the list of
   controls is read again on every press, because the results change while typing */
function trap(e){
  var pn=sheet.querySelector('.gmx-quick-panel');if(!pn)return;
  var f=[].slice.call(pn.querySelectorAll('input,button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')).filter(function(x){return x.getClientRects().length>0});
  if(!f.length)return;
  var a=document.activeElement,first=f[0],last=f[f.length-1];
  if(!pn.contains(a)){e.preventDefault();(e.shiftKey?last:first).focus()}
  else if(e.shiftKey&&a===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&a===last){e.preventDefault();first.focus()}
}
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&sheet&&!sheet.hidden){e.preventDefault();close();return}
  if(e.key==='Tab'&&sheet&&!sheet.hidden){trap(e);return}
  if((e.key==='k'||e.key==='K')&&(e.metaKey||e.ctrlKey)){e.preventDefault();if(sheet&&!sheet.hidden)close();else open();return}
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!typing(e.target)&&!(sheet&&!sheet.hidden)){e.preventDefault();open()}
});
/* the floating search button, and the lift while the follow-along bar is on. the pages that already have a
   search box of their own go without it, and html.gmx-fab-on tells gmx-nav.css to end the page above it. */
var NOFAB=['/artists','/sets','/search','/radio'];
function buildFab(){
  var old=document.querySelector('.gmx-fab');if(old)old.parentNode.removeChild(old);
  if(NOFAB.indexOf(path)>-1)return;
  document.documentElement.classList.add('gmx-fab-on');
  var b=document.createElement('button');b.type='button';b.className='gmx-fab';b.setAttribute('aria-label','search the site');b.setAttribute('data-gmx-quick','');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICON.search+'</svg>';
  /* no click listener of its own: the document click handler above opens the sheet for [data-gmx-quick] */
  document.body.appendChild(b);
}
function watchNow(){
  var html=document.documentElement;
  function sync(el){html.classList.toggle('gmx-nowon',!!el&&el.classList.contains('on'))}
  function arm(el){sync(el);new MutationObserver(function(){sync(el)}).observe(el,{attributes:true,attributeFilter:['class']})}
  var now=document.getElementById('gmx-now');
  if(now){arm(now);return}
  if(!window.MutationObserver)return;
  var mo=new MutationObserver(function(){var el=document.getElementById('gmx-now');if(el){mo.disconnect();arm(el)}});
  mo.observe(document.body,{childList:true});
}
function loadAccount(){
  if(window.gmxAccount||document.querySelector('script[src^="/gmx-account.js"]'))return;
  var s=document.createElement('script');s.src='/gmx-account.js?v=23';s.defer=true;document.head.appendChild(s);
}
/* the service worker on every page that carries the shell (contract C4, 2026-11-09): register /sw.js once, after load
   and idle, unless this page (one of the inline snippets) or an earlier visit already did. inside the installed app
   the page also asks the worker for its precache top-up, so a drive-by browser visit does not pay for it. */
function regSW(){
  if(!('serviceWorker' in navigator)||window.gmxSWReg)return;
  window.gmxSWReg=true;
  function app(){try{return navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)}catch(e){return false}}
  function go(){
    var sw=navigator.serviceWorker;
    sw.getRegistration().then(function(r){return r||sw.register('/sw.js')}).then(function(r){
      if(!app()||!r)return;
      var w=r.active||sw.controller;if(w)try{w.postMessage({gmx:'topup'})}catch(e){}
    }).catch(function(){});
  }
  function idle(){if(window.requestIdleCallback)requestIdleCallback(go,{timeout:5000});else setTimeout(go,1500)}
  if(document.readyState==='complete')idle();else window.addEventListener('load',idle);
}
function mount(){
  if(document.querySelector('meta[http-equiv="refresh"]'))return;
  buildTabs();buildFab();watchNow();loadAccount();watchHdr();regSW();
  /* service names in links become logos (2026-12-16). its own file, so the marks are fetched once and cached */
  var lg=document.createElement('script');lg.src='/gmx-logos.js?v=1';lg.defer=true;document.head.appendChild(lg);
}
if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);
window.gmxQuick={open:open,close:close};
window.gmxNav={tab:tab,open:open,close:close,mark:MARK,icon:ICON,hl:hl,esc:esc};
})();
