/* LarkLeaves guides. All permanent step URLs are physical directories.
   The same renderer also powers the standalone, offline review file. */
(() => {
  'use strict';
  const { languages, ui, products } = window.LL_CATALOG;
  const root = document.body.dataset.root;
  const bundle = window.LL_OFFLINE;
  const doc = document.documentElement;
  const page = document.getElementById('guide');
  const modal = document.getElementById('dialog');
  const isFile = location.protocol === 'file:';
  const home = document.body.dataset.view;
  const product = window.LL_PRODUCT;
  const categoriesAvailable = new Set(products.map(p=>p.category));
  const data = product || products.find(p=>p.category===home) || products[0];
  const pid = data.path;
  const asset = path => bundle ? bundle[path] : root + path;
  const local = path => asset(pid + '/assets/' + path);
  const storedKey = 'larkleaves.guides.lang';
  const valid = tag => Object.hasOwn(languages, tag);
  function primary(tag) {
    const code = (tag || '').toLowerCase().split(/[-_]/)[0];
    return valid(code) ? code : 'en';
  }
  const incoming = new URLSearchParams(location.search).get('lang');
  let saved = '', storageOK = true;
  try { saved = localStorage.getItem(storedKey); } catch { storageOK = false; }
  let manual = valid(incoming) ? incoming : valid(saved) ? saved : '';
  const preferred = () => manual || primary(navigator.languages?.[0] || navigator.language);
  let lang, text, view, current;
  const pad = n => String(n).padStart(2, '0');
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const code = (n) => '<bdi dir="ltr">' + escape(n) + '</bdi>';
  const photo = (name, alt='') => '<img alt="' + escape(alt) + '" src="' + local('photos/'+name+'.webp') + '">';
  const symbols = {
    arrow:'M5 12h14m-6-6 6 6-6 6', chevron:'m9 5 7 7-7 7', down:'m6 9 6 6 6-6',
    language:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c6 5 6 15 0 20C6 17 6 7 12 2Z',
    book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14',
    support:'M3 15v-4a9 9 0 0 1 18 0v6a4 4 0 0 1-4 4h-4M3 12H6q1 0 1 1v4q0 1-1 1H4q-1 0-1-1zM21 12h-3q-1 0-1 1v4q0 1 1 1h2q1 0 1-1z',
    external:'M13 4h7v7m0-7L10 14m0-9H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5',
    play:'M8 5v14l11-7z', check:'m4 12 5 5L20 6', close:'m6 6 12 12M6 18 18 6',
    enlarge:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4', list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
    film:'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2zM10 9l5 3-5 3z',
    email:'M2 5h20v14H2zM2 6l10 7L22 6', msg:'M21 11a9 9 0 0 1-13 8l-5 2 1-5a9 9 0 1 1 17-5Z',
    previous:'M19 12H5m6-6-6 6 6 6', auto:'M20 4v6h-6M4 20v-6h6M4 9a8 8 0 0 1 15-2l1 3M4 14l1 3a8 8 0 0 0 15-2'
  };
  function icon(key) {
    const flip = ['arrow','chevron','previous'].includes(key);
    return '<svg class="ico '+(flip?'flip':'')+'" viewBox="0 0 24 24" aria-hidden="true" fill="'+(key==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[key]+'"/></svg>';
  }
  function link(name, path=pid) {
    if (bundle) return '#' + name;
    const map = {home:'',model:path+'/',assembly:path+'/assembly/',features:path+'/adjustments/'};
    if (categoriesAvailable.has(name)) map[name] = name+'/';
    const suffix = (!storageOK || isFile || incoming) && manual ? '?lang='+manual : '';
    return root + (map[name] ?? path + '/' + name + '/') + (isFile?'index.html':'') + suffix;
  }
  const group = k => k[0] === 'a' ? 'assembly' : 'features';
  const entries = which => data.steps.filter(row=>group(row.key)===which);
  const title = q => data.titles[lang][q.key];
  const fraction = (i, n) => code(pad(i)+' / '+pad(n));
  function setLanguage(value) {
    manual = valid(value) ? value : '';
    try {
      if (manual) localStorage.setItem(storedKey,manual);
      else localStorage.removeItem(storedKey);
      storageOK = true;
    } catch { storageOK = false; }
    if (incoming && !isFile) {
      const url = new URL(location.href);url.searchParams.delete('lang');
      history.replaceState(null,'',url);
    }
    const playing=page.querySelector('video');
    const t=playing?.currentTime, paused=playing?.paused; if(playing?.src.startsWith('blob:'))URL.revokeObjectURL(playing.src);
    modal.close();
    draw(false);
    if(playing && current) start(t,!paused);
    document.querySelector('[data-act="lang"]').focus({preventScroll:true});
  }
  function mast() {
    return '<header><div class="container bar"><a class="brand" dir="ltr" href="'+link('home')+'"><img alt="" src="'+asset('shared/mark.png')+'">LarkLeaves</a>'+
      '<a class="name" href="'+link('home')+'">'+text.center+'</a><button class="language" data-act="lang" aria-label="'+escape(text.language+' · '+languages[lang])+'">'+icon('language')+'<bdi>'+languages[lang]+'</bdi>'+icon('down')+'</button></div></header>';
  }
  function social() {
    return '<div class="helpers"><button data-act="manual">'+icon('book')+text.manual+'</button><button data-act="support">'+icon('support')+text.support+'</button></div>';
  }
  function crumbs(groupKey) {
    const trail = [['home',text.center],[data.category,text[data.category]],['model',code(data.model)]];
    if (groupKey) trail.push([groupKey,text[groupKey]]);
    if (categoriesAvailable.has(view)) trail.splice(2);
    if (view==='home') return '';
    return '<nav class="crumbs">'+trail.map(([name,label],i)=>(i?icon('chevron'):'')+(name===view?'<span>'+label+'</span>':'<a href="'+link(name)+'">'+label+'</a>')).join('')+'</nav>';
  }
  function categories() {
    const filtered = products.filter(p=>view==='home'||p.category===view);
    return '<div class="container hub">'+crumbs()+'<h1>'+text[view==='home'?'center':view]+'</h1><div class="catalog">'+filtered.map(p=>
      '<a class="listing" href="'+link('model',p.path)+'"><img alt="" src="'+asset(p.path+'/assets/photos/room.webp')+'"><div class="listingLabel"><span class="overline">'+text[p.category]+'</span><h2>'+code(p.model)+'</h2><span class="go">'+text.guide+icon('arrow')+'</span></div></a>').join('')+'</div></div>';
  }
  function modelPage() {
    return '<div class="container model">'+crumbs()+'<div class="feature"><div class="photo">'+photo('room',data.model)+'</div><div class="introduction">'+
       '<div class="overline">'+text.guide+'</div><h1>'+code(data.model)+'</h1>'+watchAll()+
       '<div class="choices">'+['assembly','features'].map((k,i)=>'<a href="'+link(k)+'"><div class="miniature">'+photo(i?'arms':'wheels')+'</div><div class="choiceName">'+text[k]+'<small>'+code((i?'F01 – F':'A01 – A')+pad(entries(k).length))+'</small></div><span class="circle">'+icon('arrow')+'</span></a>').join('')+'</div>'+social()+'</div></div></div>';
  }
  // Only construct embeds from recognized video IDs. URLs never become arbitrary iframe sources.
  function parseVideo(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    let id=raw.trim(), time='';
    const pattern=/^[\w-]{11}$/;
    if (!pattern.test(id)) {
      try {
        const u=new URL(id);
        const hosts=['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com','youtu.be','www.youtu.be'];
        if(!['http:','https:'].includes(u.protocol)||!hosts.includes(u.hostname))return null;
        const parts=u.pathname.split('/').filter(Boolean);
        id=u.hostname.endsWith('youtu.be')?parts[0]:parts[0]==='watch'?u.searchParams.get('v'):['embed','shorts'].includes(parts[0])?parts[1]:'';
        time=u.searchParams.get('t') || u.searchParams.get('start') || new URLSearchParams(u.hash.slice(1)).get('t') || '';
      } catch {return null;}
    }
    if(!id||!pattern.test(id))return null;
    const m=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i.exec(time);
    const start=m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):0;
    return {id,start};
  }
  function media(q) {
    const records=window.LL_MEDIA?.product===pid?window.LL_MEDIA.videos?.[q.key]:null;
    const yt=parseVideo(records?.[lang]);
    if(yt) {
      const start=yt.start+(q.start||0);
      return {id:yt.id,start,href:'https://www.youtube.com/watch?v='+yt.id+(start?'&t='+start+'s':'')};
    }
    return {src:local('clips/'+lang+'/'+q.file+'.mp4'),start:q.start||0};
  }
  function watchAll() {
    return '<a class="watchAll" href="'+link('full')+'">'+icon('play')+'<span>'+text.full+'</span><time dir="ltr">'+data.full.clip+'</time></a>';
  }
  function stamp(t) {return Math.floor(t/60)+':'+pad(Math.floor(t%60));}
  function fullPage() {
    const chapters=entries('assembly').map(q=>'<button data-chapter="'+q.chapter+'"><span class="number">'+pad(q.num)+'</span><span>'+escape(title(q))+'</span><time dir="ltr">'+stamp(q.chapter)+'</time></button>').join('');
    return '<div class="container detail">'+crumbs('assembly')+'<div class="grid movie"><article><div class="overline">'+code(data.model)+'</div><h1>'+text.full+'</h1>'+player(data.full,media(data.full))+'</article>'+
      '<section class="chapters"><div class="sideTop"><h2>'+text.chapters+'</h2><a href="'+link('assembly')+'">'+text.assembly+icon('chevron')+'</a></div><div class="chapterList">'+chapters+'</div></section></div>'+social()+'</div>';
  }
  function marker(t) {
    const all=page.querySelectorAll('button[data-chapter]');
    let item;
    for(const b of all) if(Number(b.dataset.chapter)<=t+.02)item=b;
    if(!item||item.hasAttribute('aria-current'))return;
    for(const b of all)b.removeAttribute('aria-current');
    item.setAttribute('aria-current','true');
    const list=item.parentElement;
    if(item.offsetTop<list.scrollTop||item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=item.offsetTop-48;
  }
  function indexList(key) {
    return '<div class="guideList">'+entries(key).map(q=>{
      const selected = current===q;
      return '<a class="line" data-key="'+q.key+'" href="'+link(q.key)+'"'+(selected?' aria-current="step"':'')+'><span class="number">'+pad(q.num)+'</span>'+
       '<span class="mini"><img alt="" src="'+local('thumbs/'+q.key+'.webp')+'"></span><span class="lineText">'+escape(title(q))+
       '<small>'+(media(q)?icon('film')+text.video:'')+(media(q)?' · ':'')+text.page+' '+q.page+'</small></span>'+icon('chevron')+'</a>';
    }).join('')+'</div>';
  }
  function groupPage(which) {
    return '<div class="container group">'+crumbs(which)+'<div class="menuPage"><div class="splash"><span class="overline">'+code(data.model)+'</span><h1>'+text[which]+'</h1>'+photo(which==='assembly'?'front':'angle',data.model)+'</div><div class="directory">'+(which==='assembly'?watchAll():'')+indexList(which)+social()+'</div></div></div>';
  }
  function player(q,m) {
    const poster=local('posters/'+q.key+'.webp');
    return '<div class="player"><button data-act="play" aria-label="'+escape(text.play)+'"><img alt="" src="'+poster+'"><span class="play">'+icon('play')+'</span>'+
      (q.clip&&!m.id?'<time dir="ltr">'+q.clip+'</time>':'')+'</button></div>'+
      (m.href?'<div class="source">'+(m.fallback?text.enVideo:'')+'<a target="_blank" rel="noopener" href="'+escape(m.href)+'">'+text.open+icon('external')+'</a></div>':'');
  }
  function detail(q) {
    const k=group(q.key), rows=entries(k), prev=rows[q.num-2], next=rows[q.num];
    const m=media(q), progress=(q.num/rows.length*100).toFixed(2), label=k==='assembly'?text.step:text.item;
    return '<div class="container detail">'+crumbs(k)+'<div class="grid"><article><div class="progress"><div class="overline">'+label+' '+fraction(q.num,rows.length)+'</div><span><i style="width:'+progress+'%"></i></span></div>'+
      '<h1>'+escape(title(q))+'</h1>'+(m?player(q,m):'')+
      '<div class="figureBar"><h2>'+text.illustration+'</h2><button data-act="manual">'+icon('book')+text.page+' '+q.page+'</button></div>'+
      '<button class="drawing '+(!m?'full':'')+'" data-act="zoom" aria-label="'+escape(text.more)+'"><img src="'+local('steps/'+q.key+'.webp')+'" alt="'+escape(title(q))+'">'+icon('enlarge')+'</button>'+
      '<div class="actions"><a aria-label="'+escape(prev?text.prev:text[k])+'" href="'+link(prev?prev.key:k)+'">'+icon(prev?'previous':'list')+'</a><a href="'+link(k)+'">'+icon('list')+text[k]+'</a><a class="primary" href="'+link(next?next.key:'model')+'">'+(next?text.next:text.guide)+icon('arrow')+'</a></div>'+
      (next?'<a class="preview" href="'+link(next.key)+'">'+code(pad(next.num))+' &nbsp; '+escape(title(next))+'</a>':'')+
      '</article><aside><div class="sideTop"><h2>'+text[k]+'</h2><a href="'+link('model')+'">'+code(data.model)+'</a></div>'+indexList(k)+'</aside></div>'+social()+'</div>';
  }
  function draw(scroll=true) {
    if(modal.open)modal.close();
    lang=preferred();text=ui[lang];
    doc.lang=lang;doc.dir=lang==='ar'?'rtl':'ltr';
    view=bundle?location.hash.slice(1)||home:home;
    current=view==='full'?data.full:data.steps?.find(q=>q.key===view);
    const menu=['assembly','features'].includes(view);
    const hub=categoriesAvailable.has(view)||view==='home';
    const content=view==='full'?fullPage():current?detail(current):menu?groupPage(view):hub?categories():modelPage();
    const heading=current?title(current):menu?text[view]:hub?(view==='home'?text.center:text[view]):text.guide;
    document.title=heading+' · '+(hub?'':data.model+' · ')+'LarkLeaves';
    page.innerHTML=mast()+'<main>'+content+'</main>';
    const selected=page.querySelector('aside [aria-current]');
    if(selected) selected.parentElement.scrollTop=Math.max(0,selected.offsetTop-180);
    if(scroll)window.scrollTo(0,0);
  }
  function openDialog(heading,content,kind) {
    modal.className=kind;
    modal.innerHTML='<div class="dialogTop"><h2 id="dialogTitle">'+heading+'</h2><button data-act="close" aria-label="'+escape(text.close)+'">'+icon('close')+'</button></div>'+content;
    if(!modal.open)modal.showModal();
  }
  function picker() {
    const option=(id,label)=>'<button data-language="'+id+'" aria-pressed="'+(manual===id)+'"><bdi lang="'+(id||lang)+'">'+label+'</bdi>'+(manual===id?icon('check'):'')+'</button>';
    openDialog(text.language,'<div class="picker">'+option('',icon('auto')+text.auto)+Object.entries(languages).map(([id,l])=>option(id,l)).join('')+'</div>','languages');
  }
  function showManual(n) {
    const min=0,max=data.manualPages-1;
    if(!Number.isInteger(n)||n<min||n>max)return;
    const label=i=>i===0?text.cover:i===max?text.backCover:text.page+' '+i;
    const markers=data.steps.filter(q=>q.page===n).map(q=>{
      const [l,t,w,h]=q.box;
      return '<a href="'+link(q.key)+'" aria-label="'+escape(title(q))+'" title="'+escape(title(q))+'" style="left:'+l+'%;top:'+t+'%;width:'+w+'%;height:'+h+'%">'+icon('play')+'</a>';
    }).join('');
    const turn=(a,delta,l)=>'<button data-page="'+(n+delta)+'" '+(n+delta<min||n+delta>max?'disabled':'')+' aria-label="'+escape(l)+'">'+icon(a)+'</button>';
    const options=Array.from({length:data.manualPages},(_,i)=>'<option value="'+i+'"'+(i===n?' selected':'')+'>'+label(i)+'</option>').join('');
    const sheet='<div class="paperWrap"><div class="sheet"><img alt="'+escape(label(n))+'" src="'+local('manual/'+n+'.webp')+'">'+markers+'</div></div>';
    const controls='<div class="turn">'+turn('previous',-1,text.prev)+'<select aria-label="'+escape(text.page)+'">'+options+'</select><button data-act="magnify" aria-pressed="false" aria-label="'+escape(text.more)+'">'+icon('enlarge')+'</button>'+turn('arrow',1,text.next)+'</div>';
    openDialog(text.manual,sheet+controls,'reader');
    modal.querySelector('select').onchange=e=>showManual(Number(e.target.value));
  }
  function showSupport() {
    openDialog(text.support,'<div class="support">'+photo('room')+'<p>'+text.help+'</p>'+
      '<a href="mailto:support@larkleaves.com?subject='+encodeURIComponent(data.model+' '+(current?.key||''))+'">'+icon('email')+'<bdi>support@larkleaves.com</bdi></a>'+
      '<a href="https://wa.me/13107571671" target="_blank" rel="noopener">'+icon('msg')+'<bdi>+1 310 757 1671</bdi></a><p>WhatsApp · '+text.messages+'</p></div>','contact');
  }
  function start(position,autoplay=true) {
    const slot=page.querySelector('.player'),m=media(current);
    if(!m||!slot)return;
    const t=position??m.start;
    const prev=slot.querySelector('video');
    if(current.key==='full')marker(t);
    if(prev&&!prev.error&&prev.readyState>=1 && (!t||prev.seekable.length && prev.seekable.end(0)>=t)) {
      prev.currentTime=t;
      if(autoplay)prev.play().catch(()=>{});
      return;
    }
    const el=document.createElement(m.id?'iframe':'video');
    if(m.id){
      const params=new URLSearchParams({autoplay:autoplay?1:0,playsinline:1,hl:lang,cc_lang_pref:lang,rel:0});
      const at=position===undefined?t:position+m.start;
      if(at)params.set('start',Math.floor(at));
      el.title=title(current);el.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
      el.allowFullscreen=true;el.referrerPolicy='strict-origin-when-cross-origin';
      el.src='https://www.youtube-nocookie.com/embed/'+m.id+'?'+params;
    } else {
      el.controls=true;el.playsInline=true;el.preload='auto';
      el.setAttribute('aria-label',title(current));
      el.poster=local('posters/'+current.key+'.webp');
      if(t>0)el.addEventListener('loadedmetadata',async()=>{
        const seek=()=>{if(Math.abs(el.currentTime-t)>.12)el.currentTime=Math.min(t,el.duration-.04)};
        // On hosts without byte ranges, load a single seekable copy on demand.
        if(isFile||el.seekable.length&&el.seekable.end(0)>=t){seek();return;}
        el.pause();
        try {
          const res=await fetch(m.src+'?seekable=1');
          if(!res.ok)throw Error('video');
          const blob=await res.blob();
          if(!el.isConnected)return;
          const u=URL.createObjectURL(blob);
          el.addEventListener('loadedmetadata',()=>{seek();el.addEventListener("emptied",()=>URL.revokeObjectURL(u),{once:true})},{once:true});
          el.src=u;
          if(autoplay)el.play().catch(()=>{});
        } catch {if(el.isConnected&&autoplay)el.play().catch(()=>{});}
      },{once:true});
      if(current.key==='full')el.addEventListener('timeupdate',()=>marker(el.currentTime));
      el.addEventListener('error',()=>{
        if(slot.contains(el))slot.innerHTML='<button class="retry" data-act="play">'+icon('auto')+text.play+'</button>';
      });
      el.src=m.src+(t>0?'#t='+t:'');
    }
    slot.replaceChildren(el);
    if(!m.id&&autoplay)el.play().catch(()=>{el.controls=true;});
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('button,a');
    if(!el)return;
    if(el.tagName==='A' && modal.open) {
      modal.close();
      if(el.closest('.sheet')) {
        if(current && new URL(el.href).pathname===location.pathname) {e.preventDefault();start();}
        else el.href+='#play';
      }
    }
    if(el.hasAttribute('data-language'))return setLanguage(el.dataset.language);
    if(el.hasAttribute('data-page'))return showManual(Number(el.dataset.page));
    if(el.hasAttribute('data-chapter')){
      start(Number(el.dataset.chapter));
      const player=page.querySelector('.player');
      if(player.getBoundingClientRect().top<0)player.scrollIntoView({block:'center'});
      return;
    }
    switch(el.dataset.act){
      case 'lang':picker();break;
      case 'close':modal.close();break;
      case 'manual':showManual(current?.page??0);break;
      case 'magnify':{
        const big=modal.classList.toggle('isBig');
        el.setAttribute('aria-pressed',String(big));
        const wrap=modal.querySelector('.paperWrap');
        wrap.scrollTop=0;wrap.scrollLeft=(wrap.scrollWidth-wrap.clientWidth)/2;
        break;
      }
      case 'support':showSupport();break;
      case 'play':start();break;
      case 'zoom':openDialog(escape(title(current)),'<img class="large" alt="'+escape(title(current))+'" src="'+local('steps/'+current.key+'.webp')+'">','zoom');break;
    }
  });
  modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
  window.addEventListener('languagechange',()=>{if(!manual)draw(false);});
  window.addEventListener('pageshow',e=>{if(e.persisted){try {const s=localStorage.getItem(storedKey);manual=valid(s)?s:'';} catch{} draw(false);}});
  if(bundle)window.addEventListener('hashchange',()=>draw());
  draw();
  if(!bundle&&current&&location.hash==='#play') start();
})();
