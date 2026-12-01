(function(){
'use strict';
var BOOT=window.__BOOT;
var S=BOOT.data,base=JSON.stringify(S),TODAY=BOOT.today||'',SRC=BOOT.src||'',LINK=BOOT.url||'';
var tab='',q='',list={},listOpen=false,placed=null,sending=false,sendErr='',firstPaint=true;
var form={name:'',phone:'',vehicle:'',when:'',note:''};
var chef=false,role='',pin='',view='site',loginOpen=false,loginErr='',loginBusy=false,editTab='services';
var adm={editorPin:'',deskPin:'',notifyEmail:''},admInfo=null,admBusy=false,admMsg='';
var dirty=false,busy=false,statusMsg='',confirmId='';
var enqs=[],enqAt='',enqLoaded=false,enqErr='',polling=false,maxSeen=0;
var posterLabel='',qrErr='',qrLoading=false;
var app=document.getElementById('app');
var toastEl=document.createElement('div');
toastEl.className='toast';toastEl.setAttribute('role','status');toastEl.hidden=true;
document.body.appendChild(toastEl);
var toastTimer=0,actx=null;

/* ---------- icons ---------- */
function svg(d,w){return '<svg viewBox="0 0 24 24" width="'+(w||24)+'" height="'+(w||24)+'" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';}
var IC={
  wrench:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  drop:'<path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z"/>',
  gear:'<circle cx="12" cy="12" r="3.4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  disc:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4"/>',
  bolt:'<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
  tractor:'<circle cx="17" cy="16.5" r="4"/><circle cx="6.5" cy="18" r="2.2"/><path d="M13.4 13.6V8H8.5L7 5H4v10.8M13.4 13.6H10M17 12.5V9h2.5"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  box:'<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
  plus:'<path d="M12 5v14M5 12h14" stroke-width="2.6"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  pin:'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>'
};
function iconFor(it){
  var s=((it.name||'')+' '+(it.desc||'')).toLowerCase();
  if(it.kind==='offer'&&!/tractor|solis|oil|brake|filter/.test(s))return IC.star;
  if(/tractor|solis|pto|planting|farm/.test(s))return IC.tractor;
  if(/brake|disc|pad/.test(s))return IC.disc;
  if(/oil|lubric|fluid|hydraulic|seal|coolant/.test(s))return IC.drop;
  if(/battery|alternator|starter|electric|lamp|light/.test(s))return IC.bolt;
  if(/engine|diagnos|tune|cooling|overheat|timing/.test(s))return IC.gear;
  if(it.kind==='part')return IC.box;
  return IC.wrench;
}

/* ---------- helpers ---------- */
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function uid(){return Math.random().toString(36).slice(2,8);}
function fmt(n){var v=Math.round(Number(n||0)*100)/100,p=String(v).split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');return p.join('.');}
function money(n){return (String(S.currency||'').trim()+' '+fmt(n)).trim();}
function gimg(id,w){return 'https://lh3.googleusercontent.com/d/'+encodeURIComponent(id)+'=w'+w;}
var CAT={rows:null,map:{},groups:[],loading:false,err:''},catGroup='',catLimit=30;
function loadCat(){
  if(CAT.rows||CAT.loading)return;
  CAT.loading=true;CAT.err='';
  run('getCatalogue',[],function(r){
    CAT.loading=false;CAT.rows=r.rows||[];CAT.groups=r.groups||[];CAT.map={};
    CAT.rows.forEach(function(x){CAT.map['c:'+x[0]]={id:'c:'+x[0],kind:'part',cat:'',name:x[1],desc:x[0],code:x[0],price:x[3],was:0,from:false,unit:'',time:'',includes:'',tag:'',img:x[4]||'',avail:true,until:''};});
    refreshCat();
  },function(msg){CAT.loading=false;CAT.err=msg||'Could not load the parts list.';refreshCat();});
}
function refreshCat(){var c=document.getElementById('content');if(c&&!chef&&(tab==='parts'||q.trim()))c.innerHTML=contentHtml();}
function getItem(id){
  for(var i=0;i<S.items.length;i++){if(S.items[i].id===id)return S.items[i];}
  return CAT.map[id]||null;
}
function catRowHtml(it){
  return '<div class="prow rv'+(it.img?' has':'')+'">'+(it.img?'<img class="pbg" src="'+esc(gimg(it.img,700))+'" alt="" loading="lazy" decoding="async">':'<span class="pbg ph">'+svg(IC.star,88)+'</span>')+
    '<div class="pshade"></div><div class="pin"><div class="pr-main"><b>'+esc(it.name)+'</b><span class="pr-code">'+esc(it.code)+'</span></div><div class="pfoot"><div class="pr-price">'+(it.price==null?'<span class="ask">Ask for price</span>':'<span class="cur">'+esc(S.currency)+'</span><span>'+esc(fmt(it.price))+'</span>')+'</div><div data-ctl="'+esc(it.id)+'">'+ctlHtml(it)+'</div></div></div></div>';
}
function catHtml(term,limit){
  if(CAT.err)return '<p class="empty">'+esc(CAT.err)+' <button class="btn sm" data-act="catretry">Try again</button></p>';
  if(!CAT.rows)return '<p class="loadrow" role="status">'+gearSvg(26,'spin')+'Fetching our parts list...</p><div class="pgrid" aria-busy="true" aria-label="Loading parts"><div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>';
  var g=term?'':catGroup;
  var rows=CAT.rows.filter(function(r){
    if(g&&r[2]!==g)return false;
    return !term||(r[0]+' '+r[1]).toLowerCase().indexOf(term)>=0;
  });
  var shown=rows.slice(0,limit),h='';
  if(!rows.length)return term?'':'<p class="empty">No parts in this group yet.</p>';
  h+='<div class="pgrid">'+shown.map(function(r){return catRowHtml(CAT.map['c:'+r[0]]);}).join('')+'</div>';
  if(rows.length>shown.length)h+='<button class="btn big more" data-act="catmore">Show more ('+(rows.length-shown.length)+' left)</button>';
  return h;
}
function partsTabHtml(){
  var h=partTypesHtml()+sectionsHtml('part','').html;
  if(CAT.rows&&CAT.rows.length||!CAT.rows){
    h+='<section class="sect"><div class="sh"><h2>Parts price list</h2>'+(CAT.rows?'<span class="cnt">'+CAT.rows.length+' parts</span>':'')+'</div>';
    if(CAT.groups.length>1)h+='<nav class="cats sub" aria-label="Part groups"><button class="chip'+(!catGroup?' on':'')+'" data-act="catgrp" data-id="">All</button>'+CAT.groups.map(function(x){return '<button class="chip'+(catGroup===x?' on':'')+'" data-act="catgrp" data-id="'+esc(x)+'">'+esc(x)+'</button>';}).join('')+'</nav>';
    h+=catHtml('',catLimit)+'</section>';
  }
  return h+'<p class="note">Prices are estimates and may change. Stock changes daily. Add what you need to your list and we will confirm price and availability.</p>';
}
function getCat(id){for(var i=0;i<S.categories.length;i++){if(S.categories[i].id===id)return S.categories[i];}return null;}
function toast(msg){toastEl.textContent=msg;toastEl.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(function(){toastEl.hidden=true;},2800);}
function cleanErr(e){return String(e&&e.message?e.message:e).replace(/^Error:\s*/,'');}
var API=(typeof window.SICHEY_API==='string'&&window.SICHEY_API)||'';
function run(fn,args,ok,fail){
  if(API){   // fast site on GitHub: talk to the Apps Script web app over the internet
    fetch(API,{method:'POST',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn:fn,args:args})})
      .then(function(r){return r.json();})
      .then(function(j){if(j&&j.ok)ok(j.result);else fail(cleanErr((j&&j.error)||'Something went wrong. Please try again.'));})
      .catch(function(){fail('No connection. Please check your internet and try again.');});
    return;
  }
  var r=google.script.run.withSuccessHandler(ok).withFailureHandler(function(e){fail(cleanErr(e));});
  r[fn].apply(r,args);
}
function authFail(msg){
  if(chef&&/^(Wrong PIN|Too many wrong|The admin has not|This PIN can only|Only the admin)/.test(msg)){chef=false;role='';pin='';view='site';loginOpen=true;loginErr=msg;render();return true;}
  return false;
}
function unlockAudio(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.resume)actx.resume();}catch(e){}}
function beep(){
  try{
    if(!actx)return;
    var o=actx.createOscillator(),g=actx.createGain();
    o.connect(g);g.connect(actx.destination);o.frequency.value=880;
    g.gain.setValueAtTime(0.2,actx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+0.5);
    o.start();o.stop(actx.currentTime+0.5);
  }catch(e){}
}
function digits(s){return String(s||'').replace(/[^0-9+]/g,'');}
function canEdit(){return role==='editor'||role==='admin';}
function keyOf(el){
  if(!el||!el.getAttribute||el===document.body)return null;
  var a=['data-act','data-k','data-f','data-id'].map(function(n){return el.getAttribute(n);});
  return a.some(Boolean)?a:null;
}
function refocus(a){
  var sel='';
  ['data-act','data-k','data-f','data-id'].forEach(function(n,i){if(a[i])sel+='['+n+'="'+a[i]+'"]';});
  var el=sel&&app.querySelector(sel);
  if(el)el.focus();
}
function shade(hex,f){var n=parseInt(hex.slice(1),16),c=[n>>16&255,n>>8&255,n&255].map(function(v){return Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f)));});return '#'+c.map(function(v){return ('0'+v.toString(16)).slice(-2);}).join('');}
function applyTheme(){
  var de=document.documentElement;de.className=S.theme==='christmas'?'xmas':'';
  var st=de.style,ks=['--accent','--accent-soft','--bar','--t1','--t2','--hero-a'];
  if(S.brand&&/^#[0-9a-fA-F]{6}$/.test(S.brand)){
    var b=S.brand,n=parseInt(b.slice(1),16);
    st.setProperty('--accent',b);st.setProperty('--accent-soft',shade(b,.88));st.setProperty('--bar',shade(b,.65));
    st.setProperty('--t1',shade(b,.18));st.setProperty('--t2',shade(b,-.35));st.setProperty('--hero-a','rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+',.8)');
  }else ks.forEach(function(k){st.removeProperty(k);});
}

