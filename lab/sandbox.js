/* lab sandbox (2026-12-10): the owner rearranges and restyles the real home and scan pages, sees the real look on a
   phone, tablet or desktop width, and copies his settings back as a short summary plus json.

   how the preview works: the page is fetched, its content security policy meta is taken out, <base href="/"> and the
   probe (/lab/sandbox-probe.js) go in at the top of its head, and it loads into the iframe by srcdoc. a srcdoc frame is
   same origin, so the sandbox reaches its DOM, and it runs under this page's policy (harden_pages.py gives lab/ pages
   the inline script hashes of index.html and scan.html, the scan page hosts and google fonts). the page's own scripts
   run, so the home blocks fill as on the site.

   moves are real DOM moves (the page's scripts keep their element references). styles go in one <style id="sbx-style">
   at the end of the preview's body: for size, spacing, corner and accent changes the sandbox reads the page's own css
   rules and writes each matching rule again with the new value, same selector and same media query, so every
   breakpoint keeps its shape. fonts come from fonts.googleapis.com on demand; a new body or label font takes over the
   'Poppins' or 'Space Mono' slot, the same way gmx-fonts.css serves JetBrains Mono under the 'Space Mono' name. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var iframe=$('#pv'), frame=$('#frame'), stage=$('#stage'), panel=$('#panel'), pbody=$('#pbody');
var KEY='gmx-lab-sandbox:v1:';
var RED='#FF1C02', DEEP='#CC1400';
var PAGES={home:{file:'index.html',url:'/index.html',name:'home'},scan:{file:'scan.html',url:'/scan.html',name:'scan'}};
var VPS={phone:[390,844],tablet:[768,1024],desktop:[0,0]};

/* the fonts on offer: display grotesques, condensed faces, text faces, monos. w = the weights asked of google */
var FONTS=[
  {f:'Unbounded',g:'display grotesque',w:[400,700,900]},
  {f:'Archivo',g:'display grotesque',w:[400,600,700,900]},
  {f:'Syne',g:'display grotesque',w:[400,700,800]},
  {f:'Bricolage Grotesque',g:'display grotesque',w:[400,700,800]},
  {f:'Space Grotesk',g:'display grotesque',w:[400,500,700]},
  {f:'Big Shoulders Display',g:'condensed',w:[400,700,900]},
  {f:'Anton',g:'condensed',w:[400]},
  {f:'Bebas Neue',g:'condensed',w:[400]},
  {f:'Barlow Condensed',g:'condensed',w:[400,600,700,900]},
  {f:'Inter',g:'text',w:[400,600,700,900]},
  {f:'DM Sans',g:'text',w:[400,700,900]},
  {f:'Manrope',g:'text',w:[400,700,800]},
  {f:'JetBrains Mono',g:'mono',w:[400,600,700]},
  {f:'Space Mono',g:'mono',w:[400,700]},
  {f:'IBM Plex Mono',g:'mono',w:[400,600,700]},
  {f:'DM Mono',g:'mono',w:[400,500]}
];
var ACCENTS=[['current red',RED],['orange','#FF7A00'],['yellow','#FFD400'],['green','#22D36B'],['blue','#2E7BFF']];
var SPACING={compact:.6,normal:1,roomy:1.45};

/* labels for the blocks the panel lists. anything not named here is labelled from its own heading */
var LABELS={
  'hero:mark':'logo mark','hero:wordmark':'wordmark','hero:tagline':'tagline','hero:hero-go':'the two buttons','hero:icon-row':'social icons',
  'after:more-strip':'more on the site (links)',
  'blocks:top':'top row (back link, title)','blocks:stage':'scanner (button, status)','blocks:autobar':'auto bar','blocks:pendingbar':'waiting clips bar',
  'blocks:card':'result card','blocks:session':'tonight list','blocks:recent':'recent scans','blocks:you':'you (sign in)'
};
var LISTS={
  home:[
    {id:'main',title:'main column',sel:'main.home',items:':scope > section',hide:true},
    {id:'after',title:'after the main column',sel:'body',items:':scope > section',anchor:'body > footer',hide:true}
  ],
  scan:[{id:'blocks',title:'scan page blocks',sel:'body > .wrap',items:':scope > :not(dialog):not(script):not(style)',hide:true}],
  hero:[
    {id:'hero',title:'hero items',sel:'header.hero',items:':scope > :not(canvas):not(script):not(style)',hide:true},
    {id:'herobtn',title:'the two buttons',sel:'header.hero .hero-go',items:':scope > a',hide:true}
  ]
};

var page=null, vp='phone', doc=null, win=null, lists=[], defaults=null, st=null, undo=[], lastCoalesce='', lastCoalesceAt=0;
var pageStripes=false, fontsText=null, gcss={}, notes=[], loadSeq=0;

/* ---------- notes from the probe ---------- */
window.sbxNote=function(kind,msg){
  notes.push({kind:kind,msg:msg});
  renderNotes();
};
function renderNotes(){
  var ul=$('#notes');ul.innerHTML='';
  var shown=notes.slice(-30);
  if(!shown.length){var li=document.createElement('li');li.textContent=doc?'no script errors in the preview':'loading the page';ul.appendChild(li);return}
  shown.forEach(function(n){var li=document.createElement('li');li.className=/error|promise|console|csp/.test(n.kind)?'bad':'';li.textContent=n.kind+': '+n.msg;ul.appendChild(li)});
}

/* ---------- state ---------- */
function blank(){return {v:1,order:{},orderVp:{},items:{},hidden:[],hf:'current',bf:'current',mf:'current',wmFollow:false,hs:1,bs:1,wm:1,accent:null,stripes:null,halftone:true,spacing:'normal',radius:null}}
function clone(o){return JSON.parse(JSON.stringify(o))}
function save(){try{localStorage.setItem(KEY+page,JSON.stringify({st:st,undo:undo.slice(-60)}));localStorage.setItem(KEY+'ui',JSON.stringify({page:page,vp:vp,mode:mode}))}catch(e){}}
function restore(){
  try{var j=JSON.parse(localStorage.getItem(KEY+page)||'null');if(j&&j.st&&j.st.v===1){st=Object.assign(blank(),j.st);undo=Array.isArray(j.undo)?j.undo:[];return}}catch(e){}
  st=blank();undo=[];
}
/* every change goes through here. a run of slider moves on one control is one undo step */
function change(fn,coalesce){
  var now=Date.now();
  if(!(coalesce&&coalesce===lastCoalesce&&now-lastCoalesceAt<1200))undo.push(JSON.stringify(st));
  lastCoalesce=coalesce||'';lastCoalesceAt=now;
  if(undo.length>60)undo.shift();
  fn(st);save();syncControls();apply();
}

/* ---------- loading a page into the frame ---------- */
function load(){
  var seq=++loadSeq;doc=null;win=null;notes=[];renderNotes();
  restore();syncControls();
  fetch(PAGES[page].url,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error('the page answered '+r.status);return r.text()}).then(function(html){
    if(seq!==loadSeq)return;
    html=html.replace(/[ \t]*<meta http-equiv="Content-Security-Policy"[^>]*>\n?/i,'');
    html=html.replace(/<head>/i,'<head>\n<base href="/">\n<script src="/lab/sandbox-probe.js?v=1"></script>');
    iframe.onload=function(){if(seq===loadSeq)ready()};
    iframe.srcdoc=html;
  }).catch(function(e){window.sbxNote('error','could not load '+PAGES[page].url+': '+e.message)});
  fit();
}
function ready(){
  doc=iframe.contentDocument;win=iframe.contentWindow;
  if(!doc||!doc.body)return;
  bindEdit();
  /* browse mode: links stay put, a tap on a link in the preview would leave the sandbox (edit mode stops every tap) */
  doc.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]');
    if(!a)return;var h=a.getAttribute('href')||'';
    if(h.charAt(0)==='#'||a.hasAttribute('data-gmx-quick'))return;
    e.preventDefault();toast('links are off in the sandbox: '+h);
  },true);
  doc.addEventListener('submit',function(e){e.preventDefault();toast('forms are off in the sandbox')},true);
  detect();
  var gv=doc.querySelector('.hero .wordmark .gv');
  pageStripes=!!(gv&&/repeating-linear-gradient/.test(win.getComputedStyle(gv).backgroundImage));
  /* srcdoc fixes: gmx-nav.js and gmx-account.js read location.pathname, which is "srcdoc" in the frame, so the tab
     bar marks no tab and the scan page would get the desktop header logo the real scan page leaves out */
  var tabHref=page==='home'?'/':'/scan';
  $$('.gmx-tabs a',doc).forEach(function(a){if(a.getAttribute('href')===tabHref)a.setAttribute('aria-current','page')});
  if(!notes.length)renderNotes();
  structSig='';
  if(selId&&!itemById(selId))selId=null;
  syncControls();renderLists();apply();renderSel();
}

