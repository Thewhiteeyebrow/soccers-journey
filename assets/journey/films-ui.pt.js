(() => {
 const get = id => document.getElementById(id);
 const movies = get("movies");
 if(movies){
   const items = Array.from(movies.children);
   const query = get('query'), topic = get('topic'), order = get('order');
   get('catalog-tools').hidden = false;
   const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   const compare = {
     new:(a,b)=>b.dataset.date-a.dataset.date, old:(a,b)=>a.dataset.date-b.dataset.date,
     long:(a,b)=>b.dataset.secs-a.dataset.secs, short:(a,b)=>a.dataset.secs-b.dataset.secs,
     title:(a,b)=>a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent)
   };
   let limit = 12;
   function render(){
     let matches = 0;
     const terms = normalize(query.value.trim()).split(/\s+/);
     items.sort(compare[order.value]).forEach(el=>{
       const text = normalize(el.textContent+' '+el.dataset.keywords);
       const found = (!topic.value || el.dataset.topic===topic.value) && terms.every(t=>text.includes(t));
       el.hidden = !found || ++matches>limit;
       movies.append(el);
     });
     get('no-films').hidden=!!matches;
     get('more-films').hidden=matches<=limit;
   }
   [query,topic,order].forEach(ctrl=>ctrl.addEventListener('input',()=>{limit=12;render()}));
   get('no-films').querySelector('button').onclick=()=>{query.value=topic.value='';render();query.focus()};
   get('more-films').onclick=()=>{const i=limit;limit+=12;render();movies.querySelectorAll('li:not([hidden]) a')[i]?.focus()};
   render();
   return;
 }
 const video = document.querySelector('video'), cover=document.querySelector('.cover-play');
 const chapters = Array.from(document.querySelectorAll('.ch a'));
 cover.hidden = new URLSearchParams(location.search).has('t');
 cover.onclick = () => { cover.hidden=true;video.focus();video.play().catch(()=>{}); };
 video.addEventListener('play',()=>{cover.hidden=true});
 video.addEventListener('error',()=>{cover.hidden=true});
 video.querySelector('source').addEventListener('error',()=>{
   cover.hidden=true;
   const msg=document.createElement('p');
   msg.textContent='Não foi possível carregar este filme. A transcrição está disponível abaixo.';
   msg.setAttribute('role','status');
   video.parentElement.replaceChildren(msg)
 });
 function mark(){
   const active = chapters.filter(a=>+a.dataset.t<=video.currentTime).pop();
   chapters.forEach(a=>a===active?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 }
 video.addEventListener('timeupdate',mark);mark();
 const transcript=()=>{if(location.hash==='#transcript'){get('transcript').open=true;get('transcript').scrollIntoView()}};
 addEventListener('hashchange',transcript);transcript();
 const share=document.querySelector('.share-menu');
 document.addEventListener('click',e=>{if(!share.contains(e.target))share.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&share.open){share.open=false;share.querySelector('summary').focus()}});
})();