/* ---------- data views ---------- */
function offersLive(all){return S.items.filter(function(i){return i.kind==='offer'&&(all||(i.avail&&(!i.until||i.until>=TODAY)));});}
function daysLeft(until){
  if(!until||!TODAY)return '';
  var d=Math.round((Date.parse(until)-Date.parse(TODAY))/86400000);
  if(isNaN(d))return '';
  if(d<0)return 'Ended';
  if(d===0)return 'Ends today';
  if(d===1)return '1 day left';
  if(d<=14)return d+' days left';
  var m=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],p=until.split('-');
  return 'Until '+Number(p[2])+' '+m[Number(p[1])-1];
}
function priceHtml(it){
  var cur='<span class="cur">'+esc(S.currency)+'</span>';
  if(it.price==null)return '<span class="ask">'+esc(it.unit||'Ask for price')+'</span>';
  if(it.price===0)return '<span class="free">Free</span>';
  var h=(it.from?'<span class="pre">From</span>':'')+cur+'<span>'+esc(fmt(it.price))+'</span>';
  if(it.was&&it.was>it.price)h+='<span class="was">'+esc(fmt(it.was))+'</span>';
  if(it.unit)h+='<span class="per">'+esc(it.unit)+'</span>';
  return h;
}
function tileStyle(it){
  if(it.kind==='offer')return 'background:linear-gradient(145deg,var(--accent),'+(S.theme==='christmas'?'#0E6B47':'#F59E0B')+')';
  if(it.kind==='part')return 'background:linear-gradient(145deg,#52627A,#2D3A52)';
  return 'background:linear-gradient(145deg,var(--t1),var(--t2))';
}
function tileHtml(it){
  var inner=it.img?'<img class="ph" data-pid="'+esc(it.img)+'" src="'+esc(gimg(it.img,300))+'" alt="" loading="lazy" decoding="async">':(it.id==='m1'&&PX.cx5?'<img class="ph" src="'+PX.cx5+'" alt="">':svg(iconFor(it),32));
  return '<div class="tile" style="'+tileStyle(it)+'">'+inner+'</div>';
}
function totals(){
  var lines=[],count=0,total=0,ask=false;
  S.items.forEach(function(it){
    var n=list[it.id]||0;
    if(n>0&&it.avail){lines.push({item:it,qty:n});count+=n;if(it.price==null)ask=true;else total+=n*it.price;}
  });
  Object.keys(list).forEach(function(id){
    if(id.indexOf('c:')!==0)return;
    var it=CAT.map[id],n=list[id]||0;
    if(it&&n>0){lines.push({item:it,qty:n});count+=n;if(it.price==null)ask=true;else total+=n*it.price;}
  });
  return {lines:lines,count:count,total:total,ask:ask};
}
function stepHtml(it,n){
  return '<div class="step"><button class="sbtn" data-act="dec" data-id="'+it.id+'" aria-label="Remove one '+esc(it.name)+'">&minus;</button><span class="qty" aria-live="polite">'+n+'</span><button class="sbtn" data-act="inc" data-id="'+it.id+'" aria-label="Add one '+esc(it.name)+'">+</button></div>';
}
function ctlHtml(it){
  if(!it)return '';
  var n=list[it.id]||0;
  if(n>0)return stepHtml(it,n);
  return '<button class="addbtn" data-act="inc" data-id="'+it.id+'" aria-label="Add '+esc(it.name)+' to my list">'+svg(IC.plus,18)+'Add to list</button>';
}
function includesList(it){return String(it.includes||'').split('\n').map(function(x){return x.trim();}).filter(Boolean);}
function cardHtml(it,i){
  var off=it.kind==='offer',inc=includesList(it),meta='';
  if(it.time)meta+='<span class="mchip">'+esc(it.time)+'</span>';
  if(off&&it.until)meta+='<span class="mchip hot">'+esc(daysLeft(it.until))+'</span>';
  var h='<article class="card'+(off?' offer':'')+(it.avail?'':' off')+(firstPaint?' enter':'')+'" style="--i:'+Math.min(i,6)+'"><div class="c-top">'+tileHtml(it)+'<div class="c-main"><div class="c-title"><h3>'+esc(it.name)+'</h3>'+(it.tag?'<span class="tag">'+esc(it.tag)+'</span>':'')+'</div>'+
    (it.desc?'<p class="desc">'+esc(it.desc)+'</p>':'')+(meta?'<div class="meta">'+meta+'</div>':'')+'</div></div>';
  if(inc.length)h+='<details class="inc"><summary>What is included</summary><ul>'+inc.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></details>';
  h+='<div class="c-foot"><div class="price">'+priceHtml(it)+'</div><div data-ctl="'+it.id+'">'+ctlHtml(it)+'</div></div></article>';
  return h;
}
function match(it,term){return !term||(it.name+' '+it.desc+' '+it.tag+' '+it.includes).toLowerCase().indexOf(term)>=0;}
function sectionsHtml(kind,term){
  var out='',n=0;
  S.categories.forEach(function(c){
    if(c.kind!==kind)return;
    var items=S.items.filter(function(i){return i.kind===kind&&i.cat===c.id&&i.avail&&match(i,term);});
    if(!items.length)return;
    n+=items.length;
    out+='<section class="sect"><div class="sh"><h2>'+esc(c.name)+'</h2><span class="cnt">'+items.length+(items.length===1?' item':' items')+'</span></div>'+items.map(cardHtml).join('')+'</section>';
  });
  return {html:out,n:n};
}
function offersHtml(term){
  var items=offersLive(false).filter(function(i){return match(i,term);});
  var h='<section class="sect"><div class="sh"><h2>'+esc(S.offersTitle||'Special offers')+'</h2><span class="cnt">'+items.length+(items.length===1?' offer':' offers')+'</span></div>'+(S.offersSub?'<p class="lead">'+esc(S.offersSub)+'</p>':'');
  if(!items.length)h+='<p class="empty">'+(term?'No offers match.':'No offers right now. Please check our services, or ask at the counter.')+'</p>';
  else h+=items.map(cardHtml).join('')+'<p class="fine" style="padding-top:14px">Offers are subject to inspection and availability. Prices exclude any extra parts unless stated.</p>';
  return {html:h+'</section>',n:items.length};
}
function visitHtml(){
  var h='<section class="sect"><div class="sh"><h2>Visit us</h2></div><p class="lead">Walk in, or send us a list and we will call you to book a time.</p>';
  (S.branches||[]).forEach(function(b){
    h+='<div class="branch"><h3>'+esc(b.name)+'</h3>'+(b.addr?'<p>'+esc(b.addr)+'</p>':'')+(b.hours?'<p>'+esc(b.hours)+'</p>':'')+'<div class="brow">'+
      (b.phone?'<a class="btn sm" href="tel:'+esc(digits(b.phone))+'">'+svg(IC.phone,18)+'Call '+esc(b.phone)+'</a>':'')+
      (b.map?'<a class="btn sm" href="'+esc(b.map)+'" target="_blank" rel="noopener">'+svg(IC.pin,18)+'Directions</a>':'')+'</div></div>';
  });
  if((S.why||[]).length)h+='<div class="why">'+S.why.map(function(w){return '<div><b>'+esc(w.t)+'</b><span>'+esc(w.d)+'</span></div>';}).join('')+'</div>';
  return h+'</section>';
}
function contentHtml(){
  var term=q.trim().toLowerCase();
  if(term){
    var a=offersLive(false).filter(function(i){return match(i,term);}),h='';
    var sv=sectionsHtml('service',term),pt=sectionsHtml('part',term);
    if(!CAT.rows)loadCat();
    var cp=CAT.rows?catHtml(term,20):'<p class="empty">Loading parts...</p>';
    if(cp&&!/^<p class="empty">No/.test(cp))pt.html+=cp;
    if(a.length)h+='<section class="sect"><div class="sh"><h2>Offers</h2></div>'+a.map(cardHtml).join('')+'</section>';
    h+=sv.html?'<div><p class="lead" style="margin-top:22px"><b>Services</b></p></div>'+sv.html:'';
    h+=pt.html?'<div><p class="lead" style="margin-top:22px"><b>Parts</b></p></div>'+pt.html:'';
    return h||'<p class="empty">Nothing matches &ldquo;'+esc(q.trim())+'&rdquo;. Try another word, or ask us at the counter.</p>';
  }
  if(tab==='offers')return tilesHtml()+offersHtml('').html+brandsHtml();
  if(tab==='services'){var s=sectionsHtml('service','');return (s.html?tilesHtml()+bayHtml()+brandsHtml():'')+s.html||'<p class="empty">Our services are being updated. Please ask at the counter.</p>';}
  if(tab==='parts'){loadCat();return partsTabHtml();}
  return visitHtml();
}
function renderSite(){
  var live=offersLive(false).length;
  if(!tab)tab=live?'offers':'services';
  if(tab==='offers'&&!live)tab='services';
  var xm=S.theme==='christmas';
  var h=chef?staffBar():'';
  if(S.sample)h+='<div class="preview">Preview: prices and details are samples until the owner confirms them.</div>';
  h+='<header class="hero'+(heroPics().length?' photo':(PX.drvBody?' scn':''))+'">'+heroSlides()+(xm?snowHtml():'')+(heroPics().length?'':sceneHtml())+'<div class="hero-in"><span class="eyebrow">'+svg(IC.star,16)+(xm?'Merry Christmas from our team':'Sales, parts and service')+'</span><h1>'+esc(S.name)+'</h1>'+(S.tagline?'<p class="sub">'+esc(S.tagline)+'</p>':'')+
    '<div class="hero-cta">'+(S.phone?'<a class="hbtn solid" href="tel:'+esc(digits(S.phone))+'">'+svg(IC.phone,18)+'Call us</a>':'')+(S.whatsapp?'<a class="hbtn" href="https://wa.me/'+esc(S.whatsapp)+'" target="_blank" rel="noopener">'+svg(IC.chat,18)+'WhatsApp</a>':'')+'</div></div></header>';
  h+='<div class="wrap"><div class="search">'+svg(IC.search,22)+'<input id="q" type="search" data-k="q" placeholder="Search services and parts" aria-label="Search services and parts" autocomplete="off" value="'+esc(q)+'"></div>';
  h+='<nav class="cats" id="cats" aria-label="Sections">'+
    (live?'<button class="chip'+(tab==='offers'?' on':'')+'" data-act="goto" data-id="offers">Offers<span class="dot"></span></button>':'')+
    '<button class="chip'+(tab==='services'?' on':'')+'" data-act="goto" data-id="services">Services</button>'+
    '<button class="chip'+(tab==='parts'?' on':'')+'" data-act="goto" data-id="parts">Parts</button>'+
    '<button class="chip'+(tab==='visit'?' on':'')+'" data-act="goto" data-id="visit">Visit us</button></nav>';
  h+='<div id="content">'+contentHtml()+'</div>';
  if(!chef)h+='<footer class="foot"><button class="btn ghost sm" data-act="login">Staff</button></footer>';
  return h+'</div><div id="cartbar" class="cartbar"></div><div id="sheet-host"></div>';
}
var VID=0;
function suvSvg(cls){
  var u='s'+(VID++),body='M18 104C16 90 22 82 40 78L100 72C112 50 128 30 154 26L262 24C290 26 312 50 328 70L374 80C394 84 404 94 404 108L404 117C404 121 400 123 396 123L24 123C20 123 18 121 18 117Z';
  return '<svg class="veh suv '+(cls||'')+'" viewBox="0 0 420 152" aria-hidden="true" style="overflow:visible"><defs>'+
  '<linearGradient id="'+u+'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edf3"/><stop offset=".38" stop-color="#b8c2d0"/><stop offset=".72" stop-color="#6f7c8f"/><stop offset="1" stop-color="#3a4558"/></linearGradient>'+
  '<linearGradient id="'+u+'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfe8fb"/><stop offset=".45" stop-color="#5f86a8"/><stop offset="1" stop-color="#1c3148"/></linearGradient>'+
  '<radialGradient id="'+u+'r" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#b9c0cb"/><stop offset="1" stop-color="#6c7482"/></radialGradient>'+
  '<radialGradient id="'+u+'h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7cf" stop-opacity=".95"/><stop offset="1" stop-color="#fff7cf" stop-opacity="0"/></radialGradient>'+
  '<linearGradient id="'+u+'s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
  '<clipPath id="'+u+'c"><path d="'+body+'"/></clipPath></defs>'+
  '<ellipse cx="212" cy="146" rx="196" ry="7" fill="#000" opacity=".4"/>'+
  '<path d="'+body+'" fill="url(#'+u+'b)"/>'+
  '<path d="M108 72C122 46 138 35 158 34L258 33C280 34 298 52 312 72Z" fill="url(#'+u+'g)"/>'+
  '<path d="M122 64C134 48 146 40 160 38L192 37L150 66Z" fill="#fff" opacity=".28"/>'+
  '<rect x="198" y="34" width="9" height="40" fill="#4a5568"/><path d="M104 73L310 73" stroke="#2f3846" stroke-width="2"/>'+
  '<path d="M40 81L100 75C112 54 128 34 154 30L262 28" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>'+
  '<path d="M204 75V117M140 76V113M300 76V113" stroke="#1d2430" stroke-opacity=".5" stroke-width="1.6"/>'+
  '<rect x="214" y="92" width="16" height="3" rx="1.5" fill="#2b3340"/><rect x="150" y="92" width="16" height="3" rx="1.5" fill="#2b3340"/>'+
  '<path d="M292 72L312 72L318 78L296 78Z" fill="#303a49"/>'+
  '<path d="M18 112H404V123C404 126 400 127 396 127H24C20 127 18 126 18 123Z" fill="#242c3a"/>'+
  '<path d="M18 92L26 90V100L18 102Z" fill="#ff3b3b"/><path d="M394 90L404 95V103L390 100Z" fill="#fffbe6"/><ellipse cx="402" cy="96" rx="30" ry="18" fill="url(#'+u+'h)" class="glow"/>'+
  '<path d="M396 106H404V110H396Z" fill="#f4b400" opacity=".8"/>'+
  '<g clip-path="url(#'+u+'c)"><rect class="shine" x="-120" y="20" width="90" height="110" fill="url(#'+u+'s)" transform="skewX(-18)"/></g>'+
  [92,330].map(function(x){return '<circle cx="'+x+'" cy="118" r="37" fill="#0b0e14"/><circle cx="'+x+'" cy="118" r="32" fill="#14171d"/><g class="wh" style="transform-origin:'+x+'px 118px"><circle cx="'+x+'" cy="118" r="23" fill="url(#'+u+'r)"/>'+[0,72,144,216,288].map(function(a){return '<path d="M'+x+' 118L'+(x+20*Math.sin(a*Math.PI/180)).toFixed(1)+' '+(118-20*Math.cos(a*Math.PI/180)).toFixed(1)+'" stroke="#59606d" stroke-width="3.2" stroke-linecap="round"/>';}).join('')+'<circle cx="'+x+'" cy="118" r="5" fill="#2a2f39"/></g>';}).join('')+
  '</svg>';
}
function tractorSvg(cls){
  var u='t'+(VID++);
  var red='<stop offset="0" stop-color="#ff4a4a"/><stop offset=".45" stop-color="#d4111f"/><stop offset="1" stop-color="#7d0712"/>';
  function wheel(x,y,R,lug){
    var o='<circle cx="'+x+'" cy="'+y+'" r="'+R+'" fill="#0c0d10"/><g class="wh" style="transform-origin:'+x+'px '+y+'px"><circle cx="'+x+'" cy="'+y+'" r="'+(R-4)+'" fill="none" stroke="#1b1d22" stroke-width="'+(R*.2)+'" stroke-dasharray="'+lug+' '+(lug*.8)+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(R*.55)+'" fill="#17191e"/><circle cx="'+x+'" cy="'+y+'" r="'+(R*.46)+'" fill="url(#'+u+'r)"/>';
    for(var i=0;i<6;i++){var a=i*60*Math.PI/180;o+='<circle cx="'+(x+R*.32*Math.sin(a)).toFixed(1)+'" cy="'+(y-R*.32*Math.cos(a)).toFixed(1)+'" r="'+(R*.05)+'" fill="#555b66"/>';}
    return o+'<circle cx="'+x+'" cy="'+y+'" r="'+(R*.2)+'" fill="url(#'+u+'a)"/></g>';
  }
  var hood='M186 86C204 78 228 76 252 76L322 80C342 82 354 96 356 112L356 142L196 142L186 122Z';
  return '<svg class="veh trac '+(cls||'')+'" viewBox="0 0 400 232" aria-hidden="true" style="overflow:visible"><defs>'+
  '<linearGradient id="'+u+'a" x1="0" y1="0" x2="0" y2="1">'+red+'</linearGradient>'+
  '<radialGradient id="'+u+'r" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#b9c0cb"/><stop offset="1" stop-color="#6c7482"/></radialGradient>'+
  '<linearGradient id="'+u+'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4ecff"/><stop offset=".5" stop-color="#5f86a8"/><stop offset="1" stop-color="#1c3148"/></linearGradient>'+
  '<radialGradient id="'+u+'h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7cf" stop-opacity=".95"/><stop offset="1" stop-color="#fff7cf" stop-opacity="0"/></radialGradient>'+
  '<linearGradient id="'+u+'s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
  '<clipPath id="'+u+'c"><path d="'+hood+'"/><path d="M44 120C54 72 96 58 130 62C162 66 184 92 192 124L172 124C164 102 148 90 128 88C98 86 70 98 62 124Z"/></clipPath></defs>'+
  '<ellipse cx="210" cy="224" rx="190" ry="7" fill="#000" opacity=".4"/>'+
  '<rect x="262" y="26" width="9" height="54" rx="2" fill="#2a2e36"/><rect x="258" y="22" width="17" height="7" rx="3" fill="#15171c"/>'+
  '<path d="M60 22H186L192 100H56Z" fill="url(#'+u+'g)"/><path d="M70 28H120L96 96H64Z" fill="#fff" opacity=".22"/>'+
  '<path d="M58 22L66 22L64 100L56 100Z M180 22L188 22L192 100L184 100Z" fill="url(#'+u+'a)"/>'+
  '<rect x="54" y="8" width="138" height="15" rx="6" fill="#eef0f4"/><rect x="54" y="19" width="138" height="4" fill="#b7bcc6"/>'+
  '<rect x="112" y="1" width="22" height="8" rx="3" fill="#f4b400"/>'+
  '<rect x="52" y="98" width="142" height="26" rx="5" fill="url(#'+u+'a)"/>'+
  '<path d="'+hood+'" fill="url(#'+u+'a)"/>'+
  '<path d="M200 82C220 77 238 77 256 77L318 81" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.4"/>'+
  '<text x="214" y="124" font-family="Inter,Arial,sans-serif" font-weight="800" font-style="italic" font-size="21" fill="#fff" letter-spacing="1">NOVA</text>'+
  '<rect x="338" y="94" width="18" height="44" rx="3" fill="#13151a"/>'+[100,108,116,124,132].map(function(y){return '<rect x="341" y="'+y+'" width="13" height="2.4" fill="#4a505c"/>';}).join('')+
  '<rect x="336" y="86" width="22" height="9" rx="4" fill="#fffbe6"/><ellipse cx="352" cy="92" rx="36" ry="20" fill="url(#'+u+'h)" class="glow"/>'+
  '<rect x="130" y="136" width="210" height="14" rx="4" fill="#1e2128"/><rect x="348" y="130" width="18" height="34" rx="4" fill="#15171c"/>'+
  '<path d="M44 120C54 72 96 58 130 62C162 66 184 92 192 124L172 124C164 102 148 90 128 88C98 86 70 98 62 124Z" fill="url(#'+u+'a)"/>'+
  '<path d="M52 108C62 80 92 66 126 66" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.2"/>'+
  '<g clip-path="url(#'+u+'c)"><rect class="shine" x="-120" y="20" width="80" height="150" fill="url(#'+u+'s)" transform="skewX(-18)"/></g>'+
  wheel(122,154,70,13)+wheel(318,188,42,9)+'</svg>';
}