/* the lists the panel shows, read from the page itself */
function keyOf(el,i){
  if(el.id)return el.id;
  var c=(el.getAttribute('class')||'').trim().split(/\s+/)[0];
  if(c&&c!=='pill')return c;
  var h=el.getAttribute('href');
  if(h)return h.replace(/[^a-z0-9]+/gi,'')||('item'+i);
  return el.tagName.toLowerCase()+i;
}
function selOf(L,el,key){
  if(el.id)return '#'+el.id;
  if(L.id==='herobtn')return L.sel+' > a[href="'+el.getAttribute('href')+'"]';
  return L.sel+' > .'+key;
}
function labelOf(L,el,key){
  if(LABELS[L.id+':'+key])return LABELS[L.id+':'+key];
  var h=el.querySelector('h2,h3');
  var t=(h?h.textContent:'')||(el.querySelector('.eyebrow')||{}).textContent||el.textContent||key;
  return t.replace(/\s+/g,' ').trim().toLowerCase().slice(0,48);
}
function detect(){
  lists=[];defaults=blank();
  var defs=(page==='home'?LISTS.home.concat(LISTS.hero):LISTS.scan);
  defs.forEach(function(d){
    var c=doc.querySelector(d.sel);if(!c)return;
    var L={id:d.id,title:d.title,sel:d.sel,c:c,hide:d.hide,anchor:d.anchor,items:{},meta:{},keys:[]};
    $$(d.items,c).forEach(function(el,i){
      if(L.id==='after'&&el.closest('main'))return;
      /* the shared scripts mount their own rows into the page (the account header, the language button): not page blocks */
      if(/(^|\s)gmx-/.test(el.getAttribute('class')||''))return;
      var k=keyOf(el,i);if(L.items[k])k=k+i;
      L.items[k]=el;L.keys.push(k);
      L.meta[k]={sel:selOf(L,el,k),label:labelOf(L,el,k),pageHidden:el.hasAttribute('hidden')};
    });
    defaults.order[L.id]=L.keys.slice();
    lists.push(L);
  });
}
function orderOf(L){
  var by=st.orderVp&&st.orderVp[vp]&&st.orderVp[vp][L.id];
  var want=(by||st.order[L.id]||[]).filter(function(k){return L.items[k]});
  L.keys.forEach(function(k){if(want.indexOf(k)<0)want.push(k)});
  return want;
}
function isHidden(L,k){return st.hidden.indexOf(L.id+':'+k)>=0}

/* ---------- the move lists in the panel ---------- */
var ICO={
  grip:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>',
  up:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  down:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
};
function renderLists(){
  var keep=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.rl li')?
    {k:document.activeElement.closest('li').dataset.key,l:document.activeElement.closest('.rl').dataset.list,a:document.activeElement.dataset.a}:null;
  var a=$('#lists'),b=$('#herolists');a.innerHTML='';b.innerHTML='';
  lists.forEach(function(L){
    var box=(L.id==='hero'||L.id==='herobtn')?b:a;
    var h=document.createElement('h3');h.textContent=L.title;box.appendChild(h);
    var ul=document.createElement('ol');ul.className='rl';ul.dataset.list=L.id;
    var ord=orderOf(L);
    ord.forEach(function(k,i){
      var m=L.meta[k],li=document.createElement('li');li.dataset.key=k;
      if(isHidden(L,k))li.classList.add('off');
      if(selId===L.id+':'+k)li.classList.add('picked');
      li.innerHTML='<button type="button" class="h" data-a="drag"></button><span class="lb"></span>'+
        '<button type="button" class="ab" data-a="up"></button><button type="button" class="ab" data-a="down"></button>'+
        (L.hide?'<button type="button" class="ab vis" data-a="vis"></button>':'');
      var hb=li.querySelector('.h');hb.innerHTML=ICO.grip;hb.setAttribute('aria-label','drag '+m.label+' to move it');
      var lb=li.querySelector('.lb');lb.textContent=m.label;
      var sm=document.createElement('small');sm.textContent=m.sel.replace(/^body > \.wrap > |^header\.hero > /,'')+(m.pageHidden?', shows when it has data':'');lb.appendChild(sm);
      var up=li.querySelector('[data-a="up"]'),dn=li.querySelector('[data-a="down"]');
      up.innerHTML=ICO.up;dn.innerHTML=ICO.down;up.setAttribute('aria-label','move '+m.label+' up');dn.setAttribute('aria-label','move '+m.label+' down');
      up.disabled=i===0;dn.disabled=i===ord.length-1;
      var v=li.querySelector('.vis');if(v){var off=isHidden(L,k);v.textContent=off?'show':'hide';v.setAttribute('aria-pressed',off?'true':'false');v.setAttribute('aria-label',(off?'show ':'hide ')+m.label)}
      ul.appendChild(li);
    });
    ul.addEventListener('click',function(e){
      var lbl=e.target.closest('.lb');
      if(lbl){select(L.id+':'+lbl.closest('li').dataset.key,true);return}
      var btn=e.target.closest('button');if(!btn)return;var li=btn.closest('li'),k=li.dataset.key,act=btn.dataset.a;
      if(act==='up'||act==='down'){
        var o=orderOf(L),i=o.indexOf(k),j=act==='up'?i-1:i+1;if(j<0||j>=o.length)return;
        o.splice(i,1);o.splice(j,0,k);
        change(function(s){setOrder(s,L,o,k)});
        renderLists();refocus(L.id,k,act);
      }else if(act==='vis'){
        var id=L.id+':'+k;
        change(function(s){var p=s.hidden.indexOf(id);if(p>=0)s.hidden.splice(p,1);else s.hidden.push(id)});
        renderLists();refocus(L.id,k,'vis');
      }
    });
    $$('.h',ul).forEach(function(hb){drag(hb,ul,L)});
    box.appendChild(ul);
  });
  if(keep)refocus(keep.l,keep.k,keep.a);
}
function refocus(l,k,a){var b=$('.rl[data-list="'+l+'"] li[data-key="'+k+'"] [data-a="'+a+'"]');if(b&&!b.disabled)b.focus();else{var h=$('.rl[data-list="'+l+'"] li[data-key="'+k+'"] .h');if(h)h.focus()}}
/* drag by the handle: pointer events, so a finger and a mouse work the same. the row swaps with a neighbour once the
   pointer passes the neighbour's middle; the order is saved on release. near the panel's edge the panel scrolls */
function drag(hb,ul,L){
  hb.addEventListener('pointerdown',function(e){
    if(e.button>0)return;
    e.preventDefault();
    var li=hb.closest('li'),moved=false,y=e.clientY,raf=0;
    try{hb.setPointerCapture(e.pointerId)}catch(x){}
    li.classList.add('drag');
    function step(){
      var p=li.previousElementSibling,n=li.nextElementSibling,r;
      if(p){r=p.getBoundingClientRect();if(y<r.top+r.height/2){ul.insertBefore(li,p);moved=true}}
      if(n){r=n.getBoundingClientRect();if(y>r.top+r.height/2){ul.insertBefore(n,li);moved=true}}
      var pr=pbody.getBoundingClientRect();
      if(y<pr.top+48)pbody.scrollTop-=10;else if(y>pr.bottom-48)pbody.scrollTop+=10;
      raf=requestAnimationFrame(step);
    }
    function mv(ev){y=ev.clientY}
    function up(){
      cancelAnimationFrame(raf);
      hb.removeEventListener('pointermove',mv);hb.removeEventListener('pointerup',up);hb.removeEventListener('pointercancel',up);
      li.classList.remove('drag');
      if(moved){var o=$$('li',ul).map(function(x){return x.dataset.key});change(function(s){setOrder(s,L,o,li.dataset.key)});renderLists();refocus(L.id,li.dataset.key,'drag')}
    }
    hb.addEventListener('pointermove',mv);hb.addEventListener('pointerup',up);hb.addEventListener('pointercancel',up);
    raf=requestAnimationFrame(step);
  });
}

/* ---------- applying the state to the preview ---------- */
function apply(){
  if(!doc||!doc.body)return;
  var heroMoved=false;
  /* the page structure (order, pairs) is only touched when it changed, so a slider move does not rebuild the hero */
  var sig=vp+'|'+lists.map(function(L){return L.id+':'+orderOf(L).join(',')+':'+orderOf(L).filter(function(k){return beside(L.id+':'+k)&&!isHidden(L,k)}).join(',')+':'+st.hidden.join(',')}).join('|');
  if(sig!==structSig){
    structSig=sig;
    lists.forEach(function(L){
      /* undo last time's pairs, then put every item in its order, then pair again */
      $$(':scope > .sbx-pair',L.c).forEach(function(p){while(p.firstChild)L.c.insertBefore(p.firstChild,p);p.remove()});
      var anchor=L.anchor?doc.querySelector(L.anchor):null;
      var o=orderOf(L);
      o.forEach(function(k){L.c.insertBefore(L.items[k],anchor&&anchor.parentNode===L.c?anchor:null)});
      if(L.id==='hero'){
        var vis=o.filter(function(k){return !isHidden(L,k)});
        for(var i=0;i<vis.length-1;i++){
          if(!beside(L.id+':'+vis[i]))continue;
          var a=L.items[vis[i]],b=L.items[vis[i+1]],w=doc.createElement('div');
          w.className='sbx-pair';w.dataset.first=L.id+':'+vis[i];
          L.c.insertBefore(w,a);w.appendChild(a);w.appendChild(b);i++;
        }
      }
      if(L.id==='hero'||L.id==='herobtn')heroMoved=true;
    });
  }
  var s=doc.getElementById('sbx-style');
  if(!s){s=doc.createElement('style');s.id='sbx-style'}
  s.textContent=css();
  doc.body.appendChild(s);
  fonts();
  if(heroMoved)nudge();
}
/* the hero's halftone measures the logo and wordmark when the hero resizes; a move keeps its size, so grow it by a
   pixel for two frames, and send the corner effect a resize */
