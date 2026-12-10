/* lab sandbox probe (2026-12-10): the first script in the preview frame. it reports the page's script errors,
   failed loads and blocked requests to the sandbox panel, so a script that breaks under srcdoc is named, not silent.
   it changes nothing on the page. */
(function(){
  var P;try{P=window.parent;if(!P||P===window||typeof P.sbxNote!=='function')return}catch(e){return}
  function note(kind,msg){try{P.sbxNote(kind,String(msg).slice(0,400))}catch(e){}}
  window.addEventListener('error',function(e){
    var t=e.target;
    if(t&&t!==window&&t.tagName){note('load',t.tagName.toLowerCase()+' failed to load: '+(t.src||t.href||''));return}
    /* the browser's resize observer notice: benign (the observer runs again next frame), so it is not listed */
    if(/ResizeObserver loop/.test(e.message||''))return;
    note('error',(e.message||'script error')+(e.filename?' ('+e.filename.replace(location.origin,'')+':'+e.lineno+')':''));
  },true);
  window.addEventListener('unhandledrejection',function(e){var r=e.reason;note('promise',(r&&(r.message||r.name))||r)});
  document.addEventListener('securitypolicyviolation',function(e){note('csp',e.violatedDirective+' blocked '+(e.blockedURI||'inline'))});
  var ce=console.error;
  console.error=function(){try{note('console',[].map.call(arguments,function(a){return a&&a.message?a.message:String(a)}).join(' '))}catch(x){}return ce.apply(console,arguments)};
})();