function gearSvg(size,cls){
  var n=8,pts=[],R=22,Ri=17,i,a;
  for(i=0;i<n;i++){a=i*2*Math.PI/n;[[-.17,Ri],[-.1,R],[.1,R],[.17,Ri]].forEach(function(p){var t=a+p[0]*Math.PI/2*1.0;pts.push((30+p[1]*Math.cos(t)).toFixed(1)+','+(30+p[1]*Math.sin(t)).toFixed(1));});}
  return '<svg class="gear '+(cls||'')+'" width="'+size+'" height="'+size+'" viewBox="0 0 60 60" aria-hidden="true"><polygon points="'+pts.join(' ')+'" fill="currentColor"/><circle cx="30" cy="30" r="8" fill="var(--surface,#fff)"/></svg>';
}
function heroPics(){return [S.hero,S.hero2,S.hero3,S.hero4].filter(Boolean);}
function heroSlides(){
  var p=heroPics();if(!p.length)return '';
  return '<div class="hero-slides">'+p.map(function(id,i){return '<img class="hs'+(i===0?' on':'')+'" src="'+esc(gimg(id,1200))+'" alt="" decoding="async"'+(i>0?' loading="lazy"':'')+'>';}).join('')+'</div>';
}
setInterval(function(){
  var im=document.querySelectorAll('.hero-slides .hs');if(im.length<2)return;
  var cur=-1;Array.prototype.forEach.call(im,function(e,i){if(e.classList.contains('on'))cur=i;});
  if(cur>=0)im[cur].classList.remove('on');im[(cur+1)%im.length].classList.add('on');
},6500);
var PX=(typeof PICS!=='undefined'&&PICS)?PICS:{};
var DRV={W:476,H:199,w:[{cx:63.78,cy:77.09,w:19.33},{cx:11.09,cy:68.64,w:20.17}]};
function shopSvg(){
  var pad=function(x){return '<g class="lg"><rect x="'+(x-1.9)+'" y="29.2" width="4" height="5" rx=".5" class="sv-acc"/><rect x="'+(x-1.8)+'" y="32.9" width="3.8" height="1.2" rx=".3" fill="#F2B705"/></g>';};
  return '<svg class="shop" viewBox="0 0 52 36" aria-hidden="true"><defs><linearGradient id="svw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2D384C"/><stop offset="1" stop-color="#1B2230"/></linearGradient><linearGradient id="svf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#434C5E"/><stop offset="1" stop-color="#262C3A"/></linearGradient><linearGradient id="svc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".55"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></linearGradient></defs>'+
  '<rect x="1.6" y="6" width="48.8" height="26.2" fill="url(#svw)"/>'+
  '<g class="sv-cone"><polygon points="12,8.2 18,8.2 23,32 7,32" fill="url(#svc)"/><polygon points="34,8.2 40,8.2 46,32 28,32" fill="url(#svc)"/></g>'+
  '<rect x="11" y="7" width="8" height="1.3" rx=".4" fill="#FFF1C9"/><rect x="33" y="7" width="8" height="1.3" rx=".4" fill="#FFF1C9"/>'+
  '<rect x="41.6" y="9.5" width="7.4" height="10" rx=".6" fill="#171D29"/><g fill="none" stroke="#9AA4B8" stroke-width=".35" stroke-linecap="round"><path d="M43 11.5h2.6M43 14h1.6M46.2 11.2l1.6 2.6M43.2 17.2l2.4-2.2M47.5 16.5v2"/></g>'+
  '<rect x="41.8" y="22" width="7.2" height="10" rx=".5" class="sv-acc"/><g fill="#000" fill-opacity=".28"><rect x="42.4" y="23.2" width="6" height="2.2" rx=".3"/><rect x="42.4" y="26.2" width="6" height="2.2" rx=".3"/><rect x="42.4" y="29.2" width="6" height="2.2" rx=".3"/></g><g fill="#fff" fill-opacity=".6"><rect x="44.8" y="24" width="1.6" height=".35"/><rect x="44.8" y="27" width="1.6" height=".35"/><rect x="44.8" y="30" width="1.6" height=".35"/></g>'+
  '<rect x="14" y="7" width="9.4" height="1.1" fill="#5B6577"/><rect x="15" y="8" width="2.2" height="25" fill="#6B768B"/><rect x="22" y="8" width="2.2" height="25" fill="#6B768B"/>'+pad(16.1)+pad(23.1)+
  '<rect x="0" y="32" width="52" height="4" fill="url(#svf)"/><rect x="0" y="32" width="52" height=".25" fill="#fff" fill-opacity=".25"/><rect x="0" y="35.4" width="52" height=".6" fill="#F2B705" fill-opacity=".85"/>'+
  '<rect x="0" y="6" width="1.6" height="26" fill="#0F131B"/><rect x="50.4" y="6" width="1.6" height="26" fill="#0F131B"/>'+
  '<rect x="0" y="0" width="52" height="6" fill="#121722"/><rect x="0" y="5" width="52" height="1" class="sv-acc"/><text x="26" y="3.9" text-anchor="middle" font-size="2.7" font-weight="800" letter-spacing=".22" fill="#fff" style="font-family:inherit">SICHEY SERVICE CENTRE</text>'+
  '<circle class="sv-beac" cx="47.4" cy="7.4" r=".8" fill="#FFB020"/></svg>';
}
function sceneHtml(){
  if(!PX.drvBody||!PX.drvW0)return '';
  var ww=DRV.w.map(function(w,i){return '<img class="whl wh'+i+'" src="'+PX['drvW'+i]+'" style="left:'+(w.cx-w.w/2).toFixed(2)+'%;top:'+(w.cy-(w.w/2)*(DRV.W/DRV.H)).toFixed(2)+'%;width:'+w.w+'%" alt="">';}).join('');
  var tr=PX.solisCut?'<div class="trw"><img src="'+PX.solisCut+'" alt=""><i class="puff"></i><i class="puff p2"></i><i class="puff p3"></i></div>':'';
  var chk='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" fill="#14803c" stroke="none"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff"/></svg>';
  return '<div class="stage" aria-hidden="true"><div class="stage-in"><div class="sk"></div><div class="md"></div>'+tr+shopSvg()+'<div class="rd"></div><div class="rdl"></div>'+
    '<div class="drv"><div class="shd"></div><div class="lifter"><div class="bob"><img class="cbody" src="'+PX.drvBody+'" alt="">'+ww+'<div class="beam"></div></div></div></div>'+
    '<div class="svd">'+chk+'Serviced</div></div></div>';
}
function tilesHtml(){
  if(!PX.solis)return '';
  var T=[['Solis tractors','Sales, service and genuine parts','services',PX.solis,''],['Mazda and cars','Servicing and repairs','services',PX.cx5,''],['Pickups and 4x4','Servicing and repairs','services',PX.ranger,''],['Genuine parts','Find your part and price','parts',PX.front,'cut']];
  return '<section class="tiles" aria-label="What are you looking for?">'+T.map(function(t,i){
    return '<button class="tile2 rv'+(t[4]?' cutout':'')+'" style="transition-delay:'+(i*70)+'ms" data-act="goto" data-id="'+t[2]+'"><img src="'+t[3]+'" alt="" decoding="async"><span class="tshade"></span><span class="tt"><b>'+t[0]+'</b><small>'+t[1]+'</small></span><span class="tgo">'+'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'+'</span></button>';
  }).join('')+'</section>';
}
function bayHtml(){
  return '<div class="bay"><div class="gears">'+gearSvg(38,'g1')+gearSvg(26,'g2')+'</div><p><b>Our service bay</b><span>Cars, pickups and tractors. Add what you need and we will book you in.</span></p></div>';
}
var PT=[['Engine','engine'],['Gearbox','transmission'],['Battery','battery'],['Steering','steering'],['Alternator','alternator'],['Radiator','radiator'],['Injector','injector'],['Spark plug','spark'],['Exhaust','exhaust'],['Air filter','air filter'],['Oil filter','oil filter'],['Brake pads','brake pad'],['Starter','starter'],['Brake disc','disc'],['Shocks','shock'],['Horn','horn'],['Wheels','wheel'],['Headlights','head'],['Airbag','airbag'],['Mirror','mirror']];
function partTypesHtml(){
  if(!PX.parts)return '';
  return '<section class="sect ptypes"><div class="sh"><h2>Shop by part</h2></div><p class="lead">Tap a part to see what we have and the price.</p><div class="pt-grid">'+PT.map(function(p,i){
    return '<button class="pt rv" style="transition-delay:'+((i%4)*50)+'ms" data-act="ptype" data-id="'+esc(p[1])+'"><span class="pt-im"><img src="'+PX.parts[i]+'" alt="" loading="lazy" decoding="async"></span><span class="pt-l">'+esc(p[0])+'</span></button>';
  }).join('')+'</div></section>';
}
function brandsHtml(){
  if(!PX.brands)return '';
  var B=[['Mercedes-Benz',PX.brands.merc],['Isuzu',PX.brands.isuzu],['Toyota',PX.brands.toyota],['Mazda',PX.cx5],['Ford and RAM',PX.brands.ram],['UD Trucks',PX.brands.ud],['Solis tractors',PX.solis]].filter(function(b){return b[1];});
  return '<section class="sect brands-s"><div class="sh"><h2>Brands we service</h2></div><p class="lead">Expert servicing and repairs for the vehicles you drive.</p><div class="brands" role="list">'+B.map(function(b){
    return '<div class="bcard rv" role="listitem"><img src="'+b[1]+'" alt="" loading="lazy" decoding="async"><span class="tshade"></span><span class="tt"><b>'+esc(b[0])+'</b><small>Service and repairs</small></span></div>';
  }).join('')+'</div></section>';
}
function snowHtml(){var o='<div class="snow" aria-hidden="true">';for(var i=0;i<16;i++)o+='<i style="left:'+(3+i*6.2)+'%;animation-duration:'+(7+(i*37%7))+'s;animation-delay:-'+(i*53%9)+'s;opacity:'+(0.35+(i%4)*0.15)+'"></i>';return o+'</div>';}
document.addEventListener('animationiteration',function(e){
  if(e.animationName!=='sfade')return;var st=e.target;if(!st||!st.classList)return;
  var n=((Number(st.getAttribute('data-v'))||0)+1)%4;st.setAttribute('data-v',n);
  st.classList.remove('v1','v2','v3');if(n)st.classList.add('v'+n);
});
function flyToList(r){
  if(!r||!document.body.animate)return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  requestAnimationFrame(function(){
    var pb=document.querySelector('.cartpill .badge'),b=pb?pb.getBoundingClientRect():{left:window.innerWidth/2-19,top:window.innerHeight-70,width:38,height:38};
    var x0=r.left+r.width/2-13,y0=r.top+r.height/2-13,dx=b.left+b.width/2-13-x0,dy=b.top+b.height/2-13-y0;
    var d=document.createElement('div');d.className='flydot';d.setAttribute('aria-hidden','true');d.style.left=x0+'px';d.style.top=y0+'px';
    d.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    document.body.appendChild(d);
    var an=d.animate([{transform:'translate(0,0) scale(.8)',opacity:0},{transform:'translate(0,0) scale(1.15)',opacity:1,offset:.12},{transform:'translate('+(dx*.55)+'px,'+(Math.min(dy,0)-64)+'px) scale(1.05)',opacity:1,offset:.5},{transform:'translate('+dx+'px,'+dy+'px) scale(.55)',opacity:.95}],{duration:780,easing:'cubic-bezier(.35,.1,.25,1)'});
    an.onfinish=function(){
      if(d.parentNode)d.parentNode.removeChild(d);
      var pb2=document.querySelector('.cartpill .badge');if(pb2){pb2.classList.remove('bump');void pb2.offsetWidth;pb2.classList.add('bump');}
      var t=document.querySelector('.addtoast');if(t&&t.parentNode)t.parentNode.removeChild(t);
      t=document.createElement('div');t.className='addtoast';t.setAttribute('role','status');t.textContent='Added to your list';document.body.appendChild(t);
      setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},1700);
    };
  });
}
var io=null;
function revealScan(){
  var els=document.querySelectorAll('.rv:not(.in)');
  if(!('IntersectionObserver' in window)){Array.prototype.forEach.call(els,function(e){e.classList.add('in');});return;}
  if(!io)io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}});},{rootMargin:'0px 0px -6% 0px',threshold:0.08});
  Array.prototype.forEach.call(els,function(e){io.observe(e);});
}
new MutationObserver(function(){revealScan();}).observe(document.getElementById('app'),{childList:true,subtree:true});
function afterSite(){revealScan();renderListBar();renderSheet();firstPaint=false;}