function nudge(){
  var h=doc.querySelector('header.hero');if(!h)return;
  h.style.minHeight=(h.offsetHeight+1)+'px';
  requestAnimationFrame(function(){requestAnimationFrame(function(){h.style.minHeight='';try{win.dispatchEvent(new Event('resize'))}catch(e){}})});
}

/* colour helpers */
function hexRgb(h){h=h.replace('#','');return [parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)]}
function rgbHex(a){return '#'+a.map(function(x){return ('0'+Math.max(0,Math.min(255,Math.round(x))).toString(16)).slice(-2)}).join('').toUpperCase()}
function deepOf(h){return rgbHex(hexRgb(h).map(function(x){return x*.8}))}
function hue(h){var c=hexRgb(h).map(function(x){return x/255}),mx=Math.max.apply(0,c),mn=Math.min.apply(0,c),d=mx-mn,H=0;
  if(!d)return 0;if(mx===c[0])H=((c[1]-c[2])/d)%6;else if(mx===c[1])H=(c[2]-c[0])/d+2;else H=(c[0]-c[1])/d+4;H*=60;return H<0?H+360:H}

var HEAD_RE=/(^|[\s>+~,(])h[1-4](?![\w-])/i, WM_RE=/wordmark/;
var COLOR_PROPS=/^(color|background-color|background-image|border-(top|right|bottom|left)-color|outline-color|box-shadow|text-shadow|fill|stroke|filter|-webkit-text-stroke-color|text-decoration-color|caret-color|accent-color|stop-color)$/;
var RADIUS_PROPS=/^border-(top|bottom)-(left|right)-radius$/;
function spacingSel(sel){
  return sel.split(',').some(function(p){p=p.trim();
    if(page==='scan')return /^\.(stage|card|recent|autobar|pendingbar)$/.test(p);
    return !/::?(before|after)|\.hero|h2/.test(p)&&/(^|[\s>+~])(section|footer)(?![\w-])|\.more-strip(?![\w-])/.test(p);
  });
}
function kindOf(sel){return WM_RE.test(sel)?'wm':HEAD_RE.test(sel)?'h':'b'}
function scalable(v){return /\d/.test(v)&&/(rem|px|vw|vh|vmin|vmax|clamp|calc|min\(|max\()/.test(v)&&!/^[\d.]+(em|%)$/.test(v)}
function swapRed(v,acc,dp){
  var A=hexRgb(acc),D=hexRgb(dp);
  return v.replace(/rgba?\(\s*(255,\s*28,\s*2|255,\s*30,\s*36|204,\s*20,\s*0)\s*(?:,\s*([\d.]+)\s*)?\)/g,function(m,c,a){
      var t=/^204/.test(c)?D:A;return a!=null?'rgba('+t.join(', ')+', '+a+')':'rgb('+t.join(', ')+')'})
    .replace(/%23(FF1C02|FF1E24)/gi,'%23'+acc.slice(1)).replace(/%23CC1400/gi,'%23'+dp.slice(1))
    .replace(/#(FF1C02|FF1E24)\b/gi,acc).replace(/#CC1400\b/gi,dp);
}
/* walk the page's style rules (its own <style> blocks and the shared files, not the sandbox's) and write the rules
   that need a new value again, with the same selector inside the same media query. for each property family every
   rule is written again, changed or not, so their order among themselves stays the page's order */
function rewrite(){
  var out=[], acc=st.accent, dp=acc?deepOf(acc):null;
  var sp=SPACING[st.spacing]||1;
  function decls(rule,href){
    var s=rule.style,sel=rule.selectorText||'',kind=kindOf(sel),d=[];
    for(var i=0;i<s.length;i++){
      var p=s[i];if(p.indexOf('--')===0)continue;
      var v=s.getPropertyValue(p),imp=s.getPropertyPriority(p)?' !important':'',nv=null;
      if(p==='font-size'&&(st.hs!==1||st.bs!==1||st.wm!==1)){
        var k=kind==='wm'?st.wm:kind==='h'?st.hs:st.bs;
        nv=(k!==1&&scalable(v))?'calc('+v+' * '+k+')':v;
      }else if(p==='font-family'&&kind==='h'&&headFam()){
        nv=/Poppins/.test(v)?v.replace(/'?"?Poppins"?'?/,headFam()):v;
      }else if(/^(padding|margin)-(top|bottom)$/.test(p)&&sp!==1&&spacingSel(sel)&&(page==='scan'||/^padding/.test(p))){
        nv=(scalable(v)&&!/^0(px)?$/.test(v))?'calc('+v+' * '+sp+')':v;
      }else if(RADIUS_PROPS.test(p)&&st.radius!=null&&!/gmx-(nav|sheet)\.css/.test(href||'')){
        var m=/^([\d.]+)px$/.exec(v);nv=(m&&+m[1]>=8&&+m[1]<=32)?st.radius+'px':v;
      }else if(acc&&COLOR_PROPS.test(p)){
        nv=swapRed(v,acc,dp);
      }
      if(nv!=null)d.push(p+':'+nv+imp);
    }
    return d;
  }
  function walk(rules,wraps,href){
    for(var i=0;i<rules.length;i++){
      var r=rules[i];
      if(r.type===1){var d=decls(r,href);if(d.length)out.push(wraps.map(function(w){return w+'{'}).join('')+r.selectorText+'{'+d.join(';')+'}'+new Array(wraps.length+1).join('}'))}
      else if(r.type===4&&r.cssRules)walk(r.cssRules,wraps.concat('@media '+r.media.mediaText),href);
      else if(r.type===12&&r.cssRules)walk(r.cssRules,wraps.concat('@supports '+r.conditionText),href);
    }
  }
  $$('style,link[rel="stylesheet"]',doc).forEach(function(n){
    if(n.id&&n.id.indexOf('sbx-')===0)return;
    var sh=n.sheet;if(!sh)return;
    try{walk(sh.cssRules,[],n.href||'')}catch(e){}
  });
  return out.join('\n');
}
function headFam(){
  if(st.hf!=='current')return "'"+st.hf+"'";
  if(st.bf!=='current')return "'GMX Orig Poppins'";
  return null;
}
function css(){
  var t=[],acc=st.accent||RED,hf=headFam();
  if(hf)t.push('h1:not(.wordmark),h2,h3,h4{font-family:'+hf+',sans-serif;font-synthesis:none}');
  var wmf=(st.wmFollow&&st.hf!=='current')?"'"+st.hf+"'":(st.bf!=='current'?"'GMX Orig Poppins'":null);
  if(wmf)t.push('.hero .wordmark{font-family:'+wmf+',sans-serif;font-synthesis:none}');
  t.push(rewrite());
  if(st.bs!==1)t.push('body{font-size:calc(1rem * '+st.bs+')}');
  if(st.accent){
    var dp=deepOf(acc),h=Math.round(hue(acc)-hue(RED));
    t.push(':root{--racing:'+acc+';--deep:'+dp+'}');
    t.push('[stroke="#FF1E24" i],[stroke="#FF1C02" i]{stroke:'+acc+'}[fill="#FF1E24" i],[fill="#FF1C02" i]{fill:'+acc+'}');
    /* the webgl halftones draw in red from their shaders: turn their hue toward the accent */
    t.push('canvas.hero-fx,canvas.gmx-cfx,canvas.gmx-tap{filter:hue-rotate('+h+'deg)}');
  }
  if(st.stripes===false&&pageStripes){
    t.push('.hero .wordmark .gv{background-image:linear-gradient(#FFFFFF,#FFFFFF)!important}.hero .wordmark .max{background-image:linear-gradient('+acc+','+acc+')!important}');
  }else if(st.stripes===true&&!pageStripes){
    var S='repeating-linear-gradient(to bottom,transparent 0 .04em,rgba(11,11,13,.92) .04em .055em)';
    t.push('.hero .wordmark .gv,.hero .wordmark .max{display:inline-block;color:transparent!important;-webkit-background-clip:text!important;background-clip:text!important}'+
      '.hero .wordmark .gv{background-image:'+S+',linear-gradient(#FFFFFF,#FFFFFF)!important}.hero .wordmark .max{background-image:'+S+',linear-gradient('+acc+','+acc+')!important}');
  }
  if(st.halftone===false)t.push('header.hero > canvas.hero-fx{display:none!important}');
  lists.forEach(function(L){orderOf(L).forEach(function(k){if(isHidden(L,k))t.push(L.meta[k].sel+'{display:none!important}')})});
  var g=gridAreas();if(g)t.push('@media (min-width:1024px){.home{grid-template-areas:'+g+'}'+g.ids.map(function(k){return '.home > #'+k+'{grid-area:'+k+'}'}).join('')+'}');
  if(page==='scan')t.push('.gmx-hdr .gmx-hmark{display:none!important}');
  t.push(itemCss());
  t.push(UI_CSS);
  return t.join('\n');
}
/* the home page's desktop grid: ids and news share a row when they sit next to each other, every other block takes a
   full row. a block the owner hid leaves the grid */
function gridAreas(){
  var L=lists.filter(function(x){return x.id==='main'})[0];if(!L)return null;
  var o=orderOf(L).filter(function(k){return !isHidden(L,k)&&/^[a-z][\w-]*$/i.test(k)}),rows=[],HALF=['ids','news'];
  for(var i=0;i<o.length;i++){
    if(HALF.indexOf(o[i])>=0&&HALF.indexOf(o[i+1])>=0){rows.push('"'+o[i]+' '+o[i+1]+'"');i++}
    else rows.push('"'+o[i]+' '+o[i]+'"');
  }
  var s=new String(rows.join(' '));s.ids=o.filter(function(k){return L.items[k].id===k});return s;
}

/* ---------- fonts ---------- */
function gurl(F){var fam=F.f.replace(/ /g,'+');return 'https://fonts.googleapis.com/css2?family='+fam+(F.w.length>1||F.w[0]!==400?':wght@'+F.w.join(';'):'')+'&display=swap'}
function fontBy(f){return FONTS.filter(function(x){return x.f===f})[0]}
function getG(f){
  var F=fontBy(f);if(!F)return Promise.resolve('');
  if(!gcss[f])gcss[f]=fetch(gurl(F)).then(function(r){if(!r.ok)throw new Error(r.status);return r.text()}).catch(function(e){delete gcss[f];throw e});
  return gcss[f];
}
function getFontsCss(){if(!fontsText)fontsText=fetch('/gmx-fonts.css?v=3').then(function(r){return r.text()});return fontsText}
var FACE_RE=/@font-face\s*\{[^}]*\}/g;
function faces(text,fam){return (text.match(FACE_RE)||[]).filter(function(b){return new RegExp("font-family:\\s*['\"]"+fam+"['\"]").test(b)})}
function rename(blocks,to){return blocks.map(function(b){return b.replace(/font-family:\s*['"][^'"]+['"]/,"font-family: '"+to+"'")}).join('\n')}
/* a google font standing in a slot: each weight block covers the weights up to halfway to the next one, so a page
   asking 'Poppins' at 600 or 900 gets the nearest real weight, never a faked bold */
function alias(text,to){
  var bl=text.match(FACE_RE)||[],ws=[];
  bl.forEach(function(b){var m=/font-weight:\s*(\d+)/.exec(b);if(m&&ws.indexOf(+m[1])<0)ws.push(+m[1])});ws.sort(function(a,b){return a-b});
  return bl.map(function(b){
    var m=/font-weight:\s*(\d+)/.exec(b),w=m?+m[1]:400,i=ws.indexOf(w),lo=i>0?Math.floor((ws[i-1]+w)/2)+1:1,hi=i<ws.length-1?Math.floor((w+ws[i+1])/2):1000;
    return b.replace(/font-family:\s*['"][^'"]+['"]/,"font-family: '"+to+"'").replace(/font-weight:\s*\d+/,'font-weight: '+lo+' '+hi);
  }).join('\n');
}
var fontSeq=0,fontKey='';
function fonts(){
  var fk=[st.hf,st.bf,st.mf].join('|');
  if(doc&&doc.getElementById('sbx-fonts')&&fk===fontKey)return;
  fontKey=fk;
  var seq=++fontSeq,d=doc,want=[st.hf,st.bf,st.mf].filter(function(f){return f!=='current'});
  var msg=$('#fontmsg');
  if(want.length)msg.textContent='loading '+want.join(', ')+' from google fonts';
  Promise.all([getFontsCss()].concat(want.map(getG))).then(function(r){
    if(seq!==fontSeq||d!==doc)return;
    var base=r[0],g={};want.forEach(function(f,i){g[f]=r[i+1]});
    var take=st.bf!=='current'||st.mf!=='current',parts=[];
    if(st.hf!=='current')parts.push(g[st.hf]);
    if(take){
      parts.push(st.bf!=='current'?alias(g[st.bf],'Poppins'):faces(base,'Poppins').join('\n'));
      parts.push(st.mf!=='current'?alias(g[st.mf],'Space Mono'):faces(base,'Space Mono').join('\n'));
      parts.push(rename(faces(base,'Poppins'),'GMX Orig Poppins'));
      /* gmx-fonts.css also holds the heading rim and ribbon rules: they come along without its font faces */
      parts.push(base.replace(FACE_RE,'').replace(/\/\*[\s\S]*?\*\//g,''));
    }
    $$('link[rel="stylesheet"]',d).forEach(function(l){if(/gmx-fonts\.css/.test(l.getAttribute('href')||''))l.disabled=take});
    var s=d.getElementById('sbx-fonts');if(!s){s=d.createElement('style');s.id='sbx-fonts';d.head.appendChild(s)}
    s.textContent=parts.join('\n');
    msg.textContent='';
    try{d.fonts&&d.fonts.ready.then(function(){if(d===doc)nudge()})}catch(e){}
  }).catch(function(e){if(seq===fontSeq)msg.textContent='a font did not load ('+e.message+'), the preview keeps the current one'});
}

/* ---------- the controls ---------- */
function fillSelect(sel,cur){
  sel.innerHTML='';var o=document.createElement('option');o.value='current';o.textContent=cur;sel.appendChild(o);
  var groups={};
  FONTS.forEach(function(F){if(!groups[F.g]){groups[F.g]=document.createElement('optgroup');groups[F.g].label=F.g;sel.appendChild(groups[F.g])}
    var op=document.createElement('option');op.value=F.f;op.textContent=F.f;groups[F.g].appendChild(op)});
}
function setup(){
  fillSelect($('#c-hfont'),'current (Poppins 900)');
  fillSelect($('#c-bfont'),'current (Poppins)');
  fillSelect($('#c-mfont'),'current (JetBrains Mono)');
  var sw=$('#swatches');
  ACCENTS.forEach(function(a){var b=document.createElement('button');b.type='button';b.dataset.c=a[1];b.style.background=a[1];b.textContent=a[0].replace('current ','');b.setAttribute('aria-label',a[0]+' '+a[1]);sw.appendChild(b)});
  sw.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var c=b.dataset.c;change(function(s){s.accent=c===RED?null:c})});
  $('#c-accent').addEventListener('input',function(e){var c=e.target.value.toUpperCase();change(function(s){s.accent=c===RED?null:c},'accent')});
  [['#c-hfont','hf'],['#c-bfont','bf'],['#c-mfont','mf']].forEach(function(p){$(p[0]).addEventListener('change',function(e){var v=e.target.value;change(function(s){s[p[1]]=v})})});
  $('#c-wmfollow').addEventListener('change',function(e){var v=e.target.checked;change(function(s){s.wmFollow=v})});
  [['#c-hs','hs'],['#c-bs','bs'],['#c-wm','wm']].forEach(function(p){$(p[0]).addEventListener('input',function(e){var v=Math.round(+e.target.value*100)/100;change(function(s){s[p[1]]=v},p[1])})});
  $('#c-stripes').addEventListener('change',function(e){var v=e.target.checked;change(function(s){s.stripes=v===pageStripes?null:v})});
  $('#c-halftone').addEventListener('change',function(e){var v=e.target.checked;change(function(s){s.halftone=v})});
  $('#c-spacing').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var v=b.dataset.sp;change(function(s){s.spacing=v})});
  $('#c-rad').addEventListener('input',function(e){var v=+e.target.value;change(function(s){s.radius=v},'rad')});
  $('#c-radreset').addEventListener('click',function(){change(function(s){s.radius=null})});
  $('#b-undo').addEventListener('click',function(){
    if(!undo.length)return;st=Object.assign(blank(),JSON.parse(undo.pop()));lastCoalesce='';save();syncControls();renderLists();apply();renderSel();toast('undone');
  });
  $('#b-reset').addEventListener('click',function(){
    undo.push(JSON.stringify(st));st=blank();lastCoalesce='';save();syncControls();renderLists();apply();renderSel();toast('back to the live page (undo brings yours back)');
  });
  $('#b-copy').addEventListener('click',copy);
  setupSel();
  $$('[data-page]').forEach(function(b){b.addEventListener('click',function(){if(b.dataset.page===page)return;page=b.dataset.page;save();load()})});
  $$('[data-vp]').forEach(function(b){b.addEventListener('click',function(){if(b.dataset.vp===vp)return;vp=b.dataset.vp;save();load()})});
  $('#grip').addEventListener('click',function(){
    var shut=panel.classList.toggle('shut');this.setAttribute('aria-expanded',shut?'false':'true');$('#gstate').textContent=shut?'show':'hide';
    setTimeout(fit,260);fit();
  });
  window.addEventListener('resize',fit);
  if(window.ResizeObserver)new ResizeObserver(fit).observe(stage);
}
function syncControls(){
  $$('[data-page]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.page===page?'true':'false')});
  $$('[data-vp]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.vp===vp?'true':'false')});
  $$('[data-only]').forEach(function(el){el.hidden=el.dataset.only!==page});
  $$('[data-mode]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.mode===mode?'true':'false')});
  if(!st)return;
  syncSel();
  $('#c-hfont').value=st.hf;$('#c-bfont').value=st.bf;$('#c-mfont').value=st.mf;$('#c-wmfollow').checked=!!st.wmFollow;
  $('#c-hs').value=st.hs;$('#o-hs').textContent='x'+st.hs.toFixed(2);
  $('#c-bs').value=st.bs;$('#o-bs').textContent='x'+st.bs.toFixed(2);
  $('#c-wm').value=st.wm;$('#o-wm').textContent='x'+st.wm.toFixed(2);
  $('#c-stripes').checked=st.stripes==null?pageStripes:st.stripes;
  $('#c-halftone').checked=st.halftone!==false;
  var acc=st.accent||RED;$('#c-accent').value=acc.toLowerCase();
  $$('#swatches button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.c.toUpperCase()===acc.toUpperCase()?'true':'false')});
  $$('#c-spacing button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.sp===st.spacing?'true':'false')});
  $('#c-rad').value=st.radius==null?14:st.radius;$('#o-rad').textContent=st.radius==null?'current':st.radius+'px';
  $('#b-undo').disabled=!undo.length;
}
/* the frame's size: phone and tablet are fixed widths (scaled down when the screen is narrower), desktop fills */
function fit(){
  var sw=stage.clientWidth,sh=stage.clientHeight,W=VPS[vp][0],H=VPS[vp][1],scale=1,left=0,top=0,w,h,boxed=false;
  if(vp==='desktop'||!W){w=sw;h=sh}
  else{
    var pad=sw>W+40?20:0;
    scale=Math.min(1,(sw-2*pad)/W);w=W;h=Math.min(H,(sh-2*pad)/scale);
    left=Math.max(0,(sw-W*scale)/2);top=pad?Math.max(pad,(sh-h*scale)/2):0;boxed=!!pad;
  }
  frame.style.width=w+'px';frame.style.height=h+'px';
  frame.style.transform='translate('+left+'px,'+top+'px) scale('+scale+')';
  frame.classList.toggle('boxed',boxed);
}
var tt=0;
function toast(t){var el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){el.classList.remove('on')},2200)}

/* ---------- copy my settings ---------- */
function fontNote(v,cur){return v==='current'?cur:v+' (google fonts)'}
function settings(){
  var acc=st.accent, changed=[];
  var D=blank();
  ['hf','bf','mf','wmFollow','hs','bs','wm','accent','halftone','spacing','radius'].forEach(function(k){if(JSON.stringify(st[k])!==JSON.stringify(D[k]))changed.push(k)});
  if(st.stripes!=null)changed.push('stripes');
  if(st.hidden.length)changed.push('hidden');
  var J={tool:'groovesmaxxing lab sandbox v1',page:page,file:PAGES[page].file,seen_at:vp+(VPS[vp][0]?' '+VPS[vp][0]+'px':''),saved:new Date().toISOString()};
  var sum=['groovesMAXXING sandbox settings','page: '+page+' ('+PAGES[page].file+'), seen at '+J.seen_at];
  J.order={};J.selectors={};J.hidden=[];
  lists.forEach(function(L){
    var o=orderOf(L);J.order[L.id]=o;
    if(JSON.stringify(o)!==JSON.stringify(defaults.order[L.id]))changed.push('order.'+L.id);
    o.forEach(function(k){J.selectors[L.id+':'+k]=L.meta[k].sel;if(isHidden(L,k))J.hidden.push(L.id+':'+k)});
    sum.push(L.title+', top to bottom: '+o.map(function(k){return L.meta[k].label+(isHidden(L,k)?' [hidden]':'')}).join(', '));
  });
  J.containers={};lists.forEach(function(L){J.containers[L.id]=L.sel});
  var g=gridAreas();if(g)J.desktop_grid_areas_min_width_1024=String(g);
  sum.push('hidden: '+(J.hidden.length?J.hidden.join(', '):'none'));
  var gf=function(v){var F=fontBy(v);return F?{family:v,google_css:gurl(F),weights:F.w}:'current'};
  J.style={
    heading_font:st.hf==='current'?'current':Object.assign(gf(st.hf),{applies_to:'h1:not(.wordmark), h2, h3, h4, and the page rules that set Poppins on headings'}),
    wordmark_takes_heading_font:!!(st.wmFollow&&st.hf!=='current'),
    body_font:st.bf==='current'?'current':Object.assign(gf(st.bf),{applies_to:"the 'Poppins' font slot (gmx-fonts.css), so every rule that asks for Poppins gets it"}),
    label_font:st.mf==='current'?'current':Object.assign(gf(st.mf),{applies_to:"the 'Space Mono' font slot (gmx-fonts.css, now serving JetBrains Mono)"}),
    heading_size_scale:st.hs,body_size_scale:st.bs,wordmark_size_scale:st.wm,
    accent:acc?{'--racing':acc,'--deep':deepOf(acc),also_replaces:['#FF1C02','#FF1E24','#CC1400','rgba(255,28,2,a)']}:'current',
    wordmark_stripes:st.stripes==null?pageStripes:st.stripes,
    hero_halftone:st.halftone!==false,
    section_spacing:{name:st.spacing,factor:SPACING[st.spacing]},
    card_radius_px:st.radius==null?'current':st.radius
  };
  if(page!=='home'){delete J.style.wordmark_takes_heading_font;delete J.style.wordmark_size_scale;delete J.style.wordmark_stripes;delete J.style.hero_halftone}
  J.items=itemsJson(changed,sum);
  J.changed=changed;
  sum.push('heading font: '+fontNote(st.hf,'current (Poppins 900)')+(page==='home'&&st.wmFollow&&st.hf!=='current'?', the wordmark takes it too':''));
  sum.push('body font: '+fontNote(st.bf,'current (Poppins)'));
  sum.push('label font: '+fontNote(st.mf,'current (JetBrains Mono in the Space Mono slot)'));
  sum.push('heading size x'+st.hs.toFixed(2)+', body size x'+st.bs.toFixed(2)+(page==='home'?', wordmark size x'+st.wm.toFixed(2):''));
  sum.push('accent: '+(acc?acc+' (--racing, with --deep '+deepOf(acc)+')':'current red '+RED));
  if(page==='home')sum.push('wordmark stripes: '+(J.style.wordmark_stripes?'on':'off')+', hero halftone: '+(J.style.hero_halftone?'on':'off'));
  sum.push('section spacing: '+st.spacing+' (x'+SPACING[st.spacing]+'), card corners: '+(st.radius==null?'current':st.radius+'px'));
  sum.push('changed: '+(changed.length?changed.join(', '):'nothing, this is the live page'));
  return sum.join('\n')+'\n\n```json\n'+JSON.stringify(J,null,2)+'\n```\n';
}
function copy(){
  if(!lists.length){toast('wait for the page to load');return}
  var t=settings(),box=$('#g-out'),ta=$('#out'),msg=$('#copymsg');
  box.hidden=false;ta.value=t;
  function done(ok){msg.textContent=ok?'copied. paste it back in the chat. it is also in the box below.':'copy by hand: select the box below and copy.';toast(ok?'settings copied':'select the box and copy')}
  function fallback(){try{ta.focus();ta.select();done(document.execCommand('copy'))}catch(e){done(false)}}
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(function(){done(true)},fallback);else fallback();
  setTimeout(function(){box.scrollIntoView({block:'nearest'})},50);
}

/* ---------- round two (2026-12-10): pick things in the preview itself ----------
   edit mode: hovering an item outlines it, a tap selects it (outline plus a label with its name and a move tab), and a
   drag moves it among its siblings with a drop line. a mouse drags the item straight away; a finger holds the item for
   half a second, or drags the move tab, so a plain swipe still scrolls the page. every tap in edit mode is stopped, so
   no link or button in the preview fires. the selected item card sits at the top of the panel.
   per item: order and align are shared by every size unless "only this size" is ticked; size and nudge are kept per
   size (phone, tablet, desktop). */
var mode='edit', selId=null, hovId=null, structSig='', drag2=null, ov=null, ovRaf=0;
var HERO_LISTS=['hero','herobtn'];
var UI_CSS=[
  '#sbx-ov{position:fixed;inset:0;pointer-events:none;z-index:2147483000}',
  '#sbx-ov .bx{position:fixed;border:2px dashed rgba(242,242,239,.55);border-radius:8px;display:none}',
  '#sbx-ov .bx.sel{border:2px solid #FF1C02;box-shadow:0 0 0 3px rgba(255,28,2,.25)}',
  '#sbx-ov .lab{position:fixed;display:none;align-items:center;gap:6px;background:#FF1C02;color:#0B0B0D;border-radius:10px;padding:0 0 0 10px;font:700 12px/1 "Space Mono",monospace;pointer-events:auto;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.5)}',
  '#sbx-ov .lab b{font-weight:700;max-width:46vw;overflow:hidden;text-overflow:ellipsis}',
  '#sbx-ov .mv{min-width:64px;height:44px;border:0;border-left:1px solid rgba(11,11,13,.35);background:transparent;color:#0B0B0D;font:700 12px/1 "Space Mono",monospace;cursor:grab;touch-action:none;border-radius:0 10px 10px 0}',
  '#sbx-ov .line{position:fixed;display:none;height:4px;background:#FF1C02;border-radius:4px;box-shadow:0 0 0 2px #0B0B0D,0 0 14px rgba(255,28,2,.8)}',
  '#sbx-ov .line.v{width:4px}',
  '#sbx-ov .gd{position:fixed;display:none;background:#2EE6FF;box-shadow:0 0 6px #2EE6FF}',
  '#sbx-ov .gx{width:1px}','#sbx-ov .gy{height:1px}',
  'html.sbx-drag,html.sbx-drag body{touch-action:none;overscroll-behavior:none}',
  '#sbx-ov .ghost{position:fixed;display:none;background:#0B0B0D;color:#F2F2EF;border:1px solid #FF1C02;border-radius:999px;padding:8px 12px;font:12px/1 "Space Mono",monospace;transform:translate(-50%,-130%)}',
  'html.sbx-edit body *{cursor:pointer}',
  'html.sbx-drag,html.sbx-drag *{cursor:grabbing!important;user-select:none!important;-webkit-user-select:none!important}',
  '.sbx-pair{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 22px;max-width:100%;margin:0 0 14px;position:relative;z-index:1}',
  '.sbx-pair>*{margin-top:0!important;margin-bottom:0!important}'
].join('\n');

function itemById(id){
  var p=id.split(':'),L=lists.filter(function(x){return x.id===p[0]})[0];
  return L&&L.items[p.slice(1).join(':')]?{L:L,k:p.slice(1).join(':'),el:L.items[p.slice(1).join(':')],id:id}:null;
}
function itemOf(el){
  for(var n=el;n&&n!==doc.body&&n.nodeType===1;n=n.parentElement){
    if(n.id==='sbx-ov')return null;
    for(var i=0;i<lists.length;i++){var L=lists[i];for(var k in L.items)if(L.items[k]===n)return L.id+':'+k}
  }
  return null;
}
function I(s,id){return s.items[id]||(s.items[id]={})}
function IV(s,id){var i=I(s,id);i.vp=i.vp||{};return i.vp[vp]||(i.vp[vp]={})}
function cur(id){var i=st.items[id]||{},v=(i.vp&&i.vp[vp])||{};return {align:i.only?v.align||null:i.align||null,beside:!!i.beside,only:!!i.only,scale:v.scale||1,nx:v.nx||0,ny:v.ny||0,space:i.space==null?null:i.space}}
function beside(id){return HERO_LISTS.indexOf(id.split(':')[0])===0&&!!(st.items[id]&&st.items[id].beside)}
function setOrder(s,L,o,key){
  var it=s.items[L.id+':'+key];
  if(it&&it.only){s.orderVp=s.orderVp||{};(s.orderVp[vp]=s.orderVp[vp]||{})[L.id]=o}else s.order[L.id]=o;
}
var JUST={left:'flex-start',center:'center',right:'flex-end'};
function itemCss(){
  var t=[];
  lists.forEach(function(L){L.keys.forEach(function(k){
    /* a paired hero item sits one level down, inside its pair, so the css drops the child combinator */
    var id=L.id+':'+k,c=cur(id),s=L.meta[k].sel.replace('header.hero > ','header.hero '),hero=HERO_LISTS.indexOf(L.id)>=0;
    if(c.align){
      if(L.id==='hero'){
        var tgt=beside(id)?'.sbx-pair[data-first="'+id+'"]':s;
        t.push(tgt+'{align-self:'+JUST[c.align]+';text-align:'+c.align+';justify-content:'+JUST[c.align]+'}');
        if(!beside(id))t.push(s+'{margin-left:'+(c.align==='left'?'0':'auto')+';margin-right:'+(c.align==='right'?'0':'auto')+'}');
      }else if(L.id==='herobtn')t.push('header.hero .hero-go{justify-content:'+JUST[c.align]+'}');
      else t.push(s+','+s+' .wrap{text-align:'+c.align+'}'+s+' :is(.acts,.fgf-cta,.links,.row,.icon-row){justify-content:'+JUST[c.align]+'}'+(L.id==='blocks'?s+'{align-items:'+JUST[c.align]+';justify-content:'+JUST[c.align]+'}':''));
    }
    if(hero&&c.scale!==1)t.push(s+'{zoom:'+c.scale+'}');
    if(hero&&(c.nx||c.ny))t.push(s+'{translate:'+(c.nx/c.scale).toFixed(2)+'px '+(c.ny/c.scale).toFixed(2)+'px;position:relative;z-index:2}');
    if(!hero&&c.space!=null)t.push(s+'{margin-top:'+c.space+'px!important}');
  })});
  return t.join('\n');
}
function itemsJson(changed,sum){
  var out={},any=false;
  lists.forEach(function(L){
    var o=orderOf(L);
    o.forEach(function(k,i){
      var id=L.id+':'+k,it=st.items[id]||{},vps=it.vp||{},hero=HERO_LISTS.indexOf(L.id)>=0,r={selector:L.meta[k].sel,order:i+1,hidden:isHidden(L,k)};
      var per=function(f,d){var m={};['phone','tablet','desktop'].forEach(function(v){if(vps[v]&&vps[v][f]!=null&&vps[v][f]!==d)m[v]=vps[v][f]});return m};
      r.align=it.only?(function(){var m=per('align',null);return Object.keys(m).length?m:'current'})():(it.align||'current');
      r.only_this_size=!!it.only;
      if(hero){r.beside=L.id==='hero'?!!it.beside:false;r.scale=per('scale',1);r.nudge_x=per('nx',0);r.nudge_y=per('ny',0)}
      else r.space_above_px=it.space==null?'current':it.space;
      var touched=it.align||it.beside||it.only||it.space!=null||Object.keys(vps).some(function(v){return Object.keys(vps[v]).some(function(f){return vps[v][f]&&vps[v][f]!==1})});
      if(touched){any=true;sum.push('item '+L.meta[k].label+': '+describe(r))}
      out[id]=r;
    });
  });
  if(any)changed.push('items');
  if(st.orderVp&&Object.keys(st.orderVp).length){out._order_only_at_size=st.orderVp;changed.push('order by size')}
  return out;
}
function describe(r){
  var p=[];
  if(r.align!=='current')p.push('align '+(typeof r.align==='string'?r.align:JSON.stringify(r.align)));
  if(r.beside)p.push('beside the next item');
  if(r.scale&&Object.keys(r.scale).length)p.push('size '+Object.keys(r.scale).map(function(v){return v+' '+Math.round(r.scale[v]*100)+'%'}).join(', '));
  ['nudge_x','nudge_y'].forEach(function(f){if(r[f]&&Object.keys(r[f]).length)p.push(f.replace('_',' ')+' '+Object.keys(r[f]).map(function(v){return v+' '+r[f][v]+'px'}).join(', '))});
  if(r.space_above_px!=null&&r.space_above_px!=='current')p.push('space above '+r.space_above_px+'px');
  if(r.only_this_size)p.push('only at its size');
  if(r.hidden)p.push('hidden');
  return p.join(', ')||'moved';
}

/* the overlay lives in the preview document, fixed to its viewport */
function buildOverlay(){
  ov=doc.createElement('div');ov.id='sbx-ov';
  ov.innerHTML='<div class="bx hov"></div><div class="bx sel"></div><div class="line"></div><div class="gd gx"></div><div class="gd gy"></div><div class="ghost"></div><div class="lab"><b></b><button type="button" class="mv" aria-label="drag to move">move</button></div>';
  doc.body.appendChild(ov);
  var mv=ov.querySelector('.mv');
  mv.addEventListener('pointerdown',function(e){
    if(!selId)return;e.preventDefault();e.stopPropagation();
    try{mv.setPointerCapture(e.pointerId)}catch(x){}
    startDrag(selId,e.clientX,e.clientY);if(drag2)drag2.byTab=true;
    function m(ev){moveDrag(ev.clientX,ev.clientY,ev.altKey)}
    function u(ev){mv.removeEventListener('pointermove',m);mv.removeEventListener('pointerup',u);mv.removeEventListener('pointercancel',u);endDrag(ev.type==='pointerup')}
    mv.addEventListener('pointermove',m);mv.addEventListener('pointerup',u);mv.addEventListener('pointercancel',u);
  });
}
function place(box,el,show){
  if(!show||!el||!el.isConnected){box.style.display='none';return null}
  var r=el.getBoundingClientRect();if(!r.width&&!r.height){box.style.display='none';return null}
  box.style.display='block';box.style.left=(r.left-4)+'px';box.style.top=(r.top-4)+'px';box.style.width=(r.width+8)+'px';box.style.height=(r.height+8)+'px';
  return r;
}
function drawOv(){
  ovRaf=0;if(!ov||!doc)return;
  /* a finger or pointer held near the top or bottom edge keeps the page scrolling */
  if(drag2&&!drag2.free&&(drag2.y<48||drag2.y>win.innerHeight-48))moveDrag(drag2.x,drag2.y);
  var hv=hovId&&hovId!==selId?itemById(hovId):null,sl=selId?itemById(selId):null;
  place(ov.querySelector('.hov'),hv&&hv.el,mode==='edit'&&!drag2);
  var r=place(ov.querySelector('.sel'),sl&&sl.el,mode==='edit');
  var lab=ov.querySelector('.lab');
  if(r&&!drag2){
    lab.style.display='flex';lab.querySelector('b').textContent=sl.L.meta[sl.k].label;
    var lh=44,top=r.top-lh-8;if(top<4)top=Math.min(win.innerHeight-lh-4,r.bottom+8);
    lab.style.top=top+'px';lab.style.left=Math.max(4,Math.min(win.innerWidth-lab.offsetWidth-4,r.left))+'px';
  }else lab.style.display='none';
  if(selId||hovId||drag2)ovRaf=win.requestAnimationFrame(drawOv);
}
function kickOv(){if(ov&&!ovRaf&&win)ovRaf=win.requestAnimationFrame(drawOv)}

function select(id,fromPanel){
  selId=id;hovId=null;
  renderSel();renderLists();kickOv();
  if(id&&fromPanel){var it=itemById(id);if(it)try{it.el.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}}
  if(id&&!fromPanel)pbody.scrollTop=0;
}

/* dragging (round three, 2026-12-10). a hero item moves freely with the pointer, 1:1, as a translate kept as its nudge
   for this size. it snaps to the hero's left edge, centre line and right edge and to its siblings' edges and centres
   (alt turns snapping off); a snap to the hero's left, centre or right is kept as align with no sideways nudge, so it
   stays responsive. a drag that ends with the item's middle past a sibling's middle and almost no sideways move
   reorders instead (drop line = reorder, guide lines = free move). sections only reorder: a whole section moved
   sideways would break the page grid */
var SNAP=10,REORDER_SIDE=24;
function isFree(it){return HERO_LISTS.indexOf(it.L.id)>=0}
function canAlign(it){return it.L.id==='hero'&&!beside(it.id)&&!(it.el.parentElement&&it.el.parentElement.classList.contains('sbx-pair'))}
function heroBox(){
  var h=doc.querySelector('header.hero'),r=h.getBoundingClientRect(),cs=win.getComputedStyle(h);
  return {l:r.left,r:r.right,t:r.top,b:r.bottom,cl:r.left+parseFloat(cs.paddingLeft),cr:r.right-parseFloat(cs.paddingRight)};
}
function sibsOf(it){var L=it.L;return orderOf(L).filter(function(k){return k!==it.k&&!isHidden(L,k)})}
function setAlign(s,id,v){var i=I(s,id);if(i.only)IV(s,id).align=v;else i.align=v}
function clampN(v,lo,hi){return Math.max(Math.min(0,lo),Math.min(Math.max(0,hi),v))}
function startDrag(id,x,y){
  var it=itemById(id);if(!it)return;
  if(selId!==id)select(id);
  var c=cur(id),r=it.el.getBoundingClientRect();
  drag2={it:it,x:x,y:y,x0:x,y0:y,idx:null,free:isFree(it),wasShut:panel.classList.contains('shut'),
    nx0:c.nx,ny0:c.ny,nx:c.nx,ny:c.ny,scale:c.scale,base:{l:r.left-c.nx,t:r.top-c.ny,w:r.width,h:r.height},snap:null,reorder:false};
  doc.documentElement.classList.add('sbx-drag');
  if(window.innerWidth<900){panel.classList.add('shut','slim');fit()}
  moveDrag(x,y,false);kickOv();
}
function dropLine(L,idx,rects,row){
  var line=ov.querySelector('.line'),cr=L.c.getBoundingClientRect(),ref;
  line.classList.toggle('v',row);line.style.display='block';
  if(row){
    ref=idx<rects.length?rects[idx].left-8:rects[rects.length-1].right+4;
    line.style.left=ref+'px';line.style.top=(rects.length?Math.min.apply(0,rects.map(function(r){return r.top})):cr.top)+'px';line.style.height=(rects.length?rects[0].height:40)+'px';line.style.width='';
  }else{
    ref=rects.length?(idx<rects.length?rects[idx].top-8:rects[rects.length-1].bottom+4):cr.top;
    var l=Math.max(8,cr.left+8),w=Math.min(win.innerWidth-16,cr.width-16);
    line.style.top=ref+'px';line.style.left=l+'px';line.style.width=w+'px';line.style.height='';
  }
}
function guide(cls,v,H){
  var g=ov.querySelector('.'+cls);
  if(v==null){g.style.display='none';return}
  g.style.display='block';
  if(cls==='gx'){g.style.left=v+'px';g.style.top=H.t+'px';g.style.height=(H.b-H.t)+'px'}
  else{g.style.top=v+'px';g.style.left=H.l+'px';g.style.width=(H.r-H.l)+'px'}
}
function moveDrag(x,y,alt){
  if(!drag2)return;drag2.x=x;drag2.y=y;
  var d=drag2,L=d.it.L,row=L.id==='herobtn',sibs=sibsOf(d.it),g=ov.querySelector('.ghost');
  var rects=sibs.map(function(k){return L.items[k].getBoundingClientRect()});
  d.sibs=sibs;
  if(!d.free){
    var idx=0;
    rects.forEach(function(r){if(row?(x>r.left+r.width/2):(y>r.top+r.height/2))idx++});
    d.idx=idx;dropLine(L,idx,rects,row);
    g.style.display='block';g.style.left=x+'px';g.style.top=y+'px';g.textContent='moving '+L.meta[d.it.k].label;
    if(y<48)win.scrollBy(0,-14);else if(y>win.innerHeight-48)win.scrollBy(0,14);
    return;
  }
  var b=d.base,H=heroBox(),nx=d.nx0+(x-d.x0),ny=d.ny0+(y-d.y0);
  nx=clampN(nx,H.l-b.l,H.r-b.l-b.w);ny=clampN(ny,H.t-b.t,H.b-b.t-b.h);
  /* reorder or free move */
  var cy=row?b.l+nx+b.w/2:b.t+ny+b.h/2,side=row?Math.abs(y-d.y0):Math.abs(x-d.x0);
  var orig=orderOf(L).filter(function(k){return !isHidden(L,k)}).indexOf(d.it.k),idx2=0;
  rects.forEach(function(r){if(cy>(row?r.left+r.width/2:r.top+r.height/2))idx2++});
  d.reorder=idx2!==orig&&side<REORDER_SIDE;d.idx=idx2;
  d.snap=null;var snapY=null,gx=null;
  if(d.reorder){dropLine(L,idx2,rects,row)}
  else{
    ov.querySelector('.line').style.display='none';
    if(!alt){
      var il=b.l+nx,best=null;
      /* the hero's own lines win over the siblings', so a snap to the centre is kept as align centre */
      var pick=function(list){list.forEach(function(c){var dd=c.v-(il+b.w*c.e);if(Math.abs(dd)<SNAP&&(!best||Math.abs(dd)<Math.abs(best.dd)))best={dd:dd,c:c}})};
      pick([{v:H.cl,e:0,al:'left'},{v:(H.l+H.r)/2,e:.5,al:'center'},{v:H.cr,e:1,al:'right'}]);
      if(!best){var sc=[];rects.forEach(function(r){sc.push({v:r.left,e:0},{v:r.left+r.width/2,e:.5},{v:r.right,e:1})});pick(sc)}
      if(best){nx+=best.dd;gx=best.c.v;d.snap=best.c.al||null}
      var it2=b.t+ny,bestY=null;
      rects.forEach(function(r){[[r.top,0],[r.top+r.height/2,.5],[r.bottom,1]].forEach(function(p){var dd=p[0]-(it2+b.h*p[1]);if(Math.abs(dd)<SNAP&&(!bestY||Math.abs(dd)<Math.abs(bestY.dd)))bestY={dd:dd,v:p[0]}})});
      if(bestY){ny+=bestY.dd;snapY=bestY.v}
    }
  }
  d.nx=Math.round(nx);d.ny=Math.round(ny);
  guide('gx',d.reorder?null:gx,H);guide('gy',d.reorder?null:snapY,H);
  var el=d.it.el;el.style.translate=(d.nx/d.scale).toFixed(2)+'px '+(d.ny/d.scale).toFixed(2)+'px';el.style.position='relative';el.style.zIndex='3';
  var keepAlign=d.snap&&canAlign(d.it);
  g.style.display='block';g.style.left=x+'px';g.style.top=y+'px';
  g.textContent=d.reorder?'drop to reorder':(keepAlign?'align '+d.snap:'x '+d.nx+', y '+d.ny);
  var p=$('#sel-pos');if(p)p.textContent=d.reorder?'drop here to reorder':'position: x '+(keepAlign?0:d.nx)+'px, y '+d.ny+'px'+(keepAlign?', aligned '+d.snap:'');
}
function endDrag(commit){
  if(!drag2)return;var d=drag2;drag2=null;
  doc.documentElement.classList.remove('sbx-drag');
  ['.line','.ghost','.gx','.gy'].forEach(function(s){ov.querySelector(s).style.display='none'});
  if(d.free){var el=d.it.el;el.style.translate='';el.style.position='';el.style.zIndex=''}
  if(window.innerWidth<900){panel.classList.remove('slim');if(!d.wasShut)panel.classList.remove('shut');fit()}
  if(!commit||d.idx==null){syncSel();return kickOv()}
  var L=d.it.L,id=d.it.id;
  if(d.free&&!d.reorder){
    var keepAlign=d.snap&&canAlign(d.it);
    if(keepAlign||d.nx!==d.nx0||d.ny!==d.ny0){
      change(function(s){var v=IV(s,id);if(keepAlign){setAlign(s,id,d.snap);v.nx=0}else v.nx=d.nx;v.ny=d.ny});
      toast(keepAlign?'aligned '+d.snap:'moved to x '+d.nx+', y '+d.ny);
    }
    return kickOv();
  }
  var full=orderOf(L).filter(function(k){return k!==d.it.k});
  var before=d.idx<d.sibs.length?d.sibs[d.idx]:null,at=before?full.indexOf(before):(d.sibs.length?full.indexOf(d.sibs[d.sibs.length-1])+1:full.length);
  full.splice(at,0,d.it.k);
  if(full.join()!==orderOf(L).join()){
    change(function(s){setOrder(s,L,full,d.it.k);if(d.free){var v=IV(s,id);v.ny=0}});
    renderLists();toast('moved '+L.meta[d.it.k].label);try{d.it.el.scrollIntoView({block:'nearest'})}catch(e){}
  }else syncSel();
  kickOv();
}
/* arrow keys nudge the selected hero item: 4px, shift 20px, kept inside the hero */
function keyNudge(e){
  if(mode!=='edit'||!selId||!doc)return;
  var m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!m)return;
  var t=e.target,tag=t&&t.tagName;if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA'||(t&&t.isContentEditable))return;
  var it=itemById(selId);if(!it||!isFree(it))return;
  e.preventDefault();
  var step=e.shiftKey?20:4,r=it.el.getBoundingClientRect(),H=heroBox();
  var dx=clampN(m[0]*step,H.l-r.left,H.r-r.right),dy=clampN(m[1]*step,H.t-r.top,H.b-r.bottom),id=selId;
  if(!dx&&!dy)return;
  change(function(s){var v=IV(s,id);v.nx=(v.nx||0)+dx;v.ny=(v.ny||0)+dy},'key-'+id);
}

function bindEdit(){
  buildOverlay();
  doc.documentElement.classList.toggle('sbx-edit',mode==='edit');
  var press=null,lp=0,lpX=0,lpY=0;
  function editable(e){return mode==='edit'&&!(e.target.closest&&e.target.closest('#sbx-ov'))}
  doc.addEventListener('pointermove',function(e){
    if(mode!=='edit'||e.pointerType!=='mouse')return;
    if(press&&!drag2&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>6)startDrag(press.id,press.x,press.y);
    if(drag2&&press){moveDrag(e.clientX,e.clientY,e.altKey);return}
    var id=editable(e)?itemOf(e.target):null;if(id!==hovId){hovId=id;kickOv()}
  },true);
  doc.addEventListener('pointerdown',function(e){
    if(!editable(e)||e.pointerType!=='mouse'||e.button>0)return;
    var id=itemOf(e.target);if(!id)return;
    e.preventDefault();press={id:id,x:e.clientX,y:e.clientY};try{e.target.setPointerCapture(e.pointerId)}catch(x){}
  },true);
  doc.addEventListener('pointerup',function(e){
    if(e.pointerType!=='mouse'||!press)return;press=null;
    if(drag2){endDrag(true);doc.__sbxSwallow=Date.now()}
  },true);
  /* a finger: hold still for half a second to pick the item up; moving first is a scroll */
  doc.addEventListener('touchstart',function(e){
    if(!editable(e)||e.touches.length>1)return;
    var id=itemOf(e.target);if(!id)return;
    var t=e.touches[0],x=t.clientX,y=t.clientY;clearTimeout(lp);
    lp=setTimeout(function(){lp=0;startDrag(id,x,y);try{navigator.vibrate&&navigator.vibrate(15)}catch(z){}},450);
    lpX=x;lpY=y;
  },{capture:true,passive:true});
  doc.addEventListener('touchmove',function(e){
    var t=e.touches[0];
    if(drag2){e.preventDefault();if(!drag2.byTab)moveDrag(t.clientX,t.clientY,false);return}
    if(lp&&t&&Math.hypot(t.clientX-lpX,t.clientY-lpY)>10){clearTimeout(lp);lp=0}
  },{capture:true,passive:false});
  doc.addEventListener('touchend',function(e){
    clearTimeout(lp);lp=0;
    if(drag2&&!drag2.byTab){endDrag(true);doc.__sbxSwallow=Date.now();e.preventDefault()}
  },{capture:true,passive:false});
  doc.addEventListener('touchcancel',function(){clearTimeout(lp);lp=0;if(drag2&&!drag2.byTab)endDrag(false)},true);
  doc.addEventListener('contextmenu',function(e){if(mode==='edit'&&itemOf(e.target))e.preventDefault()},true);
  /* every tap in edit mode selects instead of acting */
  doc.addEventListener('click',function(e){
    if(mode!=='edit')return;
    if(e.target.closest&&e.target.closest('#sbx-ov'))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(doc.__sbxSwallow&&Date.now()-doc.__sbxSwallow<400)return;
    select(itemOf(e.target));
  },true);
  doc.addEventListener('submit',function(e){if(mode==='edit'){e.preventDefault();e.stopImmediatePropagation()}},true);
  doc.addEventListener('keydown',function(e){if(e.key==='Escape')select(null);else keyNudge(e)},true);
  win.addEventListener('scroll',kickOv,{passive:true});
}

/* the selected item card */
function renderSel(){
  var box=$('#g-sel'),it=selId&&itemById(selId);
  box.hidden=!it;$('#intro').hidden=!!it;
  if(!it)return;
  var hero=HERO_LISTS.indexOf(it.L.id)>=0;
  $('#sel-name').textContent=it.L.meta[it.k].label;
  $('#sel-sub').textContent=it.L.meta[it.k].sel+(hero?', size and nudge are for '+vp:'');
  $('#sel-beside-w').hidden=it.L.id!=='hero';
  $('#sel-hero').hidden=!hero;$('#sel-sec').hidden=hero;
  $('#sel-only-t').textContent='only this size ('+vp+')';
  syncSel();
}
function syncSel(){
  var it=selId&&itemById(selId);if(!it)return;
  var c=cur(selId),o=orderOf(it.L),i=o.indexOf(it.k);
  $$('#sel-align button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.al===(c.align||'')?'true':'false')});
  $('#sel-beside').checked=c.beside;$('#sel-only').checked=c.only;
  $('#sel-scale').value=Math.round(c.scale*100);$('#sel-o-scale').textContent=Math.round(c.scale*100)+'%';
  $('#sel-pos').textContent='position: x '+c.nx+'px, y '+c.ny+'px'+(c.align?', aligned '+c.align:'');
  $('#sel-nx').value=c.nx;$('#sel-o-nx').textContent=c.nx+'px';$('#sel-ny').value=c.ny;$('#sel-o-ny').textContent=c.ny+'px';
  $('#sel-sp').value=c.space==null?40:c.space;$('#sel-o-sp').textContent=c.space==null?'current':c.space+'px';
  $('#sel-up').disabled=i<=0;$('#sel-down').disabled=i>=o.length-1;
  var h=isHidden(it.L,it.k);$('#sel-hide').textContent=h?'show':'hide';$('#sel-hide').setAttribute('aria-pressed',h?'true':'false');
}
function setupSel(){
  $('#sel-done').addEventListener('click',function(){select(null)});
  $('#sel-align').addEventListener('click',function(e){var b=e.target.closest('button');if(!b||!selId)return;var id=selId,v=b.dataset.al;
    change(function(s){var i=I(s,id);if(i.only){var x=IV(s,id);x.align=x.align===v?null:v}else i.align=i.align===v?null:v})});
  $('#sel-beside').addEventListener('change',function(e){var id=selId,v=e.target.checked;change(function(s){I(s,id).beside=v})});
  $('#sel-only').addEventListener('change',function(e){var id=selId,v=e.target.checked;change(function(s){var i=I(s,id);i.only=v;if(v&&i.align){IV(s,id).align=i.align}})});
  [['#sel-scale','scale',100],['#sel-nx','nx',1],['#sel-ny','ny',1]].forEach(function(p){
    $(p[0]).addEventListener('input',function(e){var id=selId,v=+e.target.value/p[2];change(function(s){IV(s,id)[p[1]]=v},'sel-'+p[1])});
  });
  $('#sel-nreset').addEventListener('click',function(){var id=selId;change(function(s){delete IV(s,id).scale})});
  $('#sel-preset').addEventListener('click',function(){var id=selId;change(function(s){var x=IV(s,id),i=I(s,id);delete x.nx;delete x.ny;delete x.align;delete i.align})});
  document.addEventListener('keydown',keyNudge);
  $('#sel-sp').addEventListener('input',function(e){var id=selId,v=+e.target.value;change(function(s){I(s,id).space=v},'sel-sp')});
  $('#sel-spreset').addEventListener('click',function(){var id=selId;change(function(s){delete I(s,id).space})});
  ['up','down'].forEach(function(d){$('#sel-'+d).addEventListener('click',function(){
    var it=itemById(selId);if(!it)return;var o=orderOf(it.L),i=o.indexOf(it.k),j=d==='up'?i-1:i+1;if(j<0||j>=o.length)return;
    o.splice(i,1);o.splice(j,0,it.k);change(function(s){setOrder(s,it.L,o,it.k)});renderLists();
  })});
  $('#sel-hide').addEventListener('click',function(){var id=selId;change(function(s){var p=s.hidden.indexOf(id);if(p>=0)s.hidden.splice(p,1);else s.hidden.push(id)});renderLists()});
  $$('[data-mode]').forEach(function(b){b.addEventListener('click',function(){
    mode=b.dataset.mode;save();syncControls();
    if(doc)doc.documentElement.classList.toggle('sbx-edit',mode==='edit');
    if(mode!=='edit'){hovId=null}kickOv();toast(mode==='edit'?'edit: tap an item to pick it':'browse: the page works as usual, links stay put');
  })});
}

/* ---------- start ---------- */
try{var ui=JSON.parse(localStorage.getItem(KEY+'ui')||'null');if(ui){if(PAGES[ui.page])page=ui.page;if(VPS[ui.vp])vp=ui.vp;if(ui.mode==='browse')mode='browse'}}catch(e){}
if(!page)page='home';
if(!localStorage.getItem(KEY+'ui'))vp=window.innerWidth<900?'phone':'desktop';
setup();load();
})();