/* ---------- list pill, sheet, enquiry ---------- */
function renderListBar(){
  var host=document.getElementById('cartbar');if(!host)return;
  var t=totals();
  if(!t.count||listOpen){host.innerHTML='';return;}
  host.innerHTML='<button class="cartpill" data-act="openlist" aria-label="Open my list"><span class="badge">'+t.count+'</span><span class="cp-l">My list</span><span class="tot">'+(t.total?esc(money(t.total))+(t.ask?' +':''):(t.ask?'Price on request':''))+'</span></button>';
}
function lineHtml(l){
  var it=l.item,sub=it.price==null?(it.unit||'Price on request'):(it.price===0?'Free':money(it.price)+(it.from?' from':'')+(it.unit?' / '+it.unit:''));
  return '<li><div class="ln"><span class="ln-name">'+esc(it.name)+'</span><span class="ln-sub">'+esc(sub)+'</span></div>'+stepHtml(it,l.qty)+
    '<span class="ln-total">'+(it.price==null?'':(it.price===0?'Free':esc(money(it.price*l.qty))))+'</span></li>';
}
function waText(t){
  var s='Hello '+(S.name||'')+', I would like to enquire about:\n'+t.lines.map(function(l){return l.qty+' x '+l.item.name;}).join('\n');
  if(form.name)s+='\nName: '+form.name;
  if(form.vehicle)s+='\nVehicle: '+form.vehicle;
  if(form.when)s+='\nPreferred date: '+form.when;
  return s;
}
function renderSheet(){
  var host=document.getElementById('sheet-host');if(!host)return;
  if(!listOpen&&!placed){host.innerHTML='';document.body.style.overflow='';return;}
  document.body.style.overflow='hidden';
  var h='<div class="overlay"><div class="sheet" role="dialog" aria-modal="true" aria-label="My list" tabindex="-1"><div class="grab"></div>';
  if(placed){
    h+='<div class="done"><div class="arrive">'+(PX.solisCut?'<img class="veh real" src="'+PX.solisCut+'" alt="">':tractorSvg('big'))+'</div><svg class="tick" viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="36" fill="none" stroke="currentColor" stroke-width="5"/><path d="M28 45l11 11 21-23" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'+
      '<h2>Thank you, we have your list</h2><p class="sub2">Your reference number</p><div class="bignum">#'+placed.no+'</div><p class="sub2">We will call you on '+esc(placed.phone)+' to confirm the price and a time. You can also show this number at the counter.</p>'+
      '<button class="btn primary big" data-act="donelist" style="margin-top:12px;width:100%">Done</button></div>';
  }else{
    var t=totals();
    h+='<div class="sheet-head"><h2>My list</h2><button class="btn ghost sm" data-act="closelist">Close</button></div>';
    if(!t.count)h+='<p class="empty">Your list is empty.</p>';
    else{
      h+='<ul class="lines">'+t.lines.map(lineHtml).join('')+'</ul>';
      h+='<div class="total"><span>Estimate</span><strong>'+(t.total?esc(money(t.total)):'&ndash;')+(t.ask?' +':'')+'</strong></div><p class="fine">'+(t.ask?'Items marked &ldquo;ask&rdquo; are priced at the counter. ':'')+'This is an estimate only. We confirm the final price after inspection, before any work starts.</p>';
      h+='<div class="fields"><div class="field"><label for="f-name">Your name</label><input id="f-name" data-k="form" data-f="name" autocomplete="name" value="'+esc(form.name)+'"></div>'+
        '<div class="field"><label for="f-phone">Phone number</label><input id="f-phone" type="tel" inputmode="tel" data-k="form" data-f="phone" autocomplete="tel" placeholder="07..." value="'+esc(form.phone)+'"></div>'+
        '<div class="field"><label for="f-veh">Vehicle or tractor (make, model, number plate)</label><input id="f-veh" data-k="form" data-f="vehicle" placeholder="e.g. Solis 50 or Toyota Fortuner KDA 123A" value="'+esc(form.vehicle)+'"></div>'+
        '<div class="field"><label for="f-when">Preferred date (optional)</label><input id="f-when" type="date" data-k="form" data-f="when" value="'+esc(form.when)+'"></div>'+
        '<div class="field"><label for="f-note">Anything else we should know? (optional)</label><textarea id="f-note" data-k="form" data-f="note">'+esc(form.note)+'</textarea></div></div>';
      h+='<p class="err" id="senderr" role="alert">'+esc(sendErr)+'</p><div class="actions"><button class="btn primary big" id="sendbtn" data-act="send"'+(sending?' disabled':'')+'>'+(sending?'Sending...':'Send my list')+'</button>'+
        (S.whatsapp?'<button class="btn wa big" data-act="wa">'+svg(IC.chat,20)+'Send on WhatsApp</button>':'')+'</div>';
    }
  }
  host.innerHTML=h+'</div></div>';
  var sh=host.querySelector('.sheet');if(sh)sh.focus();
}
function cartChanged(id){
  var it=getItem(id);
  Array.prototype.forEach.call(app.querySelectorAll('[data-ctl]'),function(el){
    if(el.getAttribute('data-ctl')!==id||!it)return;
    var had=!!el.querySelector('.step');
    el.innerHTML=ctlHtml(it);
    var st=el.querySelector('.step'),qt=el.querySelector('.qty');
    if(st&&!had)st.classList.add('just');else if(qt)qt.classList.add('bump');
  });
  renderListBar();
  if(listOpen){var keep=keyOf(document.activeElement);renderSheet();if(keep){var s=document.getElementById('sheet-host'),sel='';['data-act','data-k','data-f','data-id'].forEach(function(n,i){if(keep[i])sel+='['+n+'="'+keep[i]+'"]';});var f=sel&&s.querySelector(sel);if(f)f.focus();}}
}
function send(){
  var t=totals();
  if(sending||!t.count)return;
  if(!form.name.trim()){sendErr='Please enter your name.';updateSendUi();return;}
  if(String(form.phone).replace(/\D/g,'').length<9){sendErr='Please enter a phone number we can reach you on.';updateSendUi();return;}
  sending=true;sendErr='';updateSendUi();
  run('placeEnquiry',[{name:form.name,phone:form.phone,vehicle:form.vehicle,when:form.when,note:form.note,src:SRC,items:t.lines.map(function(l){return {id:l.item.id,qty:l.qty};})}],function(r){
    sending=false;placed={no:r.no,phone:form.phone};list={};form.note='';listOpen=false;
    Array.prototype.forEach.call(app.querySelectorAll('[data-ctl]'),function(el){el.innerHTML=ctlHtml(getItem(el.getAttribute('data-ctl')));});
    renderListBar();renderSheet();
  },function(msg){sending=false;sendErr=msg||'Could not send. Check your connection and try again.';updateSendUi();});
}
function updateSendUi(){
  var b=document.getElementById('sendbtn'),e=document.getElementById('senderr');
  if(b){b.disabled=sending;b.textContent=sending?'Sending...':'Send my list';}
  if(e)e.textContent=sendErr;
}

/* ---------- staff: login, bar ---------- */
function loginHtml(){
  return '<div class="wrap"><div class="login"><header class="phead"><div><div class="brand" aria-hidden="true">'+esc((S.name||'?').trim().charAt(0).toUpperCase())+'</div><h1 style="margin-top:16px">Staff login</h1><p class="sub2">Enter your PIN to see enquiries and edit the page.</p></div><button class="btn ghost sm" data-act="loginback">Back</button></header>'+
    '<form id="loginform" class="panel"><div class="field"><label for="pin">PIN</label><input id="pin" type="password" autocomplete="current-password"></div>'+
    '<p class="err" role="alert">'+esc(loginErr)+'</p><button class="btn primary big" type="submit"'+(loginBusy?' disabled':'')+'>'+(loginBusy?'Checking...':'Log in')+'</button></form></div></div>';
}
function staffBar(){
  function t(v,l){return '<button class="chip'+(view===v?' on':'')+'" data-act="tab" data-id="'+v+'"'+(view===v?' aria-current="page"':'')+'>'+l+'</button>';}
  var n=enqs.filter(function(o){return o.status==='New';}).length;
  var label={admin:'Admin',editor:'Editor',desk:'Desk'}[role]||'Staff';
  return '<div class="staffbar"><div class="sb-in"><span class="role">'+label+'</span><nav class="sb-tabs" aria-label="Staff">'+t('enq','Enquiries'+(n?' ('+n+')':''))+(canEdit()?t('edit','Edit page'+(dirty?' (unsaved)':''))+t('poster','QR poster'):'')+(role==='admin'?t('admin','Admin'):'')+t('site','View page')+'<button class="chip" data-act="logout">Log out</button></nav></div></div>';
}

/* ---------- staff: enquiries ---------- */
function enqCard(o){
  var nextS=o.status==='New'?'Contacted':(o.status==='Contacted'?'Booked':'Done'),nextL={Contacted:'Mark contacted',Booked:'Mark booked',Done:'Mark done'}[nextS];
  var cid='c'+o.no,cls={New:'s-new',Contacted:'s-prep',Booked:'s-prep'}[o.status]||'';
  var closed=o.status==='Done'||o.status==='Cancelled';
  return '<article class="ocard '+cls+'"><div class="ohead"><span class="oname">'+esc(o.name)+'</span><span class="ometa">#'+o.no+' &middot; '+esc(o.date)+' '+esc(o.time)+'</span><span class="pill'+(o.status==='New'?' new':'')+'">'+esc(o.status)+'</span></div>'+
    '<p><a href="tel:'+esc(digits(o.phone))+'"><strong>'+esc(o.phone)+'</strong></a>'+(o.vehicle?' &middot; '+esc(o.vehicle):'')+'</p>'+
    '<ul class="olines">'+o.lines.map(function(l){return '<li>'+esc(l.qty)+' x '+esc(l.name)+'</li>';}).join('')+'</ul>'+
    (o.when?'<p class="ometa">Preferred date: '+esc(o.when)+'</p>':'')+(o.note?'<p><strong>Note:</strong> '+esc(o.note)+'</p>':'')+
    '<p class="ometa">'+(o.total?'Estimate '+esc(money(o.total)):'No estimate')+(o.source?' &middot; scanned at '+esc(o.source):'')+'</p>'+
    (closed?'':'<div class="oact"><button class="btn primary" data-act="estatus" data-id="'+o.no+':'+nextS+'">'+nextL+'</button><button class="btn sm danger'+(confirmId===cid?' on':'')+'" data-act="ecancel" data-id="'+o.no+'">'+(confirmId===cid?'Tap again to cancel':'Cancel')+'</button></div>')+'</article>';
}
function renderEnq(){
  var act=enqs.filter(function(o){return o.status==='New'||o.status==='Contacted'||o.status==='Booked';}).sort(function(a,b){return a.no-b.no;});
  var done=enqs.filter(function(o){return o.status==='Done'||o.status==='Cancelled';}).slice(0,20);
  var h=staffBar()+'<div class="wrap"><header class="phead"><div><h1>Enquiries</h1><p class="sub2" id="oinfo">'+(enqErr?esc(enqErr):(enqLoaded?'Updated '+esc(enqAt)+'. This list refreshes every 20 seconds.':'Loading enquiries...'))+'</p></div><button class="btn ghost sm" data-act="refresh">Refresh</button></header>';
  if(enqLoaded&&!act.length)h+='<p class="empty">No open enquiries.</p>';
  act.forEach(function(o){h+=enqCard(o);});
  if(done.length)h+='<section class="sect"><div class="sh"><h2>Finished</h2></div>'+done.map(function(o){return '<div class="orow"><span>'+esc(o.name)+'</span><span>#'+o.no+' &middot; '+esc(o.date)+'</span><span>'+esc(o.status)+'</span><span>'+(o.total?esc(money(o.total)):'')+'</span></div>';}).join('')+'</section>';
  return h+'</div>';
}
function loadEnq(){
  if(!chef||polling)return;
  polling=true;
  run('getEnquiries',[pin],function(r){
    polling=false;
    var changed=JSON.stringify(r.enquiries)!==JSON.stringify(enqs),first=!enqLoaded,top=0;
    r.enquiries.forEach(function(o){if(o.no>top)top=o.no;});
    var fresh=r.enquiries.filter(function(o){return o.status==='New'&&o.no>maxSeen;});
    if(!first&&fresh.length){beep();toast(fresh.length+(fresh.length===1?' new enquiry':' new enquiries'));}
    maxSeen=Math.max(maxSeen,top);
    enqLoaded=true;enqErr='';enqAt=r.now;enqs=r.enquiries;
    if(view==='enq'){
      if(changed||first)render();
      else{var el=document.getElementById('oinfo');if(el)el.textContent='Updated '+enqAt+'. This list refreshes every 20 seconds.';}
    }
  },function(msg){
    polling=false;if(authFail(msg))return;
    enqErr=msg||'Could not load enquiries. Check your connection.';
    if(view==='enq')render();
  });
}
function setEnqStatus(no,status){
  enqs.forEach(function(o){if(o.no===no)o.status=status;});
  render();
  run('setEnquiryStatus',[pin,no,status],function(){},function(msg){
    if(authFail(msg))return;
    toast('Could not update the enquiry. Reloading the list.');loadEnq();
  });
}
setInterval(function(){if(chef&&view==='enq'&&!document.hidden)loadEnq();},20000);

/* ---------- staff: admin ---------- */
function renderAdmin(){
  var i=admInfo;
  var h=staffBar()+'<div class="wrap"><header class="phead"><div><h1>Admin</h1><p class="sub2">Set the codes your team uses and where enquiries are emailed.</p></div></header>';
  h+='<section class="panel"><h2>Team codes</h2><p class="sub2" style="margin:0">The <b>editor</b> code can change the page and see enquiries. The <b>desk</b> code can only see and update enquiries. Your admin code is the one in the script.</p>'+
    '<div class="two"><div class="field"><label for="a-ed">Editor code '+(i&&i.editorSet?'(set, type a new one to change)':'(not set)')+'</label><input id="a-ed" type="password" autocomplete="new-password" data-k="adm" data-f="editorPin" value="'+esc(adm.editorPin)+'"></div>'+
    '<div class="field"><label for="a-dk">Desk code '+(i&&i.deskSet?'(set, type a new one to change)':'(not set)')+'</label><input id="a-dk" type="password" autocomplete="new-password" data-k="adm" data-f="deskPin" value="'+esc(adm.deskPin)+'"></div></div>'+
    (i&&i.deskSet?'<div><button class="btn sm" data-act="cleardesk">Remove the desk code</button></div>':'')+'</section>';
  h+='<section class="panel"><h2>Enquiry emails</h2><div class="field"><label for="a-em">Send each new enquiry to this email</label><input id="a-em" type="email" inputmode="email" data-k="adm" data-f="notifyEmail" value="'+esc(adm.notifyEmail)+'"></div></section>';
  h+='<div class="editbar"><div class="editbar-in"><span id="admmsg" role="status">'+esc(admMsg)+'</span><button class="btn primary" id="admbtn" data-act="saveadmin"'+((admBusy||!i)?' disabled':'')+'>Save</button></div></div></div>';
  return h;
}
function setAdm(m){admMsg=m;var el=document.getElementById('admmsg');if(el)el.textContent=m;var b=document.getElementById('admbtn');if(b)b.disabled=admBusy||!admInfo;}
function loadAdmin(){
  run('getAdminSettings',[pin],function(r){admInfo=r;adm.notifyEmail=r.notifyEmail||'';if(view==='admin')render();},function(msg){
    if(authFail(msg))return;setAdm(msg||'Could not load the admin settings.');
  });
}
function saveAdmin(clearD){
  if(admBusy)return;
  admBusy=true;setAdm('Saving...');
  run('saveAdminSettings',[pin,{editorPin:adm.editorPin,deskPin:adm.deskPin,notifyEmail:adm.notifyEmail,clearDesk:!!clearD}],function(r){
    admBusy=false;admInfo=r;adm.editorPin='';adm.deskPin='';adm.notifyEmail=r.notifyEmail||'';admMsg='Saved.';render();toast('Settings saved');
  },function(msg){
    admBusy=false;if(authFail(msg))return;setAdm(msg||'Could not save. Check your connection and try again.');
  });
}

/* ---------- staff: QR poster ---------- */
function posterUrl(){
  if(!LINK)return '';
  var l=posterLabel.replace(/[^A-Za-z0-9-]/g,'').slice(0,16);
  return LINK+(l?(LINK.indexOf('?')<0?'?':'&')+'s='+l:'');
}
function renderPoster(){
  var u=posterUrl(),xm=S.theme==='christmas';
  var h=staffBar()+'<div class="wrap"><header class="phead noprint"><div><h1>QR poster</h1><p class="sub2">Print this and put it at the counter, the waiting area and the gate. Customers scan it and see your services, parts and offers.</p></div><button class="btn primary" data-act="print">Print the poster</button></header>';
  h+='<div class="panel noprint"><div class="field"><label for="p-lbl">Where will this poster hang? (optional, letters and numbers only)</label><input id="p-lbl" data-k="plabel" placeholder="e.g. nairobi-counter" value="'+esc(posterLabel)+'"></div><p class="fine" style="padding:0">Enquiries then show where they were scanned. Print a different poster for each place.</p></div>';
  if(!u)h+='<p class="note noprint">The page link is not available here. Open the /exec link of your deployment, log in as staff and come back to this tab.</p>';
  h+='<div class="poster"><div class="pk">'+(xm?'Merry Christmas':'Welcome')+'</div><div class="pt">'+esc(S.name)+'</div><div class="ps">Scan to see our services, genuine parts and '+(xm?'festive offers':'special offers')+'.</div><div class="qrbox" id="qrbox">'+(qrErr?'':'<p class="fine" style="padding:30px 0">Preparing the QR code...</p>')+'</div><div class="pu">'+esc(u)+'</div></div></div>';
  return h;
}
function drawQR(){
  var box=document.getElementById('qrbox'),u=posterUrl();
  if(!box||!u)return;
  function paint(){
    try{var qr=window.qrcode(0,'M');qr.addData(u);qr.make();box.innerHTML=qr.createSvgTag(6,0);qrErr='';}
    catch(e){box.innerHTML='<p class="fine">Could not draw the QR code. Paste the link above into any free QR code maker.</p>';}
  }
  if(window.qrcode){paint();return;}
  if(qrLoading)return;
  qrLoading=true;
  var s=document.createElement('script');
  s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
  s.onload=function(){qrLoading=false;if(view==='poster')paint();};
  s.onerror=function(){qrLoading=false;qrErr='x';var b=document.getElementById('qrbox');if(b)b.innerHTML='<p class="fine">The QR maker could not load (needs internet). Paste the link above into any free QR code maker.</p>';};
  document.head.appendChild(s);
}

/* ---------- staff: edit page ---------- */
function statusText(){return statusMsg||(dirty?'You have unsaved changes.':'The page is up to date.');}
function itemEditHtml(it){
  var id=it.id,off=it.kind==='offer',svc=it.kind==='service';
  var h='<div class="ecard"><div class="erow"><div class="pbox">'+tileHtml(it);
  h+='<label class="btn sm filebtn">'+(it.img?'Change photo':'Add photo')+'<input type="file" accept="image/*" data-k="file" data-id="'+id+'"></label>';
  if(it.img)h+='<button class="btn sm" data-act="rmimg" data-id="'+id+'">Remove photo</button>';
  h+='</div><div class="fcol"><div class="field"><label for="n-'+id+'">Name</label><input id="n-'+id+'" data-k="item" data-f="name" data-id="'+id+'" value="'+esc(it.name)+'"></div>';
  h+='<div class="two"><div class="field"><label for="p-'+id+'">'+(off?'Offer price':'Price')+' ('+esc(S.currency)+'), blank = ask, 0 = free</label><input id="p-'+id+'" type="number" min="0" step="any" inputmode="decimal" data-k="item" data-f="price" data-id="'+id+'" value="'+(it.price==null?'':esc(it.price))+'"></div>';
  if(off)h+='<div class="field"><label for="w-'+id+'">Normal price (shown crossed out)</label><input id="w-'+id+'" type="number" min="0" step="any" inputmode="decimal" data-k="item" data-f="was" data-id="'+id+'" value="'+(it.was?esc(it.was):'')+'"></div>';
  h+='</div></div></div>';
  h+='<div class="two"><div class="field"><label for="u-'+id+'">After the price (e.g. labour, per litre, Ask at the counter)</label><input id="u-'+id+'" data-k="item" data-f="unit" data-id="'+id+'" value="'+esc(it.unit)+'"></div>'+
     '<div class="field"><label for="t-'+id+'">Badge (e.g. POPULAR, SAVE 15%)</label><input id="t-'+id+'" data-k="item" data-f="tag" data-id="'+id+'" value="'+esc(it.tag)+'"></div></div>';
  if(svc||off)h+='<div class="two"><div class="field"><label for="m-'+id+'">How long it takes</label><input id="m-'+id+'" data-k="item" data-f="time" data-id="'+id+'" value="'+esc(it.time)+'"></div>'+
     (off?'<div class="field"><label for="x-'+id+'">Offer ends on</label><input id="x-'+id+'" type="date" data-k="item" data-f="until" data-id="'+id+'" value="'+esc(it.until)+'"></div>':'')+'</div>';
  h+='<div class="field"><label for="d-'+id+'">Short description</label><textarea id="d-'+id+'" data-k="item" data-f="desc" data-id="'+id+'">'+esc(it.desc)+'</textarea></div>';
  if(svc||off)h+='<div class="field"><label for="i-'+id+'">What is included (one line each)</label><textarea id="i-'+id+'" data-k="item" data-f="includes" data-id="'+id+'">'+esc(it.includes)+'</textarea></div>';
  h+='<div class="two">';
  if(!off)h+='<div class="field"><label for="g-'+id+'">Section</label><select id="g-'+id+'" data-k="item" data-f="cat" data-id="'+id+'">'+S.categories.filter(function(c){return c.kind===it.kind;}).map(function(c){return '<option value="'+c.id+'"'+(c.id===it.cat?' selected':'')+'>'+esc(c.name)+'</option>';}).join('')+'</select></div>';
  if(!off)h+='<label class="check"><input type="checkbox" data-k="item" data-f="from" data-id="'+id+'"'+(it.from?' checked':'')+'> Show &ldquo;From&rdquo; before the price</label>';
  h+='<label class="check"><input type="checkbox" data-k="item" data-f="avail" data-id="'+id+'"'+(it.avail?' checked':'')+'> Show on the page</label></div>';
  h+='<div class="mv"><button class="btn sm" data-act="itemup" data-id="'+id+'">Move up</button><button class="btn sm" data-act="itemdn" data-id="'+id+'">Move down</button><button class="btn sm danger'+(confirmId===id?' on':'')+'" data-act="itemdel" data-id="'+id+'">'+(confirmId===id?'Tap again to delete':'Delete')+'</button></div></div>';
  return h;
}
function catEditHtml(c){
  var id=c.id;
  var h='<section class="panel" id="e-'+id+'"><div class="chead"><div class="field"><label for="cn-'+id+'">Section name</label><input id="cn-'+id+'" data-k="cat" data-f="name" data-id="'+id+'" value="'+esc(c.name)+'"></div>';
  h+='<div class="mv"><button class="btn sm" data-act="catup" data-id="'+id+'">Move up</button><button class="btn sm" data-act="catdn" data-id="'+id+'">Move down</button><button class="btn sm danger'+(confirmId===id?' on':'')+'" data-act="catdel" data-id="'+id+'">'+(confirmId===id?'Tap again to delete':'Delete section')+'</button></div></div>';
  h+=S.items.filter(function(i){return i.cat===id&&i.kind===c.kind;}).map(itemEditHtml).join('');
  h+='<div><button class="btn" data-act="additem" data-id="'+id+'">Add '+(c.kind==='part'?'a part':'a service')+'</button></div></section>';
  return h;
}
function branchEditHtml(b,i){
  return '<div class="ecard"><div class="two"><div class="field"><label for="b-n'+i+'">Branch name</label><input id="b-n'+i+'" data-k="br" data-f="name" data-id="'+i+'" value="'+esc(b.name)+'"></div>'+
    '<div class="field"><label for="b-p'+i+'">Phone</label><input id="b-p'+i+'" type="tel" data-k="br" data-f="phone" data-id="'+i+'" value="'+esc(b.phone)+'"></div></div>'+
    '<div class="field"><label for="b-a'+i+'">Address</label><input id="b-a'+i+'" data-k="br" data-f="addr" data-id="'+i+'" value="'+esc(b.addr)+'"></div>'+
    '<div class="field"><label for="b-h'+i+'">Opening hours</label><input id="b-h'+i+'" data-k="br" data-f="hours" data-id="'+i+'" value="'+esc(b.hours)+'"></div>'+
    '<div class="field"><label for="b-m'+i+'">Google Maps link (optional)</label><input id="b-m'+i+'" data-k="br" data-f="map" data-id="'+i+'" placeholder="https://maps.app.goo.gl/..." value="'+esc(b.map)+'"></div>'+
    '<div><button class="btn sm danger'+(confirmId==='b'+i?' on':'')+'" data-act="brdel" data-id="'+i+'">'+(confirmId==='b'+i?'Tap again to delete':'Delete branch')+'</button></div></div>';
}
function detailsEditHtml(){
  var h='<section class="panel"><h2>Business details</h2><div class="two"><div class="field"><label for="s-name">Business name</label><input id="s-name" data-k="set" data-f="name" value="'+esc(S.name)+'"></div>'+
    '<div class="field"><label for="s-cur">Currency</label><input id="s-cur" data-k="set" data-f="currency" value="'+esc(S.currency)+'"></div></div>'+
    '<div class="field"><label for="s-tag">Short line under the name</label><input id="s-tag" data-k="set" data-f="tagline" value="'+esc(S.tagline)+'"></div>'+
    '<div class="two"><div class="field"><label for="s-th">Look of the page</label><select id="s-th" data-k="set" data-f="theme"><option value="default"'+(S.theme!=='christmas'?' selected':'')+'>Normal (Sichey red)</option><option value="christmas"'+(S.theme==='christmas'?' selected':'')+'>Christmas (red and green)</option></select></div>'+
    '<div class="field"><label for="s-ph">Main phone (shows a Call button)</label><input id="s-ph" type="tel" data-k="set" data-f="phone" placeholder="+254..." value="'+esc(S.phone)+'"></div></div>'+
    '<div class="field"><label for="s-wa">WhatsApp number with country code, digits only (shows WhatsApp buttons)</label><input id="s-wa" inputmode="numeric" data-k="set" data-f="whatsapp" placeholder="2547XXXXXXXX" value="'+esc(S.whatsapp)+'"></div>'+
    '<div class="two"><div class="field"><label for="s-ot">Offers tab title</label><input id="s-ot" data-k="set" data-f="offersTitle" value="'+esc(S.offersTitle)+'"></div>'+
    '<div class="field"><label for="s-os">Line under the offers title</label><input id="s-os" data-k="set" data-f="offersSub" value="'+esc(S.offersSub)+'"></div></div>'+
    '<div class="field"><span class="lbl">Brand colour (optional, for example #C8102E for red). Leave empty for the standard look.</span><div class="two"><input id="s-br" data-k="set" data-f="brand" placeholder="#C8102E" maxlength="7" value="'+esc(S.brand||'')+'"><span class="brsw" style="background:'+esc(S.brand||'transparent')+'"></span></div></div>'+
    '<div class="field"><span class="lbl">Cover photos. Up to 4 real photos of your vehicles and tractors. They fade slowly into each other at the top of the page. With no photos, a moving light effect shows instead.</span>'+
    ['hero','hero2','hero3','hero4'].map(function(k,i){var v=S[k];return '<div class="coverrow">'+(v?'<img class="coverprev" src="'+esc(gimg(v,400))+'" alt="Cover photo '+(i+1)+'">':'<div class="coverprev">Photo '+(i+1)+'</div>')+
      '<div class="mv"><label class="btn sm filebtn">'+(v?'Change':'Add photo')+'<input type="file" accept="image/*" data-k="file" data-id="__'+k+'"></label>'+(v?'<button class="btn sm" data-act="rmhero" data-id="'+k+'">Remove</button>':'')+'</div></div>';}).join('')+'</div></section>';
  h+='<section class="panel"><h2>Branches</h2>'+(S.branches||[]).map(branchEditHtml).join('')+((S.branches||[]).length<4?'<div><button class="btn" data-act="addbranch">Add a branch</button></div>':'')+'</section>';
  h+='<section class="panel"><h2>Why choose us</h2>'+(S.why||[]).map(function(w,i){
    return '<div class="ecard"><div class="field"><label for="w-t'+i+'">Heading</label><input id="w-t'+i+'" data-k="wy" data-f="t" data-id="'+i+'" value="'+esc(w.t)+'"></div><div class="field"><label for="w-d'+i+'">One sentence</label><input id="w-d'+i+'" data-k="wy" data-f="d" data-id="'+i+'" value="'+esc(w.d)+'"></div>'+
      '<div><button class="btn sm danger'+(confirmId==='w'+i?' on':'')+'" data-act="wydel" data-id="'+i+'">'+(confirmId==='w'+i?'Tap again to delete':'Delete')+'</button></div></div>';}).join('')+
    ((S.why||[]).length<6?'<div><button class="btn" data-act="addwhy">Add a point</button></div>':'')+'</section>';
  return h;
}
var pq='';
function partPhotosHtml(){
  loadCat();
  var h='<section class="panel"><h2>Part photos</h2><p class="sub2" style="margin:0">Find a part, then add its photo. The picture fills the whole card and the writing sits on top, so any clear photo works. Photos save straight away.</p><div class="field"><label for="pq">Part number or name</label><input id="pq" data-k="pq" placeholder="e.g. oil filter or 10025127CAFG" value="'+esc(pq)+'"></div><div id="pres">'+partPhotoRows()+'</div></section>';
  return h;
}
function partPhotoRows(){
  if(!CAT.rows)return '<p class="sub2">Loading parts...</p>';
  var t=pq.trim().toLowerCase();
  var rows=CAT.rows.filter(function(r){return t?(r[0]+' '+r[1]).toLowerCase().indexOf(t)>=0:!!r[4];}).slice(0,12);
  if(!rows.length)return '<p class="sub2">'+(t?'No part matches.':'Search for a part above. Parts that already have a photo are listed here.')+'</p>';
  return rows.map(function(r){var id='c:'+r[0];
    return '<div class="pedit"><span class="th" style="'+(r[4]?'background-image:url('+esc(gimg(r[4],120))+')':'')+'"></span><div><b>'+esc(r[1])+'</b><span class="c">'+esc(r[0])+'</span></div><div class="mv"><label class="btn sm filebtn">'+(r[4]?'Change':'Add photo')+'<input type="file" accept="image/*" data-k="file" data-id="'+esc(id)+'"></label>'+(r[4]?'<button class="btn sm" data-act="ppdel" data-id="'+esc(id)+'">Remove</button>':'')+'</div></div>';}).join('');
}
function setPartImg(code,fid){
  CAT.rows.forEach(function(r){if(r[0]===code)r[4]=fid;});
  var m=CAT.map['c:'+code];if(m)m.img=fid;
}
function renderEdit(){
  function st(v,l){return '<button class="chip'+(editTab===v?' on':'')+'" data-act="etab" data-id="'+v+'">'+l+'</button>';}
  var h=staffBar()+'<div class="wrap"><header class="phead"><div><h1>Edit page</h1><p class="sub2">Change services, parts, offers, prices and contacts. Customers see your changes after you press Save.</p></div></header>';
  if(S.sample)h+='<p class="note">Everything here is sample content with sample prices. Replace it with your own, or delete what you do not offer.</p>';
  h+='<div class="subtabs">'+st('offers','Offers')+st('services','Services')+st('parts','Parts')+st('details','Details and contacts')+'</div>';
  if(editTab==='offers'){
    h+='<section class="panel"><h2>Offers</h2><p class="sub2" style="margin:0">Offers disappear by themselves after the date you set. Turn the look to Christmas under Details.</p>'+offersLive(true).map(itemEditHtml).join('')+'<div><button class="btn" data-act="addoffer">Add an offer</button></div></section>';
  }else if(editTab==='services'||editTab==='parts'){
    var kind=editTab==='parts'?'part':'service';
    S.categories.filter(function(c){return c.kind===kind;}).forEach(function(c){h+=catEditHtml(c);});
    h+='<p style="margin-top:16px"><button class="btn" data-act="addcat" data-id="'+kind+'">Add a '+(kind==='part'?'parts':'services')+' section</button></p>';
    if(kind==='part')h+=partPhotosHtml();
  }else h+=detailsEditHtml();
  h+='<div class="editbar"><div class="editbar-in"><span id="status" role="status">'+esc(statusText())+'</span><button class="btn primary" id="pubbtn" data-act="save"'+((!dirty||busy)?' disabled':'')+'>Save changes</button></div></div></div>';
  return h;
}
function updateBar(){
  var b=document.getElementById('pubbtn'),s=document.getElementById('status');
  if(b)b.disabled=!dirty||busy;
  if(s)s.textContent=statusText();
}
function setStatus(m){statusMsg=m;updateBar();}
function markDirty(){dirty=JSON.stringify(S)!==base;statusMsg='';updateBar();}
function moveIn(arr,idx,dir){var j=idx+dir;if(idx<0||j<0||j>=arr.length)return false;var t=arr[idx];arr[idx]=arr[j];arr[j]=t;return true;}
function moveItem(id,dir){
  var it=getItem(id);if(!it)return;
  var idxs=[];S.items.forEach(function(x,i){if(x.kind===it.kind&&x.cat===it.cat)idxs.push(i);});
  var pos=idxs.indexOf(S.items.indexOf(it)),j=pos+dir;
  if(j<0||j>=idxs.length)return;
  var a=idxs[pos],b=idxs[j],t=S.items[a];S.items[a]=S.items[b];S.items[b]=t;
}
function resizeImage(file,max,png){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){
      var w=im.naturalWidth,h=im.naturalHeight,s=Math.min(1,max/Math.max(w,h));
      var c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
      res(png?c.toDataURL('image/png'):c.toDataURL('image/jpeg',0.82));
    };
    im.onerror=function(){URL.revokeObjectURL(url);rej(new Error('img'));};
    im.src=url;
  });
}
function handleFile(id,file){
  if(!file)return;
  var isHero=/^__hero\d?$/.test(id),isStage=false;
  if(id.indexOf('c:')===0){
    setStatus('Uploading photo...');
    resizeImage(file,900).then(function(du){
      run('uploadPhoto',[pin,du],function(fid){
        run('setPartPhoto',[pin,id.slice(2),fid],function(){setPartImg(id.slice(2),fid);render();setStatus('Photo saved for that part.');},function(msg){if(authFail(msg))return;setStatus(msg||'Could not save the photo.');});
      },function(msg){if(authFail(msg))return;setStatus(msg||'Could not upload that photo. Try another picture.');});
    }).catch(function(){setStatus('Could not read that picture. Try a JPG or PNG photo.');});
    return;
  }
  setStatus('Uploading photo...');
  resizeImage(file,isStage?1000:isHero?1600:900,isStage).then(function(du){
    run('uploadPhoto',[pin,du],function(fid){
      if(isHero)S[id.slice(2)]=fid;else{var it=getItem(id);if(!it)return;it.img=fid;}
      markDirty();render();setStatus('Photo added. Press Save changes to keep it.');
    },function(msg){if(authFail(msg))return;setStatus(msg||'Could not upload that photo. Try another picture.');});
  }).catch(function(){setStatus('Could not read that picture. Try a JPG or PNG photo.');});
}
function save(){
  if(busy||!dirty)return;
  busy=true;S.sample=false;setStatus('Saving...');
  run('saveContent',[pin,S],function(d){
    busy=false;S=d;base=JSON.stringify(S);dirty=false;statusMsg='';applyTheme();render();toast('Saved. Customers see it now.');
  },function(msg){
    busy=false;if(authFail(msg))return;
    setStatus(msg||'Saving failed. Check your connection and press Save again.');
  });
}

/* ---------- render ---------- */
function render(){
  var keep=keyOf(document.activeElement),isSite=false,html;
  app.style.setProperty('--stick',chef?'63px':'0px');
  if(loginOpen&&!chef)html=loginHtml();
  else if(chef&&view==='enq')html=renderEnq();
  else if(chef&&canEdit()&&view==='edit')html=renderEdit();
  else if(chef&&canEdit()&&view==='poster')html=renderPoster();
  else if(chef&&role==='admin'&&view==='admin')html=renderAdmin();
  else{view='site';isSite=true;html=renderSite();}
  app.innerHTML=html;
  applyTheme();
  if(isSite)afterSite();else document.body.style.overflow='';
  if(chef&&view==='poster')drawQR();
  if(keep)refocus(keep);
}

/* ---------- events ---------- */
app.addEventListener('click',function(e){
  if(e.target.classList&&e.target.classList.contains('overlay')&&!placed){listOpen=false;renderListBar();renderSheet();return;}
  var b=e.target.closest?e.target.closest('[data-act]'):null;
  if(!b||!app.contains(b))return;
  var act=b.getAttribute('data-act'),id=b.getAttribute('data-id'),it,i,p;
  if(act!=='itemdel'&&act!=='catdel'&&act!=='ecancel'&&act!=='brdel'&&act!=='wydel')confirmId='';
  switch(act){
    case 'inc':{var rc=b.getBoundingClientRect();list[id]=(list[id]||0)+1;cartChanged(id);flyToList(rc);break;}
    case 'dec':list[id]=(list[id]||0)-1;if(list[id]<=0)delete list[id];if(totals().count===0)listOpen=false;cartChanged(id);break;
    case 'ptype':{
      q=id;var qi=document.getElementById('q');if(qi)qi.value=id;
      var cc=document.getElementById('content');if(cc){cc.innerHTML=contentHtml();}
      var cats=document.getElementById('cats');window.scrollTo(0,cats?Math.max(0,cats.getBoundingClientRect().top+window.pageYOffset-70):0);break;}
    case 'catmore':catLimit+=30;refreshCat();break;
    case 'catgrp':catGroup=id||'';catLimit=30;refreshCat();break;
    case 'catretry':CAT.err='';loadCat();refreshCat();break;
    case 'openlist':listOpen=true;sendErr='';renderListBar();renderSheet();break;
    case 'closelist':listOpen=false;renderListBar();renderSheet();break;
    case 'donelist':placed=null;listOpen=false;renderListBar();renderSheet();break;
    case 'send':send();break;
    case 'wa':{
      var t=totals();
      if(!t.count||!S.whatsapp)break;
      window.open('https://wa.me/'+encodeURIComponent(S.whatsapp)+'?text='+encodeURIComponent(waText(t)),'_blank');
      break;}
    case 'goto':
      tab=id;if(q){q='';}
      render();window.scrollTo(0,0);break;
    case 'login':loginOpen=true;loginErr='';render();var pi=document.getElementById('pin');if(pi)pi.focus();break;
    case 'loginback':loginOpen=false;render();break;
    case 'logout':chef=false;role='';pin='';view='site';admInfo=null;adm={editorPin:'',deskPin:'',notifyEmail:''};admMsg='';enqs=[];enqLoaded=false;maxSeen=0;render();window.scrollTo(0,0);break;
    case 'tab':
      if(((id==='edit'||id==='poster')&&!canEdit())||(id==='admin'&&role!=='admin'))break;
      view=id;if(view==='enq')loadEnq();if(view==='admin')loadAdmin();
      window.scrollTo(0,0);render();break;
    case 'refresh':loadEnq();break;
    case 'estatus':p=id.split(':');setEnqStatus(Number(p[0]),p[1]);break;
    case 'ecancel':{var cid='c'+id;if(confirmId!==cid){confirmId=cid;render();}else{confirmId='';setEnqStatus(Number(id),'Cancelled');}break;}
    case 'save':save();break;
    case 'saveadmin':saveAdmin(false);break;
    case 'cleardesk':saveAdmin(true);break;
    case 'print':window.print();break;
    case 'ppdel':run('setPartPhoto',[pin,id.slice(2),''],function(){setPartImg(id.slice(2),'');render();setStatus('Photo removed.');},function(msg){if(authFail(msg))return;setStatus(msg||'Could not remove it.');});break;
    case 'etab':editTab=id;window.scrollTo(0,0);render();break;
    case 'addcat':S.categories.push({id:uid(),name:'New section',kind:id==='part'?'part':'service'});markDirty();render();break;
    case 'catup':case 'catdn':{
      var c=getCat(id),same=S.categories.filter(function(x){return x.kind===c.kind;}),pos=same.indexOf(c),j=pos+(act==='catup'?-1:1);
      if(j>=0&&j<same.length){var a=S.categories.indexOf(same[pos]),bb=S.categories.indexOf(same[j]),tmp=S.categories[a];S.categories[a]=S.categories[bb];S.categories[bb]=tmp;markDirty();render();}
      break;}
    case 'catdel':
      if(S.items.some(function(x){return x.cat===id;})){setStatus('Move or delete the items in this section first.');break;}
      if(confirmId!==id){confirmId=id;render();break;}
      S.categories=S.categories.filter(function(x){return x.id!==id;});confirmId='';markDirty();render();break;
    case 'additem':{
      var cc=getCat(id);
      var n={id:uid(),kind:cc?cc.kind:'service',cat:id,name:'New '+(cc&&cc.kind==='part'?'part':'service'),desc:'',price:null,was:0,from:false,unit:'',time:'',includes:'',tag:'',img:'',avail:true,until:''};
      S.items.push(n);markDirty();render();
      var f=document.getElementById('n-'+n.id);if(f){f.focus();f.select();}break;}
    case 'addoffer':{
      var o={id:uid(),kind:'offer',cat:'',name:'New offer',desc:'',price:null,was:0,from:false,unit:'',time:'',includes:'',tag:'',img:'',avail:true,until:''};
      S.items.push(o);markDirty();render();
      var fo=document.getElementById('n-'+o.id);if(fo){fo.focus();fo.select();}break;}
    case 'itemup':case 'itemdn':moveItem(id,act==='itemup'?-1:1);markDirty();render();break;
    case 'itemdel':
      if(confirmId!==id){confirmId=id;render();break;}
      S.items=S.items.filter(function(x){return x.id!==id;});delete list[id];confirmId='';markDirty();render();break;
    case 'rmimg':it=getItem(id);if(it){it.img='';markDirty();render();}break;
    case 'rmhero':S[id||'hero']='';markDirty();render();break;
    case 'addbranch':S.branches.push({name:'New branch',addr:'',phone:'',hours:'',map:''});markDirty();render();break;
    case 'brdel':if(confirmId!=='b'+id){confirmId='b'+id;render();break;}S.branches.splice(Number(id),1);confirmId='';markDirty();render();break;
    case 'addwhy':S.why.push({t:'New point',d:''});markDirty();render();break;
    case 'wydel':if(confirmId!=='w'+id){confirmId='w'+id;render();break;}S.why.splice(Number(id),1);confirmId='';markDirty();render();break;
  }
});
app.addEventListener('submit',function(e){
  e.preventDefault();
  if(e.target.id!=='loginform'||loginBusy)return;
  var v=document.getElementById('pin').value;
  if(!v){loginErr='Enter the PIN.';render();return;}
  unlockAudio();loginBusy=true;loginErr='';render();
  run('staffLogin',[v],function(r){
    loginBusy=false;chef=true;role=(r==='admin'||r==='editor')?r:'desk';pin=v;loginOpen=false;view='enq';maxSeen=0;enqLoaded=false;render();loadEnq();
  },function(msg){loginBusy=false;loginErr=msg||'Could not log in. Check your connection.';render();});
});
function applyField(t,k){
  var f=t.getAttribute('data-f'),id=t.getAttribute('data-id'),v=t.type==='checkbox'?t.checked:t.value;
  if(k==='q'){
    q=v;
    var c=document.getElementById('content');if(c){c.innerHTML=contentHtml();}
    return;
  }
  if(k==='pq'){pq=v;var pr=document.getElementById('pres');if(pr)pr.innerHTML=partPhotoRows();return;}
  if(k==='plabel'){posterLabel=v;var u=document.querySelector('.poster .pu');if(u)u.textContent=posterUrl();var box=document.getElementById('qrbox');if(box)drawQR();return;}
  if(k==='form'){form[f]=v;return;}
  if(k==='adm'){adm[f]=v;return;}
  if(k==='set'){S[f]=v;if(f==='brand'){applyTheme();var sw=document.querySelector('.brsw');if(sw)sw.style.background=/^#[0-9a-fA-F]{6}$/.test(v)?v:'transparent';}}
  else if(k==='cat'){var c2=getCat(id);if(c2)c2.name=v;}
  else if(k==='br'){var b=S.branches[Number(id)];if(b)b[f]=v;}
  else if(k==='wy'){var w=S.why[Number(id)];if(w)w[f]=v;}
  else if(k==='item'){
    var it=getItem(id);if(!it)return;
    if(f==='price')it.price=(v===''?null:Math.max(0,Number(v)||0));
    else if(f==='was')it.was=(v===''?0:Math.max(0,Number(v)||0));
    else it[f]=v;
  }
  markDirty();
}
app.addEventListener('input',function(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-k');
  if(!k||t.type==='checkbox'||t.type==='file'||t.tagName==='SELECT')return;
  applyField(t,k);
});
app.addEventListener('change',function(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-k');
  if(!k)return;
  if(t.type==='file'){handleFile(t.getAttribute('data-id'),t.files&&t.files[0]);t.value='';return;}
  if(t.type==='checkbox'||t.tagName==='SELECT'){applyField(t,k);render();}
  else if(t.type==='date'&&k==='item'){applyField(t,k);}
});
app.addEventListener('error',function(e){
  var t=e.target;
  if(!(t&&t.classList))return;
  if(t.classList.contains('hero-img')){
    var hr=t.parentNode;if(hr){hr.classList.remove('photo');}
    if(t.parentNode)t.parentNode.removeChild(t);
    return;
  }
  if(!(t.classList.contains('ph')&&t.parentNode))return;
  if(!t.getAttribute('data-try')){
    t.setAttribute('data-try','1');
    t.src='https://drive.google.com/thumbnail?id='+encodeURIComponent(t.getAttribute('data-pid'))+'&sz=w600';
  }else{
    t.parentNode.innerHTML=svg(IC.wrench,32);
  }
},true);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&listOpen&&!placed){listOpen=false;renderListBar();renderSheet();}});

// Fresh data arriving after the page is already showing (fast site): swap it in when nothing is in progress.
window.__refreshData=function(b){
  if(!b||!b.data||chef||Object.keys(list).length||JSON.stringify(b.data)===base)return;
  S=b.data;base=JSON.stringify(S);TODAY=b.today||TODAY;applyTheme();render();
};
// Depth: pictures tilt toward a mouse pointer, and the showroom vehicles drift slower than the page when scrolling.
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var cur=null;
  document.addEventListener('pointermove',function(e){
    if(e.pointerType!=='mouse')return;
    var el=e.target.closest?e.target.closest('.tile2,.bcard,.prow'):null;
    if(cur&&cur!==el){cur.style.transform='';cur=null;}
    if(!el)return;cur=el;
    var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    el.style.transform='perspective(800px) rotateY('+(x*8).toFixed(2)+'deg) rotateX('+(-y*8).toFixed(2)+'deg) scale(1.02)';
  });
  var tick=false;
  window.addEventListener('scroll',function(){
    if(tick)return;tick=true;
    requestAnimationFrame(function(){tick=false;var y=window.pageYOffset;if(y>700)return;var st=document.querySelector('.stage-in');if(st)st.style.transform='translateY('+(y*.2).toFixed(1)+'px)';});
  },{passive:true});
})();

render();
if(window.__pending){window.__refreshData(window.__pending);window.__pending=null;}
})();
