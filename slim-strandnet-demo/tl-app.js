/* gemaakt door bouw-site.py uit kennisbank-demo/tijdlijn.html; niet met de hand aanpassen */
(() => {
const DATA = window.SSN_TIJDLIJN.data;
// the knowledge base's page (the flag comes with the data); Publiek shows only the moments marked public, the site keeps the choice under kb-modus
const KB_MODE = !!DATA.kb; let KB_PUBLIEK = false; let KB_IDS = null, KB_WIE = '', KB_REV = false;
if(KB_MODE){ try{ KB_PUBLIEK = localStorage.getItem('kb-modus')==='publiek'; }catch(e){} }
// the open questions for the interview (vragen.json): the kernvragen under their block headings, then the other groups
// the photos per moment (thumbnails of the blurred copies); a sheet built without them has none and every moment opens without a photo
const FOTOS = window.SSN_TIJDLIJN.fotos || {m:{},b:{}};
const VRAGEN = (()=>{ const s=document.getElementById('vragen-data'); try{ return s?JSON.parse(s.textContent):null; }catch(e){ return null; } })() || {act:null,kernvragen:[],vragen:[]};
const ALLE_VRAGEN = [...VRAGEN.kernvragen, ...VRAGEN.vragen.flatMap(g=>g.v)];
// the block heading of each question: a kernvraag carries the last heading above it, a grouped question its group's name
const VRAAG_BLOK = (()=>{ const m={}; let kop=''; VRAGEN.kernvragen.forEach(v=>{ if(v.kop) kop=v.kop; m[v.id]=kop; }); VRAGEN.vragen.forEach(g=>g.v.forEach(v=>{ m[v.id]=g.o||''; })); return m; })();
const IK = ''; // the first reader; ?ik=ACT-xxxx in the address overrides it, ?ik= (empty) chooses nobody
const BLAD = 'tijdlijn'; // the sheet's own name, set by the builder: each sheet file keeps its own answers, so a new version starts empty
const JUNCTIES=[2,3,4,5,6];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || location.search.includes('stil');
if(RM) document.documentElement.classList.add('rust');
const COARSE = matchMedia('(pointer: coarse)').matches;
const HITW = COARSE ? 44 : 32;
const cssCache=new Map();
const css = v => { if(!cssCache.has(v)) cssCache.set(v, getComputedStyle(document.documentElement).getPropertyValue(v).trim()); return cssCache.get(v); };
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const docW = () => document.documentElement.clientWidth;

const IND = DATA.indeling;
const LANE_ORDER = IND.LANE_ORDER;
const FAMILIES = IND.FAMILIES;
const FAM_OF={}; FAMILIES.forEach(f=>f.sporen.forEach(s=>FAM_OF[s]=f));
const LICHT = new Set(IND.LICHT);
const PRESETS = IND.PRESETS;
const PERIODES = IND.PERIODES;
const SPOOR = Object.fromEntries(DATA.sporen.map(s=>[s.id,s]));
// short lane names for the heads in the frozen bar; the full title stays on hover, focus and in the aria-label
const KORT=IND.KORT;
const kleur = id => css('--'+id) || '#333';
const famKleur = f => css(f.c);
const tekstKleur = id => css(FAM_OF[id].t);

// ---------- data prep ----------
const MND = ['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
function parse(d){ const p=d.split('-').map(Number); return {y:p[0], m:p[1]||1, d:p[2]||1, t:Date.UTC(p[0],(p[1]||1)-1,p[2]||1), lang:d.length}; }
// an end date known to the month or year runs to the end of that month or year
function parseEinde(d){ const q=parse(d); if(q.lang<=4){ q.m=12; q.d=31; } else if(q.lang<=7){ q.d=new Date(Date.UTC(q.y,q.m,0)).getUTCDate(); } q.t=Date.UTC(q.y,q.m-1,q.d); return q; }
function fmt(d, dagTelt){ const q=parse(d); if(q.lang<=4) return String(q.y); if(q.lang<=7||(!dagTelt&&q.d===1)) return MND[q.m-1]+' '+q.y; return q.d+' '+MND[q.m-1]+' '+q.y; }
function datumTekst(e){
 const p=e.p;
 if(e.precisie==='periode'&&e.q){ const q=e.q; if(p.m===1&&p.d===1&&((q.y===p.y&&q.m===12&&q.d===31)||(q.y===p.y+1&&q.m===1&&q.d===1))) return 'heel '+p.y; return fmt(e.datum,e.datum.length===10)+' tot '+fmt(e.einde,true); }
 if(e.precisie==='jaar') return 'ergens in '+p.y;
 if(e.precisie==='maand') return MND[p.m-1]+' '+p.y;
 return p.d+' '+MND[p.m-1]+' '+p.y;
}
function eindeTekst(e){ if(!e.einde||e.precisie==='periode') return ''; return ' tot '+fmt(e.einde,true); }
const wanneer = e => datumTekst(e)+eindeTekst(e);
const EV = DATA.gebeurtenissen.map((e,i)=>({...e, i, p:parse(e.datum), q:e.einde?parseEinde(e.einde):null}));
EV.sort((a,b)=>a.p.t-b.p.t || a.i-b.i);
EV.forEach((e,k)=>e.rank=k);
const N=EV.length;
const JAAR_MIN=EV[0].p.y, JAAR_MAX=Math.max(...EV.map(e=>e.p.y));
// de eerste en laatste periode volgen de data, zodat 'Alle jaren' ook een moment vóór 2014 toont
PERIODES.forEach(p=>{ if(p.van==null) p.van=JAAR_MIN; if(p.tot==null) p.tot=JAAR_MAX; });
document.getElementById('strook').setAttribute('aria-valuemin',JAAR_MIN); document.getElementById('strook').setAttribute('aria-valuemax',JAAR_MAX);
$('#f-n').textContent=N; $('#f-v').textContent=ALLE_VRAGEN.length; $('#tab-vr-n').textContent=ALLE_VRAGEN.length; document.querySelectorAll('.tel-vr').forEach(x=>x.textContent='('+ALLE_VRAGEN.length+')');
// the kern count is read from the data, so a rebuild that changes the kern set keeps the texts right
const NKERN=EV.filter(e=>e.kern).length;
const telwoord=n=>(['nul','een','twee','drie','vier','vijf','zes','zeven','acht','negen','tien','elf','twaalf'][n]||String(n));
const LEVELS = [
 {id:'kern',   label:'Kern',   uitleg:`De ${telwoord(NKERN)} gebeurtenissen die het verhaal dragen: de beslissende momenten.`, test:e=>!!e.kern},
 {id:'misser', label:'Missers',uitleg:'Geplande data die niet gehaald zijn. Wat later kwam of anders liep.', test:e=>!!e.misser},
 {id:'alle',   label:'Alle gebeurtenissen', uitleg:'Het hele dossier, met de kern en de missers erin.', test:()=>true},
];

// ---------- state ----------
/* one filter object, the single source of truth: wie (ik), alleen waar die bij was (alleenIk), sporen, modus (level: alle, kern, misser) and
   jaren (van, tot). every control writes through zetFilter, which makes the whole object consistent, keeps it and renders every view from it;
   the lessons filter is derived from it (wie and sporen), only vakgebied and zoekterm are the lessons tab's own */
const state = { sporen:new Set(LANE_ORDER), level:'alle', van:JAAR_MIN, tot:JAAR_MAX, ik:null, alleenIk:false };
let EIGENAAR=null; // the reader this sheet stands on (?ik= or IK), set at boot; the presets turn on him
const FILTERS={
 alles:()=>({ik:EIGENAAR, alleenIk:false, sporen:new Set(LANE_ORDER), level:'alle', van:JAAR_MIN, tot:JAAR_MAX}),
 mijn:()=>({ik:EIGENAAR, alleenIk:!!EIGENAAR, sporen:new Set(LANE_ORDER), level:'alle', van:JAAR_MIN, tot:JAAR_MAX}),
};
function normaal(f){ const ik=f.ik&&PERS[f.ik]?f.ik:null; const sp=new Set([...(f.sporen||[])].filter(id=>LANE_ORDER.includes(id)));
 const jr=v=>Math.max(JAAR_MIN,Math.min(JAAR_MAX,Math.round(+v)||JAAR_MIN)); let van=f.van==null?JAAR_MIN:jr(f.van), tot=f.tot==null?JAAR_MAX:jr(f.tot); if(van>tot){ const t=van; van=tot; tot=t; }
 return {ik, alleenIk:!!ik&&!!f.alleenIk, sporen:sp, level:LEVELS.some(l=>l.id===f.level)?f.level:'alle', van, tot}; }
const filterJson=f=>JSON.stringify({ik:f.ik,alleenIk:f.alleenIk,sporen:LANE_ORDER.filter(l=>f.sporen.has(l)),level:f.level,van:f.van,tot:f.tot});
const isFilter=naam=>filterJson(state)===filterJson(normaal(FILTERS[naam]()));
/* what the reader changed on this sheet is kept as one whole object; the start (all moments, the reader marked) is not stored */
function zetFilter(patch){ Object.assign(state,normaal({...state,...patch})); update(); }
/* choosing sporen, the same everywhere: a click shows only that theme or spoor, a click on what is already the only choice goes back to all;
   + (or shift, cmd or ctrl with the click) adds it to the choice, or takes it out when it is already in */
const vernauwd=()=>state.sporen.size<LANE_ORDER.length;
const alleenDit=(ids)=>!vernauwd()?false:(state.sporen.size===ids.length&&ids.every(x=>state.sporen.has(x)));
/* the choice in words: a theme that is wholly in it goes by its name, the rest by short spoor names */
function sporenDelen(){ const delen=[]; const los=new Set(state.sporen);
 FAMILIES.forEach(f=>{ if(f.sporen.every(x=>los.has(x))){ delen.push({naam:f.naam,thema:f}); f.sporen.forEach(x=>los.delete(x)); } });
 LANE_ORDER.filter(x=>los.has(x)).forEach(x=>delen.push({naam:KORT[x]||SPOOR[x].titel,id:x})); return delen; }
function kiesSporen(ids,erbij){
 if(!erbij){ zetFilter({sporen:alleenDit(ids)?LANE_ORDER:ids}); return; }
 if(!vernauwd()){ zetFilter({sporen:ids}); return; }
 const s=new Set(state.sporen); const in_=ids.every(x=>s.has(x)); ids.forEach(x=>in_?s.delete(x):s.add(x)); zetFilter({sporen:s.size?s:LANE_ORDER}); }
let stap=1, tlOpen=false;
const lvl = () => LEVELS.find(l=>l.id===state.level);
const inPeriode = e => e.p.y<=state.tot && (e.q?e.q.y:e.p.y)>=state.van;
const bijMij = e => (!window.ssnVerberg||!window.ssnVerberg(e.id))&&(!KB_PUBLIEK||e.publiek)&&(!KB_IDS||KB_IDS.has(e.id))&&(!state.alleenIk||!state.ik||bijE(e,state.ik));
const selected = () => { const lv=lvl(); return EV.filter(e=>lv.test(e)&&inPeriode(e)&&bijMij(e)&&e.sporen.some(s=>state.sporen.has(s))); };
const laneOf = e => e.sporen.find(s=>state.sporen.has(s)) || e.sporen[0];
const mv = (n,w) => `${n} ${n===1?(w||'gebeurtenis'):(w?w+'en':'gebeurtenissen')}`;

// ---------- one rAF loop for the page ----------
const loop=(()=>{
 const tasks=new Set(); let raf=null;
 function tick(now){ raf=null; tasks.forEach(t=>{ if(t(now)===false) tasks.delete(t); }); if(tasks.size) raf=requestAnimationFrame(tick); }
 const kick=()=>{ if(!raf) raf=requestAnimationFrame(tick); };
 return { add(t){ tasks.add(t); kick(); }, remove(t){ tasks.delete(t); }, kick };
})();
const ease = u => 1-Math.pow(1-u,3);
function naFrame(fn){ let done=false; const go=()=>{ if(done) return; done=true; fn(); }; requestAnimationFrame(go); setTimeout(go,40); }

// ---------- questionnaire: build the cards ----------
const famEl=$('#families'), snelEl=$('#snel'), keuzesEl=$('#keuzes'), periodesEl=$('#periodes');
PRESETS.forEach(p=>{ const b=document.createElement('button'); b.type='button'; b.className='chip'; b.innerHTML=`${esc(p.naam)} <span class="n"></span>`; b.dataset.id=p.id; b.setAttribute('aria-pressed','false');
 b.onclick=ev=>kiesSporen(p.sporen,ev.shiftKey||ev.metaKey||ev.ctrlKey); snelEl.appendChild(b); });
/* the picker: 'Alle sporen' (in the intro the quick row above already has it), then one row per theme, the theme button with its sporen beside it; every button has a small + to combine */
const kiezers=[];
// a chosen spoor is filled in its own colour with white text; where white on it reads below 4.5:1 the theme's dark tone takes over
const lum=hex=>{ const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4); return .2126*c[0]+.7152*c[1]+.0722*c[2]; };
const vulVan=id=>{ const k=kleur(id); return /^#[0-9a-f]{6}$/i.test(k)&&1.05/(lum(k)+.05)>=4.5?k:tekstKleur(id); };
function maakKiezer(root,metUitleg){
 const plus=(ids,naam)=>`<button type="button" class="kz-plus" data-ids="${ids.join(',')}" data-naam="${esc(naam)}">+</button>`;
 root.innerHTML=`<div class="kz-top">${metUitleg?'':'<button type="button" class="chip kz-alle" data-alle>Alle sporen <span class="n"></span></button>'}<p class="kz-hint">Klik om alleen dit te zien; met + voeg je er een toe.</p></div>`
  +FAMILIES.map(f=>`<div class="kz-thema" style="--c:${famKleur(f)};--vul:${css(f.t)}"><div class="kz-tkop"><span class="kz-paar thema"><button type="button" class="kz-hoofd" data-ids="${f.sporen.join(',')}" data-thema="${f.id}"><i></i><b>${esc(f.naam)}</b><span class="deel"></span><span class="n"></span></button>${plus(f.sporen,f.naam)}</span>${metUitleg?`<small>${esc(f.uitleg)}</small>`:''}</div>`
  +`<div class="kz-sporen">${f.sporen.map(id=>`<span class="kz-paar spoor" style="--c:${kleur(id)};--vul:${vulVan(id)}"><button type="button" class="kz-hoofd" data-ids="${id}" title="${esc(SPOOR[id].titel)}"><i></i>${esc(KORT[id]||SPOOR[id].titel)}<span class="n"></span></button>${plus([id],KORT[id]||SPOOR[id].titel)}</span>`).join('')}</div></div>`).join('');
 root.addEventListener('click',ev=>{ const b=ev.target.closest('button'); if(!b||!root.contains(b)) return;
  if(b.dataset.alle!==undefined){ zetFilter({sporen:LANE_ORDER}); return; }
  const ids=(b.dataset.ids||'').split(',').filter(Boolean); if(!ids.length) return;
  kiesSporen(ids,b.classList.contains('kz-plus')||ev.shiftKey||ev.metaKey||ev.ctrlKey); });
 kiezers.push(root);
}
function zetKiezers(basis){
 const nauw=vernauwd(); const tel=ids=>basis.filter(e=>e.sporen.some(x=>ids.includes(x))).length;
 kiezers.forEach(root=>{
  const al=root.querySelector('.kz-alle'); if(al){ al.setAttribute('aria-pressed',String(!nauw)); al.querySelector('.n').textContent=tel(LANE_ORDER); }
  root.querySelectorAll('.kz-hoofd').forEach(b=>{ const ids=b.dataset.ids.split(','); const on=ids.filter(x=>state.sporen.has(x)).length;
   b.setAttribute('aria-pressed',String(nauw&&on===ids.length)); b.querySelector('.n').textContent=tel(ids);
   const d=b.querySelector('.deel'); if(d) d.textContent=nauw&&on>0&&on<ids.length?`${on} van ${ids.length}`:''; });
  root.querySelectorAll('.kz-plus').forEach(b=>{ const ids=b.dataset.ids.split(','); const uit=nauw&&ids.every(x=>state.sporen.has(x)); b.textContent=uit?'−':'+'; b.setAttribute('aria-label',(uit?'Haal ':'Voeg ')+b.dataset.naam+(uit?' weg':' toe')); });
 });
}
maakKiezer(famEl,true);
LEVELS.forEach(l=>{ const b=document.createElement('button'); b.type='button'; b.className='keuze'; b.dataset.id=l.id;
 b.innerHTML=`<b>${esc(l.label)}</b><small>${esc(l.uitleg)}</small><span class="n"><span class="tel"></span><small></small></span>`;
 b.onclick=()=>zetFilter({level:l.id}); keuzesEl.appendChild(b); });
PERIODES.forEach(p=>{ const b=document.createElement('button'); b.type='button'; b.className='chip'; b.innerHTML=`${esc(p.naam)} <small>${p.van===p.tot?p.van:p.van+' tot '+p.tot}</small>`; b.dataset.van=p.van; b.dataset.tot=p.tot;
 b.onclick=()=>zetFilter({van:p.van,tot:p.tot}); periodesEl.appendChild(b); });
// one choice out of several: a radio group with roving focus; the arrow keys move and choose
function radioGroep(root){
 const items=[...root.children]; items.forEach(b=>{ b.setAttribute('role','radio'); b.setAttribute('aria-checked','false'); b.tabIndex=-1; });
 root.addEventListener('keydown',ev=>{ const i=items.indexOf(ev.target); if(i<0) return; let j=null;
  if(ev.key==='ArrowDown'||ev.key==='ArrowRight') j=(i+1)%items.length; else if(ev.key==='ArrowUp'||ev.key==='ArrowLeft') j=(i-1+items.length)%items.length; else if(ev.key==='Home') j=0; else if(ev.key==='End') j=items.length-1;
  if(j===null) return; ev.preventDefault(); items[j].focus(); items[j].click(); });
 return { zet(isAan){ let any=false; items.forEach(b=>{ const on=!!isAan(b); b.setAttribute('aria-checked',String(on)); b.tabIndex=on?0:-1; any=any||on; }); if(!any) items[0].tabIndex=0; } };
}
const radioKeuzes=radioGroep(keuzesEl), radioPeriodes=radioGroep(periodesEl);

// dual range slider with the activity bars (one in step 3, one in the timeline bar)
const sliders=[];
function maakSchuif(root, tekstEl){
 root.innerHTML=`<div class="hist" aria-hidden="true"></div><div class="rail"><div class="bereik"></div></div><input type="range" min="${JAAR_MIN}" max="${JAAR_MAX}" step="1" value="${state.van}" aria-label="Van jaar"><input type="range" min="${JAAR_MIN}" max="${JAAR_MAX}" step="1" value="${state.tot}" aria-label="Tot jaar"><div class="lees"><span>van <b class="v"></b></span><span>tot <b class="t"></b></span></div>`;
 const [a,b]=root.querySelectorAll('input'); const hist=root.querySelector('.hist'), bereik=root.querySelector('.bereik'), rail=root.querySelector('.rail');
 hist.style.margin=`0 calc(10px - (100% - 20px) / ${2*(JAAR_MAX-JAAR_MIN)}) 5px`;
 for(let y=JAAR_MIN;y<=JAAR_MAX;y++){ const d=document.createElement('i'); d.dataset.y=y; hist.appendChild(d); }
 function lees(ev){ let v=+a.value, t=+b.value; if(v>t){ if(ev.target===a){ t=v; b.value=t; } else { v=t; a.value=v; } } zetFilter({van:v,tot:t}); }
 a.addEventListener('input',lees); b.addEventListener('input',lees);
 const kies=ev=>{ if(state.van!==state.tot||state.van>=JAAR_MAX) return; const r=rail.getBoundingClientRect(); const tx=r.left+(state.van-JAAR_MIN)/(JAAR_MAX-JAAR_MIN)*r.width; a.style.zIndex=ev.clientX<tx?3:2; };
 root.addEventListener('pointermove',kies); root.addEventListener('pointerdown',kies,true);
 sliders.push({
  zet(){ a.value=state.van; b.value=state.tot; const p=y=>(y-JAAR_MIN)/(JAAR_MAX-JAAR_MIN)*100; bereik.style.left=p(state.van)+'%'; bereik.style.right=(100-p(state.tot))+'%';
   root.querySelector('.v').textContent=state.van; root.querySelector('.t').textContent=state.tot; if(state.van>=JAAR_MAX) a.style.zIndex=3; else if(state.van!==state.tot) a.style.zIndex=2;
   [...hist.children].forEach(i=>i.classList.toggle('uit',+i.dataset.y<state.van||+i.dataset.y>state.tot));
   if(tekstEl) tekstEl.innerHTML=state.van===state.tot?`alleen <b>${state.van}</b>`:`<b>${state.van}</b> tot <b>${state.tot}</b>`; },
  hist(counts){ const m=Math.max(1,...counts); [...hist.children].forEach((i,k)=>{ i.style.height=(counts[k]?Math.max(6,counts[k]/m*100):0)+'%'; i.title=`${JAAR_MIN+k}: ${mv(counts[k])}`; }); }
 });
}
maakSchuif($('#schuif-1'), null);

// the meter: tweened in the page loop, the live region gets the final count only
let shownN=N, meterTask=null;
function tweenCounter(to){
 const els=[$('#n'),$('#s-n')]; if(meterTask){ loop.remove(meterTask); meterTask=null; }
 if(RM||shownN===to){ shownN=to; els.forEach(el=>el.textContent=to); return; }
 const from=shownN, t0=performance.now();
 meterTask=now=>{ const k=Math.min(1,(now-t0)/520); const v=k>=1?to:Math.round(from+(to-from)*ease(k)); els.forEach(el=>el.textContent=v); shownN=v; if(k>=1){ meterTask=null; return false; } };
 loop.add(meterTask);
}

function update(){
 const nieuwS=laadS(); // the review store follows the chosen person
 const sel=selected(); const lv=lvl();
 const basis=EV.filter(e=>lv.test(e)&&inPeriode(e)&&bijMij(e));
 snelEl.querySelectorAll('.chip').forEach(b=>{ const p=PRESETS.find(x=>x.id===b.dataset.id); const same=p.sporen.length===state.sporen.size&&p.sporen.every(s=>state.sporen.has(s)); b.setAttribute('aria-pressed',String(same));
  b.querySelector('.n').textContent=basis.filter(e=>e.sporen.some(s=>p.sporen.includes(s))).length; });
 zetKiezers(basis);
 radioKeuzes.zet(b=>b.dataset.id===state.level);
 keuzesEl.querySelectorAll('.keuze').forEach(b=>{ const l=LEVELS.find(x=>x.id===b.dataset.id);
  const n=EV.filter(e=>l.test(e)&&inPeriode(e)&&bijMij(e)&&e.sporen.some(s=>state.sporen.has(s))).length; const tot=EV.filter(l.test).length;
  b.querySelector('.tel').textContent=n; b.querySelector('.n small').textContent=n===tot?(tot===1?'gebeurtenis':'gebeurtenissen'):`van ${tot} in het dossier`; });
 radioPeriodes.zet(b=>+b.dataset.van===state.van&&+b.dataset.tot===state.tot);
 const perJaar=[]; for(let y=JAAR_MIN;y<=JAAR_MAX;y++) perJaar.push(EV.filter(e=>lv.test(e)&&bijMij(e)&&e.p.y<=y&&(e.q?e.q.y:e.p.y)>=y&&e.sporen.some(s=>state.sporen.has(s))).length);
 sliders.forEach(s=>{ s.zet(); s.hist(perJaar); });
 tweenCounter(sel.length);
 const nsp=state.sporen.size;
 $('#n-uitleg').textContent=`${sel.length===1?'gebeurtenis':'gebeurtenissen'} op ${nsp} ${nsp===1?'spoor':'sporen'}`;
 $('#live').textContent=mv(sel.length);
 const jaren=sel.length?[Math.max(sel[0].p.y,state.van), sel[sel.length-1].p.y]:null;
 const hint=sel.length?`${mv(sel.length)}${jaren[0]===jaren[1]?' in '+jaren[0]:', '+jaren[0]+' tot '+jaren[1]}`:'niets gevonden, kies ruimer';
 ['#hint3','#hint4','#hint5'].forEach(s=>$(s).textContent=hint);
 $('#hint6').textContent=sel.length?'':'niets gevonden, kies ruimer';
 // the last card: the filtered count with the lessons, the way in and the download beside it
 { const nl=LES.filter(lesPast).length; $('#gef-tekst').innerHTML=`Gefilterd voor jou: <b>${mv(sel.length,'moment')}</b>. Daarnaast <b>${nl} ${nl===1?'les':'lessen'}</b> bij de momenten in deze keuze. Ga naar de tijdlijn, of download het in het formaat dat je wilt.`; }
 zetVoorjou(sel);
 zetWie(); zetPopup();
 $('#ga2').disabled=!nsp; $('#ga').disabled=!sel.length;
 const fams=FAMILIES.filter(f=>f.sporen.some(s=>state.sporen.has(s)));
 const heel=fams.filter(f=>f.sporen.every(s=>state.sporen.has(s)));
 const famTekst=nsp===LANE_ORDER.length?'alle vijf de families':(heel.length===fams.length?fams.map(f=>f.naam).join(', '):fams.map(f=>f.naam+(f.sporen.every(s=>state.sporen.has(s))?'':' (deels)')).join(', '));
 $('#s-sporen').innerHTML=`<b>${nsp} van ${LANE_ORDER.length} sporen</b><small>${esc(famTekst)}</small>`;
 $('#s-detail').innerHTML=`<b>${esc(lv.label)}</b><small>${esc(lv.uitleg)}</small>`;
 $('#s-jaren').innerHTML=`<b>${state.van===state.tot?'alleen '+state.van:state.van+' tot '+state.tot}</b><small>${state.van===JAAR_MIN&&state.tot===JAAR_MAX?'het hele dossier':'gebeurtenissen die in deze jaren vallen of erin doorlopen'}</small>`;
 $('#s-uitleg').textContent=sel.length===1?'moment in je tijdlijn':'momenten in je tijdlijn, van boven naar beneden op datum';
 ['#vj-kern','#pf-kern'].forEach(s=>$(s).setAttribute('aria-pressed',String(state.level==='kern')));
 scene.retarget(sel);
 if(tlOpen&&gestart) pasToe(false);
 /* another store (another person, or the first load): the fields, the marks and the progress follow at once, also before the timeline is started;
    otherwise the open-questions fields keep showing the empty store and the first keystroke would overwrite what was saved */
 if(nieuwS) verversReview();
 zetChips(); $('#tab-les-n').textContent=LES.filter(lesPast).length; if(lesGebouwd) renderLessen();

}

// ---------- the camera: the cards glide past, the charge rides the cable to the next junction ----------
const stationsEl=$('#stations'), stations=[...document.querySelectorAll('.station')];
let focusT=null;
// viaZelf: the reader walked the general steps himself; then Terug on the last card goes a step back. otherwise, on a sheet that
// already stands on him, Terug goes to the personal card (step 1), and the general route stays behind 'zelf een filter kiezen'
let viaZelf=false;
function gaNaar(k, opts={}){
 k=Math.max(1,Math.min(6,k)); const vorige=stap; if(k===vorige&&!opts.force) return; stap=k;
 if(k>=2&&k<=5) viaZelf=true;
 if(k===6){ const t6=$('#terug6'); if(t6) t6.dataset.ga=(state.ik&&!viaZelf)?'1':'5'; }
 if(opts.direct){ stations.forEach(s=>s.style.transition='none'); requestAnimationFrame(()=>stations.forEach(s=>s.style.transition='')); }
 // the cards drift 40px and fade; the charge on the cable is the one thing that travels
 stations.forEach(s=>{ const n=+s.dataset.stap; const is=n===k; s.classList.toggle('huidig',is); s.classList.toggle('voor',n<k); s.classList.toggle('na',n>k); if(is) s.removeAttribute('inert'); else s.setAttribute('inert',''); s.setAttribute('aria-hidden',String(!is)); if(is) s.scrollTop=0; });
 /* on a phone the card scrolls with the page, so a new card starts at the top of the page */
 if(innerWidth<=760&&!tlOpen&&scrollY>0) scrollTo({top:0,behavior:'auto'});
 scene.stap(k); kabel.reis(k, opts.direct?k:vorige);
 clearTimeout(focusT); if(opts.focus!==false){ const h=stations[k-1].querySelector('h1,h2'); focusT=setTimeout(()=>h.focus({preventScroll:true}), (RM||opts.direct)?0:660); }
}
document.addEventListener('click',ev=>{ const b=ev.target.closest('[data-ga]'); if(!b||b.disabled) return; const g=b.dataset.ga; if(g==='tl') openTimeline(!tlOpen); else gaNaar(+g); });
// Enter moves on, unless a control under the cursor already handles it
document.addEventListener('keydown',ev=>{
 if(ev.key!=='Enter'||ev.defaultPrevented) return; if(KB_MODE) return; const t=ev.target; if(t.closest&&t.closest('button,input,a,summary,textarea,select,[role=button]')) return;
 if($('#detail-paneel').classList.contains('open')) return;
 if(tlOpen&&scrollY>innerHeight*0.5) return;
 const act=stations[stap-1]; const b=act&&act.querySelector('.nav .knop,.gefilterd .knop'); if(b&&!b.disabled){ ev.preventDefault(); b.click(); }
});

// ---------- the cable (svg): compactstation, junction boxes, the travelling charge; geometry comes from the scene ----------
const NS='http://www.w3.org/2000/svg';
const el=(t,a,txt)=>{ const n=document.createElementNS(NS,t); for(const k in a) n.setAttribute(k,a[k]); if(txt!=null) n.textContent=txt; return n; };
const kabel=(()=>{
 const svg=$('#kabel'); let G=null, dozen={}, deksels={}, labels={}, lading=null, hk=null, reisTask=null, introTask=null, groei=()=>{};
 const NAAM={2:'wie',3:'sporen',4:'detail',5:'jaren',6:'overzicht'};
 function klaarIntro(){ if(!introTask) return; loop.remove(introTask); introTask=null; if(hk){ hk.style.strokeDasharray=''; hk.style.strokeDashoffset=''; } if(lading) lading.style.opacity=''; JUNCTIES.forEach(k=>{ if(dozen[k]){ dozen[k].style.opacity=''; deksels[k].style.opacity=''; } if(labels[k]) labels[k].style.opacity=''; }); groei(1); }
 function bouw(g){
  klaarIntro();
  G=g; const {R,phone}=g; const W=R.w, H=R.h; const cx=g.Xc-R.left+0.5; const ly=y=>y-R.top; // +0.5: the 3px stroke covers whole pixels, like the spine it becomes
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.innerHTML=''; dozen={}; deksels={}; labels={};
  const sw=phone?12:26, sh=g.stH, sy=ly(g.stTop);
  const sg=el('g'); sg.appendChild(el('rect',{class:'station-k',x:cx-sw/2,y:sy,width:sw,height:sh,rx:3}));
  if(!phone){ sg.appendChild(el('circle',{class:'ring',cx,cy:sy+14,r:6.5})); sg.appendChild(el('circle',{class:'ring',cx,cy:sy+26,r:6.5})); sg.appendChild(el('text',{class:'onderschrift',x:cx+22,y:sy+sh-14},'compactstation')); }
  svg.appendChild(sg);
  // the main cable: solid down to the last junction, a faint continuation to the edge where the timeline takes over
  hk=el('line',{class:'hoofdkabel',x1:cx,x2:cx,y1:sy+sh,y2:ly(g.jy[6])}); svg.appendChild(hk);
  svg.appendChild(el('line',{class:'hoofdkabel rest',x1:cx,x2:cx,y1:ly(g.jy[6])+8,y2:H+(phone?8:16)}));
  if(!phone){ svg.appendChild(el('path',{class:'voetnoot',d:`M${cx-5} ${H+8} l5 7 l5 -7 z`,fill:'var(--navy)',opacity:.6})); svg.appendChild(el('text',{class:'onderschrift voetnoot',x:cx+14,y:H+12},'de tijdlijn')); }
  JUNCTIES.forEach(k=>{ const y=ly(g.jy[k]); const gg=el('g'); const bw=phone?10:14;
   const d=el('rect',{class:'knoopdoos',x:cx-bw/2,y:y-bw/2,width:bw,height:bw,rx:2}); gg.appendChild(d); dozen[k]=d;
   const lid=el('rect',{class:'deksel',x:cx-bw/2-2,y:y-bw/2-3,width:bw+4,height:3,rx:1}); gg.appendChild(lid); deksels[k]=lid;
   if(!phone){ const t=el('text',{class:'knooplabel',x:cx-14,y:y+4,'text-anchor':'end'},NAAM[k]); gg.appendChild(t); labels[k]=t; }
   svg.appendChild(gg); });
  lading=el('circle',{class:'lading',r:phone?4:5.5}); svg.appendChild(lading);
  zetReis(stap);
 }
 const yVan=k=>k===1?(G.stTop+G.stH+(G.phone?4:6)-G.R.top):(G.jy[k]-G.R.top);
 function zetReis(k){ if(!G) return; lading.style.transform=`translate(${G.Xc-G.R.left}px,${yVan(k)}px)`; JUNCTIES.forEach(j=>{ dozen[j].classList.toggle('klaar',j<k); dozen[j].classList.toggle('open',j===k); deksels[j].classList.toggle('open',j===k); if(labels[j]) labels[j].classList.toggle('aan',j===k); }); }
 function reis(k,van){
  if(!G) return; if(van!==k) klaarIntro(); if(RM||van===k){ zetReis(k); return; }
  const y0=yVan(van), y1=yVan(k), t0=performance.now(), cx=G.Xc-G.R.left;
  JUNCTIES.forEach(j=>{ dozen[j].classList.toggle('klaar',j<k); dozen[j].classList.remove('open'); deksels[j].classList.remove('open'); if(labels[j]) labels[j].classList.toggle('aan',j===k); });
  if(reisTask) loop.remove(reisTask);
  reisTask=now=>{ const u=Math.min(1,(now-t0)/600); lading.style.transform=`translate(${cx}px,${(y0+(y1-y0)*ease(u)).toFixed(1)}px)`; if(u>=1){ reisTask=null; zetReis(k); return false; } };
  loop.add(reisTask);
 }
 // where the cable leaves the picture, in page coordinates, for the handover
 function voet(){ return {x:G.Xc, y:G.jy[6]+6}; }
 // the first visit: the cable draws itself down from the compactstation (1.9 s, ease-out); once the tip has passed the sporen
 // junction the net grows beside it: the bus runs out, the columns fold down, the marks appear row by row
 function intro(){
  if(RM||!G||!hk) return; if(introTask) loop.remove(introTask);
  const len=G.jy[6]-(G.stTop+G.stH), T=1900, GROEI=1300;
  hk.style.strokeDasharray=len; hk.style.strokeDashoffset=len; lading.style.opacity='0';
  Object.values(dozen).forEach(d=>d.style.opacity='0'); Object.values(deksels).forEach(d=>d.style.opacity='0'); Object.values(labels).forEach(d=>d.style.opacity='0');
  groei(0);
  const f2=(G.jy[2]-(G.stTop+G.stH))/len; const tFan=T*(1-Math.cbrt(1-f2)); const t0=performance.now();
  const zichtbaar={}; introTask=now=>{ const t=now-t0; const u=Math.min(1,t/T); const drawn=len*ease(u); hk.style.strokeDashoffset=(len-drawn).toFixed(1);
   const tipY=G.stTop+G.stH+drawn; JUNCTIES.forEach(k=>{ if(!zichtbaar[k]&&tipY>=G.jy[k]-2){ zichtbaar[k]=true; dozen[k].style.opacity=''; deksels[k].style.opacity=''; if(labels[k]) labels[k].style.opacity=''; } });
   groei(Math.min(1,Math.max(0,(t-tFan)/GROEI)));
   if(u>=1&&t>=tFan+GROEI){ klaarIntro(); return false; } };
  loop.add(introTask);
 }
 return {bouw, reis, voet, intro, opGroei(fn){ groei=fn; }, get G(){return G;}, get bezig(){return !!introTask;}};
})();

// ---------- the overview (canvas): time top to bottom, fifteen columns fed from the cable ----------
const scene=(()=>{
 const cv=$('#net'), ctx=cv.getContext('2d'); let W=0,H=0,dpr=1;
 const C={navy:css('--navy')||'#243644', ink:css('--ink')||'#23201C', soft:css('--ink-soft')||'#6D6459', koper:css('--koper')||'#B9B1A5', rand:css('--rand')||'#E2DDD4', steen:css('--steen')||'#5D686F', zon:css('--zon')||'#FFA92D', zand:css('--zand')||'#F1E3C4', kaart:css('--kaart')||'#FFFFFF'};
 const hex2rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
 const rgba=(h,a)=>{ const [r,g,b]=hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };
 const OFF=C.koper;
 const nodes=EV.map(e=>({e, ox:0,oy:0, x:0,y:0, fx:0,fy:0, tx:0,ty:0, t0:0,dur:1, a:.5,fa:.5,ta:.5,at0:0,adur:1, r:2.6,fr:2.6,tr:2.6,mr:2.6, c:OFF, lit:false}));
 let R=null, colX={}, busY=0, topY=0, botY=0, Xc=0, yearY={}, running=false, lastNow=0, phone=false, first=true, grow=1, ambUntil=0, lastKey='';
 let stap=1; const sw={}; LANE_ORDER.forEach(l=>sw[l]={a:0,v:0,ta:0});
 let charges=[]; let prevOn=new Set(); let lit=new Set();
 const KL={}; LANE_ORDER.forEach(l=>KL[l]=kleur(l)); const FK={}, FT={}; FAMILIES.forEach(f=>{ FK[f.id]=famKleur(f); FT[f.id]=css(f.t); });
 const ELBOW=()=>phone?8:22, SWLEN=()=>phone?12:22;
 function size(){ dpr=Math.min(2,devicePixelRatio||1); W=innerWidth; H=innerHeight; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); cv.style.width=W+'px'; cv.style.height=H+'px'; ctx.setTransform(dpr,0,0,dpr,0,0); layout(); wake(); }
 function layout(){
  const el0=$('#overzicht'); if(!el0||!el0.offsetParent){ R=null; return; }
  const r=el0.getBoundingClientRect(); phone=innerWidth<=760;
  const R2={left:r.left+scrollX, top:r.top+scrollY, w:r.width, h:r.height};
  // the cable stands exactly where the timeline's spine will be, taken from the same geometry, so the handover is one straight line
  const tg=tlGeom(phone); const Xc2=Math.round(tg.left+geometry().spineX);
  // unchanged geometry (font arrival, an observer tick) leaves the cable and a running intro alone
  const key=[R2.left,R2.top,R2.w,R2.h,Xc2,innerWidth].join('|'); if(key===lastKey) return; lastKey=key; R=R2; Xc=Xc2;
  const gutL=phone?26:78, gutR=phone?36:18;
  const x0=Xc+gutL, x1=R.left+R.w-gutR; const n=LANE_ORDER.length; const gap=phone?4:12; const colW=(x1-x0-gap*4)/n;
  let x=x0+colW/2, prev=null; LANE_ORDER.forEach(l=>{ const f=FAM_OF[l]; if(prev&&f!==prev) x+=gap; colX[l]=x; x+=colW; prev=f; });
  const stTop=R.top+(phone?4:18), stH=phone?18:40;
  busY=stTop+stH+(phone?22:52); topY=busY+ELBOW()+SWLEN()+(phone?12:20); botY=R.top+R.h-(phone?26:58);
  const jy={2:busY, 3:Math.round(topY+(botY-topY)*.24), 4:Math.round(topY+(botY-topY)*.52), 5:Math.round(topY+(botY-topY)*.80), 6:Math.round(botY+(phone?12:28))};
  nodes.forEach(nd=>{ nd.oy=topY+(nd.e.rank+.5)/N*(botY-topY); nd.ox=colX[nd.lit?laneOf(nd.e):nd.e.sporen[0]]; nd.x=nd.fx=nd.tx=nd.ox; nd.y=nd.fy=nd.ty=nd.oy; nd.t0=0; });
  for(let y=JAAR_MIN;y<=JAAR_MAX+1;y++){ const k=EV.findIndex(e=>e.p.y>=y); yearY[y]=topY+((k<0?N:k)/N)*(botY-topY); }
  kabel.bouw({R,phone,Xc,stTop,stH,busY,topY,botY,jy});
 }
 function tween(nd,tx,ty,dur,delay,tr){ const now=performance.now(); nd.fx=nd.x; nd.fy=nd.y; nd.tx=tx; nd.ty=ty; nd.fr=nd.r; nd.tr=tr==null?nd.r:tr; nd.t0=now+delay; nd.dur=dur; }
 function fade(nd,ta,dur,delay){ const now=performance.now(); nd.fa=nd.a; nd.ta=ta; nd.at0=now+delay; nd.adur=dur; }
 // what each step shows: 1 everything faint; 2 switched-on families light up; 3 the detail choice lets the rest recede; 4 and 5 the chosen years are framed
 function retarget(sel){
  lit=new Set(sel.map(e=>e.i));
  nodes.forEach(nd=>{ const e=nd.e; const lane=laneOf(e); const on=state.sporen.has(lane);
   let aan, alpha;
   const mij=bijE(e,state.ik);
   if(stap===1){ aan=false; alpha=.5; }
   else if(stap===2){ aan=mij; alpha=mij?1:(state.ik?.3:.5); }
   else if(stap===3){ aan=on; alpha=on?1:.3; }
   else { aan=lit.has(e.i); alpha=aan?1:(on?.22:.14); if(stap>=5&&aan&&!inPeriode(e)) alpha=.22; }
   nd.lit=aan; nd.c=aan?KL[lane]:OFF; nd.mr=aan?(e.kern?(phone?3.4:4.8):(phone?2.1:3)):(phone?1.6:2.6);
   nd.ox=colX[aan?lane:e.sporen[0]];
   if(first){ nd.x=nd.fx=nd.tx=nd.ox; nd.y=nd.fy=nd.ty=nd.oy; nd.r=nd.fr=nd.tr=nd.mr; nd.a=nd.fa=nd.ta=alpha; nd.t0=nd.at0=0; }
   else { if(nd.ox!==nd.tx||nd.mr!==nd.tr) tween(nd,nd.ox,nd.oy,RM?1:460,0,nd.mr); if(alpha!==nd.ta) fade(nd,alpha,RM?120:320,0); } });
  first=false;
  // switches: closed when the lane is on and we are past the welcome; a family that just came on sends one charge down its first lit column
  const famDone=new Set(); let k=0;
  LANE_ORDER.forEach(l=>{ const on=stap>=3&&state.sporen.has(l); sw[l].ta=on?1:0; const f=FAM_OF[l].id;
   if(on&&!prevOn.has(l)&&!RM&&!famDone.has(f)){ famDone.add(f); charges.push({l,t0:performance.now()+(k++)*90}); } });
  prevOn=new Set(stap>=3?state.sporen:[]);
  ambUntil=performance.now()+9000; // the ambient charge rides the bus for about two passes after a change, then the loop sleeps
  wake();
 }
 function setStap(n){ stap=n; retarget(selected()); }
 function setGrow(g){ grow=g; wake(); }
 function drie(x,y,r){ ctx.beginPath(); ctx.moveTo(x,y-r); ctx.lineTo(x+r,y+r*.8); ctx.lineTo(x-r,y+r*.8); ctx.closePath(); }
 // a kern mark is a filled triangle, a little larger; an ordinary mark is an open triangle in the same colour
 function tekenNode(nd){ const x=nd.x, y=nd.y, r=nd.r; drie(x,y,r);
  if(nd.e.kern){ ctx.fillStyle=nd.c; ctx.fill(); }
  else { ctx.fillStyle=C.kaart; ctx.fill(); ctx.strokeStyle=nd.c; ctx.lineWidth=Math.min(1.2,Math.max(.7,r/3)); ctx.stroke(); }
  if(nd.lit&&!nd.e.kern){ const lane=laneOf(nd.e); if(LICHT.has(lane)&&r>2){ ctx.strokeStyle=rgba(C.ink,.3); ctx.lineWidth=Math.min(1,r/5); ctx.stroke(); } } }
 const busFrac=()=>Math.min(1,grow/0.4);
 const laneFrac=i=>Math.min(1,Math.max(0,(grow-0.22-i*0.02)/0.45));
 function frame(now){
  const dt=Math.min(50,now-(lastNow||now)); lastNow=now; const sy=scrollY; let busy=false;
  ctx.clearRect(0,0,W,H);
  const onScreen=R&&(R.top+R.h-sy>0&&R.top-sy<H);
  if(R&&onScreen){
   ctx.save(); ctx.translate(0,-sy);
   const xs=LANE_ORDER.map(l=>colX[l]); const cx0=Math.min(...xs), cx1=Math.max(...xs);
   const Rr=ELBOW(), swLen=SWLEN();
   // the chosen years, framed, when the range is narrower than the whole dossier
   if(stap>=5&&(state.van>JAAR_MIN||state.tot<JAAR_MAX)){ const y0=yearY[state.van], y1=yearY[state.tot+1]; ctx.fillStyle=rgba(C.zand,.55); ctx.fillRect(cx0-10,y0,cx1-cx0+20,Math.max(2,y1-y0)); }
   const anyOn=LANE_ORDER.some(l=>sw[l].ta>0);
   // the bus: from the cable to the last elbow
   const busA=Xc+2, busEndFull=cx1-Rr; const busEnd=busA+(busEndFull-busA)*busFrac(); if(grow<1) busy=true;
   ctx.strokeStyle=anyOn?C.navy:C.koper; ctx.lineWidth=2.5; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(busA,busY); ctx.lineTo(busEnd,busY); ctx.stroke();
   // family names under the columns (desktop), alternating rows so they never collide
   if(!phone&&grow>=1){ ctx.font='600 10.5px Inter, system-ui, sans-serif'; ctx.textBaseline='top';
    FAMILIES.forEach((f,k)=>{ const fx=f.sporen.map(s=>colX[s]); const a=Math.min(...fx), b=Math.max(...fx); const y=botY+10+(k%2)*15; const on=f.sporen.some(s=>state.sporen.has(s))&&stap>=3;
     ctx.strokeStyle=rgba(FK[f.id],on?.7:.3); ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(a-6,y); ctx.lineTo(b+6,y); ctx.stroke();
     ctx.fillStyle=on?FT[f.id]:C.soft; let tx=(a+b)/2; ctx.textAlign='center'; const tw=ctx.measureText(f.naam).width; if(tx+tw/2>R.left+R.w-2){ ctx.textAlign='right'; tx=R.left+R.w-2; } ctx.fillText(f.naam,tx,y+4); }); }
   // per lane: the bus turns down through a rounded elbow, a blade closes onto the feeder, a contact dot lights, the column runs down
   LANE_ORDER.forEach((l,i)=>{ const x=colX[l]; const s=sw[l];
    if(RM){ s.a=s.ta; s.v=0; } else { const dts=Math.min(.05,dt/1000); const acc=(s.ta-s.a)*280-s.v*18.4; s.v+=acc*dts; s.a+=s.v*dts; if(Math.abs(s.ta-s.a)>.002||Math.abs(s.v)>.02) busy=true; else { s.a=s.ta; s.v=0; } }
    if(busEnd<x-Rr) return; const lf=laneFrac(i); if(lf<=0) return;
    const on=s.ta>0; const c=KL[l];
    const py=busY+Rr+1, cy=py+swLen+1.5;
    ctx.strokeStyle=on?c:C.koper; ctx.lineWidth=on?1.8:1.4; ctx.beginPath(); ctx.moveTo(x-Rr,busY); ctx.bezierCurveTo(x-Rr*.45,busY,x,busY+Rr*.45,x,busY+Rr); ctx.stroke();
    const ang=(1-s.a)*(-38)*Math.PI/180;
    ctx.strokeStyle=s.a>.5?c:C.steen; ctx.lineWidth=1.8; ctx.beginPath(); ctx.moveTo(x,py); ctx.lineTo(x+Math.sin(ang)*swLen,py+Math.cos(ang)*swLen); ctx.stroke();
    ctx.fillStyle=C.navy; ctx.beginPath(); ctx.arc(x,py,1.9,0,6.283); ctx.fill();
    const home=s.a>.9; ctx.fillStyle=home?c:C.kaart; ctx.strokeStyle=home?c:C.koper; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(x,cy,home?2:1.6,0,6.283); ctx.fill(); ctx.stroke();
    ctx.strokeStyle=on?rgba(c,.6):C.rand; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(x,cy+2.5); ctx.lineTo(x,topY-4); ctx.stroke();
    if(on){ ctx.setLineDash([]); ctx.strokeStyle=rgba(c,.28); ctx.lineWidth=1; } else { ctx.setLineDash([2,5]); ctx.strokeStyle=rgba(C.ink,.16); ctx.lineWidth=1; }
    ctx.beginPath(); ctx.moveTo(x,topY-4); ctx.lineTo(x,topY-4+(botY-topY+4)*lf); ctx.stroke(); ctx.setLineDash([]); });
   // years beside the columns: left on a desktop, right on a phone
   if(grow>=1){ ctx.font='500 10px Inter, system-ui, sans-serif'; ctx.fillStyle=C.soft; ctx.textAlign=phone?'left':'right'; ctx.textBaseline='middle';
    let lastY=-1e9; const minL=phone?16:13; const yx=phone?cx1+15:cx0-14;
    /* every year keeps its tick; a numeral only where it has minL of room, and the last year always wins over the one just above it */
    let laatste=JAAR_MIN; for(let y=JAAR_MIN;y<=JAAR_MAX;y++) if(EV.some(e=>e.p.y===y)) laatste=y;
    for(let y=JAAR_MIN;y<=JAAR_MAX;y++){ if(!EV.some(e=>e.p.y===y)) continue; const yy=yearY[y]; ctx.fillRect(phone?cx1+6:cx0-8,yy,6,1); if(yy-lastY>=minL&&(y===laatste||yearY[laatste]-yy>=minL)){ ctx.fillText(String(y),yx,yy); lastY=yy; } } }
   // charges: a short bright dash that rides down a column when its circuit comes on
   const keep=[]; for(const ch of charges){ const k=(now-ch.t0)/620; if(k<0){ keep.push(ch); busy=true; continue; } if(k>=1) continue; keep.push(ch); busy=true; const e=ease(k); const x=colX[ch.l]; const y0=busY+Rr+swLen+6; const y=y0+(botY-y0)*e;
    ctx.strokeStyle=KL[ch.l]; ctx.lineWidth=3; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(x,y-12); ctx.lineTo(x,y); ctx.stroke(); ctx.fillStyle=C.kaart; ctx.beginPath(); ctx.arc(x,y,2.2,0,6.283); ctx.fill(); ctx.strokeStyle=KL[ch.l]; ctx.lineWidth=1.2; ctx.stroke(); }
   charges=keep;
   // one ambient charge on the bus for a while after a change; it fades in at the cable and out at the end instead of jumping
   if(anyOn&&!RM&&now<ambUntil&&grow>=1){ const a0=busA+8, len=busEnd-a0; if(len>60){ const px=a0+((now/1000)*70)%len; const fa=Math.max(0,Math.min(1,(px-a0)/40,(busEnd-px)/40)); ctx.globalAlpha=fa; ctx.strokeStyle=C.navy; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(px-10,busY); ctx.lineTo(px,busY); ctx.stroke(); ctx.fillStyle=C.zon; ctx.beginPath(); ctx.arc(px,busY,2.4,0,6.283); ctx.fill(); ctx.globalAlpha=1; busy=true; } }
   // nodes, row by row as their column grows
   for(const nd of nodes){
    if(nd.t0){ const k=Math.min(1,Math.max(0,(now-nd.t0)/nd.dur)); const e=ease(k); nd.x=nd.fx+(nd.tx-nd.fx)*e; nd.y=nd.fy+(nd.ty-nd.fy)*e; nd.r=nd.fr+(nd.tr-nd.fr)*e; if(k<1) busy=true; else nd.t0=0; }
    if(nd.at0){ const k=Math.min(1,Math.max(0,(now-nd.at0)/nd.adur)); nd.a=nd.fa+(nd.ta-nd.fa)*k; if(k<1) busy=true; else nd.at0=0; }
    if(nd.a<.01) continue; if(nd.y-sy<-20||nd.y-sy>H+20) continue;
    let ga=nd.a; if(grow<1){ const i=LANE_ORDER.indexOf(laneOf(nd.e)); const reach=topY+(botY-topY)*laneFrac(i); const d=(reach-nd.y)/24; if(d<=0) continue; ga*=Math.min(1,d); }
    ctx.globalAlpha=ga; tekenNode(nd);
   }
   ctx.restore(); ctx.globalAlpha=1;
  }
  if(busy) return true; running=false; lastNow=0; return false;
 }
 function wake(){ if(!running){ running=true; lastNow=0; loop.add(frame); } }
 let rt; addEventListener('resize',()=>{ clearTimeout(rt); rt=setTimeout(size,120); });
 addEventListener('scroll',()=>wake(),{passive:true});
 kabel.opGroei(setGrow);
 size();
 return {retarget, stap:setStap, setGrow, size, layout, wake, get R(){return R;}, get Xc(){return Xc;}, get lit(){return nodes.filter(nd=>nd.lit).map(nd=>nd.e.id);}, get huidigeStap(){return stap;}};
})();

// ---------- timeline: c14's field (spine, lanes, titles on both sides) with c18's lens around the reading line and its strip of all years ----------
const tl=$('#tijdlijn'), podium=$('#podium'), doek=$('#doek'), ctx=doek.getContext('2d'), laag=$('#laag'), strook=$('#strook'), ruimte=$('#ruimte'), meetEl=$('#meet'), leegEl=$('#leeg'), balk=$('#balk');
const clamp=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const SQRTPI2=Math.sqrt(Math.PI)/2;
function erf(x){ const s=x<0?-1:1; x=Math.abs(x); const t=1/(1+0.3275911*x); const y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x); return s*y; }
const EV_ID={}; EV.forEach(e=>{ EV_ID[e.id]=e; e.dag=e.p.t/864e5; e.jaar=e.p.y; e.uA=0; e.uB=0; e.vA=0; e.vB=0; e.h=20; e.kop=0; e.node=null; e.meetLbl=null; e.lesIds=[]; });
DATA.lessen.forEach(l=>l.gebeurtenissen.forEach(id=>{ if(EV_ID[id]) EV_ID[id].lesIds.push(l.id); }));
const PERS={}; DATA.personen.forEach(p=>{ if(p.act) PERS[p.act]=p; });
const naamVan=act=>PERS[act]?PERS[act].naam:'';
// a joint sheet's reader is a group (leden): a moment is his when any member was there
const bijE=(e,act)=>!!act&&(e.wie.includes(act)||((PERS[act]&&PERS[act].leden)||[]).some(a=>e.wie.includes(a)));
const mijn=e=>bijE(e,state.ik);

// ---------- review state: the interview sheet's S, one store per chosen person, keyed by event id and lesson id ----------
// the shape is the builder's (keuze, notitie, les, vraag, geenKern, pub, spoor, gezien) plus one field of our own:
// gezien is "seen" (set by every answer, as on the sheet, event ids only), klopt is the explicit "klopt zo" (event and lesson ids).
// the port rule: the builder's "klopt zo" toggles gezien; here it toggles klopt, and only klopt is exported as a confirmation
const S_VELDEN=['keuze','notitie','les','vraag','geenKern','pub','spoor','gezien','klopt'];
// the sheet's free fields: mist, vrij and algemeen (the card under the timeline) are text, nieuw is the list of added events ({d, t, w})
let S=null, sSleutel='';
// a browser that refuses storage (private window, blocked site data, full quota) still works; the reader is told to download
let opslagKapot=false; try{ localStorage.setItem('ssn-proef','1'); localStorage.removeItem('ssn-proef'); }catch(e){ opslagKapot=true; }
const slugVan=()=>{ const n=state.ik?naamVan(state.ik):''; return n?n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''):'iedereen'; };
function laadS(){ const k='ssn-tijdlijn-'+slugVan()+(BLAD?'@'+BLAD:''); if(k===sSleutel&&S) return false; sSleutel=k; S={};
 try{ const b=JSON.parse(localStorage.getItem(k)||'null'); if(b&&typeof b==='object') S=b; }catch(e){}
 S_VELDEN.forEach(v=>{ if(!S[v]||typeof S[v]!=='object') S[v]={}; });
 ['mist','vrij','algemeen'].forEach(v=>{ if(typeof S[v]!=='string') S[v]=''; }); if(!Array.isArray(S.nieuw)) S.nieuw=[];
 /* only fields an input writes travel on; a key left by an older sheet would ride along unseen in the report's data block */
 Object.keys(S).forEach(k=>{ if(!S_VELDEN.includes(k)&&!['mist','vrij','algemeen','nieuw'].includes(k)) delete S[k]; }); return true; }
function bewaar(){ try{ localStorage.setItem(sSleutel,JSON.stringify(S)); }catch(e){ opslagKapot=true; toonOpslag(); } }
function toonOpslag(){ ['#les-opslag','#vr-opslag'].forEach(s=>{ const p=$(s); if(p) p.hidden=!opslagKapot; });
 const r=$('#d-review'); if(opslagKapot&&r&&!r.hidden&&!r.querySelector('.waarschuw')) r.appendChild(mk('p','waarschuw','Deze browser bewaart je antwoorden niet. Download ze via de knop Download voordat je de pagina sluit.')); }
// the reader from ?ik= (or IK) is resolved here, before the first store is loaded and before the wie chips are built, so the store is his from the start
const zoekp=new URLSearchParams(location.search);
/* every load starts fresh: the welcome, the first card, the start filter, the timeline closed and the tour again. only the reader's work
   (notes, choices, answers, added moments) is kept; filter and tour keys of earlier versions are cleared, and so is an old address hash */
{ const eig=zoekp.has('ik')?zoekp.get('ik'):IK; EIGENAAR=eig&&PERS[eig]?eig:null; Object.assign(state,normaal(FILTERS.alles()));
 try{ Object.keys(localStorage).filter(k=>/^ssn-tijdlijn-(filter|tour)-/.test(k)).forEach(k=>localStorage.removeItem(k)); }catch(e){}
 if(!KB_MODE&&location.hash) try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
 if('scrollRestoration' in history) history.scrollRestoration='manual'; }
laadS();
const KEUZES=[['bij','was ik bij'],['klein','kleine rol'],['niet','niet bij']];
const PUB=[['publiek','publiek'],['intern','intern']];
// the archive's own answer is the default; only a deviation is stored (as on the sheet).
// port note: the sheet prefills "was ik bij" from a per-person certainty (g.vs, g.n==='zeker'); data.json has no such field, so here
// the default is "bij" whenever the chosen person is in e.wie, and empty otherwise
const standaardKeuze=e=>mijn(e)?'bij':'';
const keuzeVan=e=>S.keuze[e.id]||standaardKeuze(e);
const pubVan=e=>S.pub[e.id]||(e.publiek?'publiek':'intern');
const sporenVan=e=>S.spoor[e.id]||e.sporen;
// reviewed: a choice, a note or "klopt zo". port note: the sheet counts S.gezien only; here every stored field counts, so a reader who
// answers a question and then switches "klopt zo" off keeps the moment in the count
const bekeken=id=>!KB_MODE&&!!(S.gezien[id]||S.klopt[id]||S.notitie[id]||S.les[id]||S.keuze[id]||S.geenKern[id]||S.pub[id]||S.spoor[id]);
// the field's box, known before the timeline is shown: the section is 1400 wide at most, centred, with 24px (16px on a phone) at each side
function tlGeom(phone){ const pad=phone?16:24; const inner=Math.min(docW(),1400); return {W:inner-2*pad, left:(docW()-inner)/2+pad}; }
// the spine is fixed: the centre of the field on a desktop (the lanes split around it), the left rule on a phone (the lanes hang to its right);
// so the cable in the questionnaire can stand on the same x whatever the visitor chooses
function geometry(){
 const phone=innerWidth<=760; const {W}=tlGeom(phone);
 const vis=LANE_ORDER.filter(l=>state.sporen.has(l)); const n=vis.length; const half=Math.ceil(n/2);
 let railL, laneW, GUT, spineX;
 if(phone){ GUT=0; const lanesW=Math.max(78, Math.min(96, n*6.4)); laneW=lanesW/Math.max(1,n); railL=14; spineX=5; }
 /* the lanes take at most a third of a narrow desktop (1100: 24px a lane instead of 28), so both title columns keep room for two-line titles */
 else { GUT=n>1?14:0; const lanesW=Math.max(150, Math.min(420, n*28, Math.floor(W*0.34))); laneW=lanesW/Math.max(1,n); spineX=Math.round(W/2); railL=spineX-half*laneW-GUT/2; }
 const railW=n*laneW+GUT;
 const laneX={}; vis.forEach((l,i)=>laneX[l]=railL+(i+0.5)*laneW+(i>=half?GUT:0));
 return {phone,W,vis,n,half,railL,railW,laneX,laneW,spineX};
}
const G={}; let phone=false, gestart=false;
const balkH=()=>balk.offsetHeight;
const secTop=()=>tl.getBoundingClientRect().top+scrollY-(KB_MODE?kbH():0);
function meetGeometrie(){
 const g=geometry(); const wasPhone=phone; phone=g.phone; Object.assign(G,g);
 G.H=podium.clientHeight||innerHeight-balkH(); G.dpr=Math.min(2,devicePixelRatio||1);
 G.leesY=Math.round(G.H*0.38); G.R=14;
 if(phone){ G.strookX=G.W-28; G.strookW=24; G.strookJ=12; G.lblR={x:g.railL+g.railW+14, w:G.strookX-16-(g.railL+g.railW+14)}; G.lblL=null; G.lijn=17; G.minGap=11;
  G.MMAX=4; G.MFLOOR=.035; G.PA=40; G.WA=26; G.PB=96; G.WB=52; G.sMin=3.2; G.sMax=6.2; G.jaarMin=20; }
 else { G.strookX=0; G.strookW=50; G.strookJ=32; const lx=64; G.lblL={x:lx, w:Math.min(520,g.railL-30-lx)}; const rx=g.railL+g.railW+22; G.lblR={x:rx, w:Math.min(520,G.W-rx-8)}; G.lijn=20; G.minGap=13;
  G.MMAX=2.5; G.MFLOOR=.035; G.PA=64; G.WA=44; G.PB=118; G.WB=70; G.sMin=4; G.sMax=7.5; G.jaarMin=24; }
 G.lblW=Math.min(G.lblR.w, G.lblL?G.lblL.w:1e9);
 // halfLijn is half a label line (for the slots); G.half from geometry() is the lane split and must stay
 G.halfLijn=G.lijn/2; G.landY=Math.round(G.H*0.12); G.strookY0=14; G.strookY1=G.H-18;
 doek.width=Math.round(G.W*G.dpr); doek.height=Math.round(G.H*G.dpr); ctx.setTransform(G.dpr,0,0,G.dpr,0,0);
 // the reading line (drawn on the canvas) spans the lanes only and stops short of both title columns, which start 22px outside the rail, so it never runs through a title
 G.leesL=phone?0:Math.max(0,g.railL-16); G.leesR=phone?g.railL+g.railW+8:g.railL+g.railW+16;
 /* the year numerals sit inside the strip, in its own left column, so they never read as belonging to the titles beside it */
 strook.style.cssText=`left:${G.strookX-5}px;top:${G.strookY0-4}px;width:${G.strookW+10}px;height:${G.strookY1-G.strookY0+8}px`;
 laneGradients=null;
 return wasPhone!==phone;
}
const sideOf=e=>(!phone&&G.vis.indexOf(laneOf(e))<G.half)?'l':'r';

/* label heights: real DOM heights from a hidden measuring layer, once per width and spoor set */
let meetKey='';
function meetLabels(){
 const key=G.lblW+'|'+phone+'|'+[...state.sporen].join(',')+'|'+state.ik;
 if(key===meetKey) return; meetKey=key;
 meetEl.style.setProperty('--lbl-w',G.lblW+'px');
 EV.forEach(e=>{ if(!e.meetLbl){ const d=document.createElement('div'); d.className='ev'+(e.kern?' kern':''); d.style.setProperty('--c',kleur(laneOf(e))); const l=document.createElement('span'); l.className='lbl r'; l.style.maxWidth=G.lblW+'px'; vulLabel(l,e); d.appendChild(l); meetEl.appendChild(d); e.meetLbl=l; } else { e.meetLbl.style.maxWidth=G.lblW+'px'; vulLabel(e.meetLbl,e); } });
 EV.forEach(meetEen);
}
/* e.h is the whole card, e.kop the distance from its top to the title line, which stands level with the mark */
function meetEen(e){ e.h=e.meetLbl.offsetHeight||G.lijn; const t=e.meetLbl.querySelector('.t'); e.kop=t?t.offsetTop:0; }
/* base scale (event-paced, strictly in date order) for the visible set; small sets lie open at one magnification */
let zichtB=[], zichtA=[], rulesB=[], rulesA=[], uMinB=0, uMaxB=1, uMinA=0, uMaxA=1;
let modusB={open:false,m:1,uMin:0,scrollVast:0}, modusA={open:false,m:1,uMin:0,scrollVast:0};
function yTopVan(md){ return 50+G.R*md.m; }
function bouwSchaal(){
 const lijst=selected();
 let u=0, prev=null;
 /* the gap between two moments: a floor that keeps both titles readable at the reading line (the full label height when they share a side,
    part of a line when they face each other across the spine), a log of the days between them for the feel of time, and at a year change
    room for the rule and the numeral between the two labels. this is the whole scroll length, so the floors are the smallest that still read */
 const M=G.MMAX;
 lijst.forEach(e=>{ if(prev){ const days=e.dag-prev.dag; const zelfde=sideOf(prev)===sideOf(e);
   const vloer=Math.max(G.minGap, (zelfde?prev.h+4:G.lijn*0.6+2)/M);
   let g=Math.max(vloer, Math.min(52, 7*Math.log(1+days)));
   const dj=e.jaar-prev.jaar; if(dj>0) g=Math.max(g, G.R+(prev.h-prev.kop-G.halfLijn+3)/M+8+(dj-1)*(G.jaarMin/M+2));
   u+=g; } e.uB=u; prev=e; });
 let open=false, m=G.MMAX;
 if(lijst.length){
  const avail=G.H-(50+G.R*G.MMAX)-60;
  let span=lijst[lijst.length-1].uB-lijst[0].uB;
  if(span<=avail){
   open=true;
   for(let it=0;it<3;it++){
    m=Math.min(G.MMAX,Math.max(1,avail/Math.max(1,span)));
    for(let i=1;i<lijst.length;i++){ const a=lijst[i-1], b=lijst[i]; const zelfde=sideOf(a)===sideOf(b);
     let need=zelfde?(a.h+4)/m:(G.lijn*0.6)/m; if(b.jaar!==a.jaar) need=Math.max(need,G.R+(a.h-a.kop-G.halfLijn+3)/m);
     const d=need-(b.uB-a.uB); if(d>0) for(let j=i;j<lijst.length;j++) lijst[j].uB+=d; }
    span=lijst[lijst.length-1].uB-lijst[0].uB;
   }
   m=Math.min(G.MMAX,Math.max(1,avail/Math.max(1,span)));
  }
 }
 const rules=[];
 if(lijst.length){
  rules.push({jaar:lijst[0].jaar, u:lijst[0].uB-G.R});
  for(let k=1;k<lijst.length;k++){ const a=lijst[k-1], b=lijst[k]; if(b.jaar<=a.jaar) continue; const n=b.jaar-a.jaar, uEind=b.uB-Math.min(G.R,(b.uB-a.uB)/2), uBegin=a.uB+12;
   for(let i=1;i<=n;i++) rules.push({jaar:a.jaar+i, u:n===1?uEind:uBegin+(uEind-uBegin)*i/n}); }
 }
 const uMin=lijst.length?lijst[0].uB-10:0, uMax=lijst.length?lijst[lijst.length-1].uB+30:1;
 return {lijst,rules,uMin,uMax,open,m};
}
function neemSchaal(r){ zichtB=r.lijst; rulesB=r.rules; uMinB=r.uMin; uMaxB=r.uMax; modusB={open:r.open,m:r.m,uMin:r.uMin,scrollVast:0}; G.lastH=zichtB.length?zichtB[zichtB.length-1].h:0; }

/* ---------- scroll and focus: the spacer under the stage carries the scroll; rel is the scroll within the section ---------- */
let focus=0, focusA=0, overgang={p:1,t0:0};
let ankerOrig=null, gelezen=true, filterT=0; // the reader's anchor across filter changes; gelezen flips once he scrolls after a change
const rel=()=>clamp(scrollY-secTop(),0,scrollLengte());
function inhoudH(){ return yTopVan(modusB)+(uMaxB-30-uMinB)*modusB.m+G.lastH+24; }
function scrollLengte(){ return modusB.open?Math.max(0,inhoudH()-G.H):Math.max(1,(uMaxB-uMinB)*G.MMAX); }
function zetRuimte(){ ruimte.style.height=scrollLengte()+'px'; }
function focusDoel(){ const r=rel(); return modusB.open?clamp(uMinB+(r+G.leesY-yTopVan(modusB))/modusB.m,uMinB,uMaxB):clamp(uMinB+r/G.MMAX,uMinB,uMaxB); }
function scrollTopVoorU(u){ const top=modusB.open?(u-uMinB)*modusB.m+yTopVan(modusB)-G.leesY:(u-uMinB)*G.MMAX; return clamp(top,0,scrollLengte()); }
function scrollNaarU(u,direct){ const top=scrollTopVoorU(u); if(direct) focus=clamp(u,uMinB,uMaxB); scrollTo(0,secTop()+top); if(modusB.open) focus=focusDoel(); wek(); }
/* the lens anchors near the top when the timeline opens, and slides to the reading line in the first half screen of scroll */
function ankerY(f){ return mix(G.landY,G.leesY,smooth(0,1,(f-uMinB)*G.MMAX/(G.H*0.45))); }

/* fisheye */
function Gint(d,P,W){ return Math.min(d,P)+(d>P?W*SQRTPI2*erf((d-P)/W):0); }
function losM(D,Y,P,W){ if(D<=0) return G.MMAX; const g=Gint(D,P,W); const den=D-g; if(den<1e-6) return G.MMAX; return clamp((Y-G.MMAX*g)/den,G.MFLOOR,G.MMAX); }
function F(d,z){ return z.m*d+(G.MMAX-z.m)*Gint(d,z.P,z.W); }
function magn(d,z){ const k=d<=z.P?1:Math.exp(-Math.pow((d-z.P)/z.W,2)); return z.m+(G.MMAX-z.m)*k; }
let boven={m:1,P:1,W:1}, onder={m:1,P:1,W:1};
/* the plateau of full magnification spans the reading area (13% to 87% of the stage), so every moment there stands at full spacing with its title;
   the rest of time is folded into the two edge bands, the only place where titles fade */
function zetZijden(f,uMin,uMax,aY){ const M=G.MMAX, H=G.H, rand=H*.13;
 const PA=Math.max(0,aY-rand)/M, PB=Math.max(0,H-rand-aY)/M;
 const WA=Math.max(6,Math.min(aY,rand)-20)*.6/(M*.886), WB=Math.max(6,rand-24)*.6/(M*.886);
 boven={P:PA,W:WA,m:losM(f-uMin,aY-20,PA,WA)}; onder={P:PB,W:WB,m:losM(uMax-f,G.H-aY-24,PB,WB)}; }
function magNorm(u,f){ const d=u-f; const m=d>=0?magn(d,onder):magn(-d,boven); return clamp((m-G.MFLOOR)/(G.MMAX-G.MFLOOR),0,1); }

/* ---------- rendering ---------- */
let laneGradients=null, hover=null, toetsFocus=null, actiefE=null;
const kleurA=(hex,a)=>{ const r=parseInt(hex.slice(1,3),16), g=parseInt(hex.slice(3,5),16), b=parseInt(hex.slice(5,7),16); return `rgba(${r},${g},${b},${a})`; };
function drie(x,y,r){ ctx.beginPath(); ctx.moveTo(x,y-r); ctx.lineTo(x+r,y+r*.8); ctx.lineTo(x-r,y+r*.8); ctx.closePath(); }
const INK=css('--ink')||'#23201C', SOFT=css('--ink-soft')||'#6D6459', NAVY=css('--navy')||'#243644', PAPER=css('--paper')||'#FBFAF8', RAND=css('--rand')||'#E2DDD4', ZAND=css('--zand')||'#F1E3C4';
let ruleAdj=[]; // the year rules, in screen px after the minimum-height pass, for the labels and the strip
function teken(){
 const q=RM?1:ease(overgang.p);
 const f=overgang.p<1?mix(focusA,focus,q):focus;
 const uMin=mix(uMinA,uMinB,q), uMax=mix(uMaxA,uMaxB,q);
 const aY=ankerY(f);
 zetZijden(f,uMin,uMax,aY);
 const mixModus=overgang.p<1&&(modusA.open||modusB.open);
 const posFish=u=>{ const d=u-f; return d>=0?aY+F(d,onder):aY-F(-d,boven); };
 const posOpen=(md,sy)=>u=>yTopVan(md)+(u-md.uMin)*md.m-sy;
 const pA=modusA.open?posOpen(modusA,modusA.scrollVast):posFish, pB=modusB.open?posOpen(modusB,rel()):posFish;
 const pos0=mixModus?(u=>mix(pA(u),pB(u),q)):pB;
 const mnA=modusA.open?(()=>1):(u=>magNorm(u,f)), mnB=modusB.open?(()=>1):(u=>magNorm(u,f));
 const mnVan=mixModus?(u=>mix(mnA(u),mnB(u),q)):mnB;
 // every year keeps a minimum height, also in the compressed zones: the rules are pushed apart from the focus outward,
 // and the events between two rules follow by a monotone piecewise-linear warp, so the order of time never flips
 const ruw=rulesB.map(r=>pos0(r.u)); const adj=ruw.slice(); const JM=G.jaarMin;
 let k0=0; for(let k=0;k<rulesB.length;k++){ if(rulesB[k].u<=f) k0=k; }
 for(let k=k0+1;k<adj.length;k++) adj[k]=Math.max(adj[k],adj[k-1]+JM);
 for(let k=k0-1;k>=0;k--) adj[k]=Math.min(adj[k],adj[k+1]-JM);
 const pos=u=>{ const y=pos0(u); const n=ruw.length; if(n<2) return y+(n?adj[0]-ruw[0]:0); if(y<=ruw[0]) return y+adj[0]-ruw[0]; if(y>=ruw[n-1]) return y+adj[n-1]-ruw[n-1];
  let a=0,b=n-1; while(b-a>1){ const m=(a+b)>>1; if(ruw[m]<=y) a=m; else b=m; } const t=(y-ruw[a])/Math.max(1e-6,ruw[b]-ruw[a]); return y+mix(adj[a]-ruw[a],adj[b]-ruw[b],t); };
 ruleAdj=adj;
 const W=G.W, H=G.H;
 ctx.clearRect(0,0,W,H);
 const keys=G.vis; const laneX=G.laneX;
 /* lanes: a faint band and a hairline per spoor; the spine through the middle. the lanes of the event under the pointer, the focus or the open detail light up */
 const toon=(hover&&aanwezig.has(hover))?hover:((toetsFocus&&aanwezig.has(toetsFocus))?toetsFocus:((actiefE&&aanwezig.has(actiefE))?actiefE:null));
 keys.forEach(l=>{ const x=laneX[l]; const lit=toon&&toon.sporen.includes(l); ctx.globalAlpha=lit?.09:.035; ctx.fillStyle=famKleur(FAM_OF[l]); ctx.fillRect(x-G.laneW/2+1,0,G.laneW-2,H); ctx.globalAlpha=lit?.6:.22; ctx.strokeStyle=kleur(l); ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(Math.round(x)+.5,0); ctx.lineTo(Math.round(x)+.5,H); ctx.stroke(); });
 ctx.globalAlpha=.9; ctx.fillStyle=NAVY; ctx.fillRect(G.spineX-1,0,3,H); ctx.globalAlpha=1;
 /* the reading line: dashed across the lanes, with a gap around the spine so a year numeral there stays clear; gone when a small set lies open */
 if(!modusB.open){ const ly=Math.round(G.leesY)+.5; ctx.save(); ctx.setLineDash([3,3]); ctx.strokeStyle=RAND; ctx.lineWidth=1; ctx.beginPath(); if(phone){ ctx.moveTo(G.leesL+42,ly); ctx.lineTo(G.leesR,ly); } else { ctx.moveTo(G.leesL,ly); ctx.lineTo(G.spineX-26,ly); ctx.moveTo(G.spineX+26,ly); ctx.lineTo(G.leesR,ly); } ctx.stroke(); ctx.restore(); }
 /* year rules: a hairline across the field and the numeral as a station on the spine */
 const ruleY=[];
 function tekenRules(rules,ys,alpha){
  rules.forEach((r,k)=>{ const y=ys[k]; if(y<-20||y>H+20) return; ruleY.push(y);
   ctx.globalAlpha=alpha*.12; ctx.strokeStyle=INK; ctx.beginPath(); ctx.moveTo(0,Math.round(y)+.5); ctx.lineTo(W,Math.round(y)+.5); ctx.stroke();
   ctx.globalAlpha=alpha; ctx.font=(phone?'700 11px':'700 13px')+" 'Playfair Display', Georgia, serif"; ctx.textBaseline='middle'; const tw=ctx.measureText(String(r.jaar)).width;
   const px=phone?2:G.spineX-tw/2-7, pw=tw+14, ph=phone?16:22; ctx.fillStyle=PAPER; ctx.beginPath(); ctx.roundRect(px,y-ph/2,pw,ph,4); ctx.fill();
   ctx.fillStyle=INK; ctx.textAlign='left'; ctx.fillText(String(r.jaar),px+7,y+(phone?0.5:1)); });
 }
 if(overgang.p<1&&rulesA.length) tekenRules(rulesA,rulesA.map(r=>pos(r.u)),1-q);
 tekenRules(rulesB,adj,overgang.p<1?q:1);
 ctx.globalAlpha=1;
 /* events */
 const venster=[]; const alle=overgang.p<1?EV:zichtB; const laatsteY={};
 for(const e of alle){
  const va=e.vA, vb=e.vB; if(!va&&!vb) continue;
  const u=(va&&vb)?mix(e.uA,e.uB,q):(vb?e.uB:e.uA);
  const alpha=overgang.p<1?mix(va,vb,q):1; if(alpha<=.01) continue;
  const y=pos(u); const mn=mnVan(u); e.y=y; e.mn=mn; e.alpha=alpha; e.u=u;
  if(y<-40||y>H+40){ e.inVenster=false; continue; }
  const lane=laneOf(e); const x=laneX[lane]!=null?laneX[lane]:G.spineX; e.x=x; const c=kleur(lane);
  const prio=hover===e||toetsFocus===e||actiefE===e;
  const s=mix(G.sMin,G.sMax,mn)*(e.kern?1.3:1)*(prio?1.3:1); e.s=s;
  const markAlpha=alpha*mix(.3,1,mn);
  const dicht=mn<.3&&laatsteY[lane]!=null&&Math.abs(y-laatsteY[lane])<1.5;
  if(!dicht){
   laatsteY[lane]=y;
   /* multi-spoor: a thin reach stroke to each other visible lane with a small triangle in that spoor's colour */
   if(e.sporen.length>1&&mn>.08){ const ra=alpha*smooth(.08,.45,mn); ctx.lineWidth=1;
    e.sporen.forEach(id=>{ if(id===lane) return; const xo=laneX[id]; if(xo==null) return; ctx.globalAlpha=ra*.3; ctx.strokeStyle=INK; ctx.beginPath(); ctx.moveTo(x+(xo>x?s+1:-s-1),Math.round(y)+.5); ctx.lineTo(xo-(xo>x?3:-3),Math.round(y)+.5); ctx.stroke(); ctx.globalAlpha=ra;
     /* the small triangle follows the mark: filled for a kern moment, open for an ordinary one */
     if(e.kern){ ctx.fillStyle=kleur(id); drie(xo,y,2.8); ctx.fill(); } else { drie(xo,y,3.2); ctx.fillStyle=PAPER; ctx.fill(); ctx.strokeStyle=kleur(id); ctx.lineWidth=1; ctx.stroke(); } });
    const nz=e.sporen.filter(id=>laneX[id]!=null).length; // the numeral counts the lanes that are on, like the stripes
    if(nz>=3){ ctx.globalAlpha=ra; ctx.fillStyle=SOFT; ctx.font='600 9.5px Inter'; ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.fillText(String(nz),x+s+2,y-s-1); } }
   /* the mark: a kern moment is a filled triangle, an ordinary moment an open one (paper fill, the spoor's colour as outline) */
   ctx.globalAlpha=markAlpha; drie(x,y,s);
   if(e.kern){ ctx.fillStyle=c; ctx.fill(); }
   else { ctx.fillStyle=PAPER; ctx.fill(); ctx.strokeStyle=c; ctx.lineWidth=s>=5?1.4:1; ctx.stroke(); }
   if(!e.kern&&LICHT.has(lane)&&s>=5){ ctx.globalAlpha=markAlpha*.3; ctx.strokeStyle=INK; ctx.lineWidth=1; ctx.stroke(); }
   /* the person's mark: a quiet ring around the triangle */
   if(mijn(e)&&mn>.05){ ctx.globalAlpha=markAlpha*.85; ctx.strokeStyle=INK; ctx.lineWidth=1.2; ctx.beginPath(); ctx.arc(x,y+s*.1,s+3.5,0,6.283); ctx.stroke(); }
   /* the lesson mark: a small open square at the foot of the triangle */
   if(e.lessen&&mn>.3){ ctx.globalAlpha=alpha*smooth(.3,.6,mn); ctx.strokeStyle=INK; ctx.lineWidth=1; ctx.strokeRect(Math.round(x+s+(mijn(e)?5:2))+.5,Math.round(y+s*.8-4)+.5,4,4); }
   /* the review mark: a quiet check beside the foot, for a moment the reader did something with */
   if(bekeken(e.id)&&mn>.3){ const ox=x+s+(mijn(e)?5:2)+(e.lessen?7:0), oy=y+s*.8; ctx.globalAlpha=alpha*smooth(.3,.6,mn)*.9; ctx.strokeStyle=SOFT; ctx.lineWidth=1.3; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); ctx.moveTo(ox,oy-2.5); ctx.lineTo(ox+2,oy-.5); ctx.lineTo(ox+5.5,oy-5); ctx.stroke(); ctx.lineCap='butt'; ctx.lineJoin='miter'; }
   /* the active event: a soft halo */
   if(actiefE===e){ ctx.globalAlpha=.18; ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,s+8,0,6.283); ctx.fill(); }
  }
  e.inVenster=mn>.1&&alpha>.05;
  if(e.inVenster) venster.push(e);
 }
 ctx.globalAlpha=1;
 /* overview strip */
 tekenStrook(f,uMin,uMax,q);
 /* DOM labels for the window, and then the leaders to the labels that show */
 zetVenster(venster,ruleY,aY);
 for(const e of venster){ if(!(e.lblA>.05)) continue; const side=sideOf(e); const L=side==='l'?G.lblL:G.lblR; let xr=e.x; e.sporen.forEach(id=>{ const xo=laneX[id]; if(xo==null) return; if(side==='l') xr=Math.min(xr,xo); else xr=Math.max(xr,xo); });
  const x1=side==='l'?xr-(xr===e.x?e.s+3:6):xr+(xr===e.x?e.s+3:6); const x2=side==='l'?L.x+L.w+4:L.x-4;
  /* a title nudged off its mark gets an elbow: level from the mark, then a short slant to the title line */
  const ym=Math.round(e.y)+.5, yl=Math.round(e.lblTop+e.kop+G.halfLijn)+.5, xk=x2+(side==='l'?1:-1)*Math.min(22,Math.abs(x2-x1)/3);
  ctx.globalAlpha=e.lblA*((hover===e||toetsFocus===e||actiefE===e)?.75:.35); ctx.strokeStyle=kleur(laneOf(e)); ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x1,ym); if(Math.abs(yl-ym)>1){ ctx.lineTo(xk,ym); ctx.lineTo(x2,yl); } else ctx.lineTo(x2,ym); ctx.stroke(); }
 ctx.globalAlpha=1;
 if(toon) tekenSpoorNamen(toon);
}
/* the names of the sporen of one event, at the head of their lanes: on hover, on keyboard focus and while its detail is open.
   the lane the event stands in comes first and bold; the others follow, each a row lower so neighbouring lanes never collide */
function tekenSpoorNamen(e){
 const lane=laneOf(e); const ids=[lane,...e.sporen.filter(id=>id!==lane&&G.laneX[id]!=null)];
 ctx.textBaseline='middle'; ctx.textAlign='left';
 ids.forEach((id,k)=>{ const x=G.laneX[id]; const titel=SPOOR[id].titel; ctx.font=(k?'500 ':'600 ')+(phone?'10.5px':'11px')+' Inter, system-ui, sans-serif';
  const tw=ctx.measureText(titel).width, bw=tw+14, bh=phone?18:20, y=6+k*(bh+3);
  /* on a phone the box starts right of the year numeral's column, so a numeral near the top stays readable */
  const bx=clamp(x-bw/2, phone?44:2, G.W-bw-2);
  ctx.globalAlpha=.96; ctx.fillStyle=PAPER; ctx.beginPath(); ctx.roundRect(bx,y,bw,bh,5); ctx.fill();
  ctx.globalAlpha=1; ctx.strokeStyle=kleur(id); ctx.lineWidth=1; ctx.beginPath(); ctx.roundRect(bx+.5,y+.5,bw-1,bh-1,5); ctx.stroke();
  /* a short tick from the box down onto the lane hairline; when the lane lies outside the box, an elbow leads to it */
  const tx=clamp(Math.round(x)+.5, bx+4, bx+bw-4);
  ctx.beginPath(); ctx.moveTo(tx,y+bh); ctx.lineTo(tx,y+bh+6); if(Math.abs(tx-x)>1){ ctx.lineTo(Math.round(x)+.5,y+bh+6); ctx.lineTo(Math.round(x)+.5,y+bh+10); } ctx.stroke();
  ctx.fillStyle=tekstKleur(id); ctx.fillText(titel,bx+7,y+bh/2+.5); });
 ctx.globalAlpha=1;
}
/* the strip of all years: where you are, where it is busy; click or drag to jump.
   its scale is event-paced like the field, but every year keeps room for its numeral (13px, 32 on a phone where it stands upright); the room
   is shared between neighbours, so a year stands as near its event-paced place as the run allows. the ticks, the marks, the frame and a
   click all use this one scale, so a numeral always stands at its own tick and the frame beside the year it reads */
let strookLabs=[], strookPts=[];
function strookInterp(p,i,o,v){ if(!p.length) return 0; if(v<=p[0][i]) return p[0][o]; const n=p.length-1; if(v>=p[n][i]) return p[n][o]; let a=0,b=n; while(b-a>1){ const m=(a+b)>>1; if(p[m][i]<=v) a=m; else b=m; } const t=(v-p[a][i])/Math.max(1e-9,p[b][i]-p[a][i]); return p[a][o]+(p[b][o]-p[a][o])*t; }
const strookY=u=>strookInterp(strookPts,0,1,u), strookU=y=>strookInterp(strookPts,1,0,y);
function tekenStrook(f,uMin,uMax,q){
 const x0=G.strookX, w=G.strookW, y0=G.strookY0, y1=G.strookY1, h=y1-y0;
 const lin=u=>y0+(u-uMin)/(uMax-uMin)*h;
 const minL=phone?32:13; const lo=y0, hi=y1-(phone?30:12);
 // passen niet alle jaartallen (op de telefoon, of bij een moment ver vóór de rest), dan alleen jaren met momenten, en zo nodig om de zoveel
 let bron=rulesB; const plek=Math.floor((hi-lo)/minL)+1;
 if(bron.length>plek){ const met=new Set(zichtB.map(e=>e.jaar)); bron=bron.filter(r=>met.has(r.jaar)); }
 if(bron.length>plek){ const st=Math.ceil(bron.length/plek); bron=bron.filter((r,k)=>k%st===0||k===bron.length-1); }
 const labs=bron.map(r=>({jaar:r.jaar,u:r.u,y:lin(r.u),ly:lin(r.u)}));
 for(let it=0;it<60&&labs.length;it++){ let moved=false;
  for(let k=1;k<labs.length;k++){ const d=labs[k].ly-labs[k-1].ly; if(d<minL-.01){ const s=(minL-d)/2; labs[k-1].ly-=s; labs[k].ly+=s; moved=true; } }
  if(labs[0].ly<lo){ labs[0].ly=lo; moved=true; } if(labs[labs.length-1].ly>hi){ labs[labs.length-1].ly=hi; moved=true; }
  if(!moved) break; }
 let vorige=lo-minL; labs.forEach(l=>{ l.ly=Math.max(l.ly,vorige+minL); vorige=l.ly; });
 let grens=hi; for(let k=labs.length-1;k>=0;k--){ labs[k].ly=Math.min(labs[k].ly,grens); grens=labs[k].ly-minL; }
 strookLabs=labs;
 const pts=[]; if(labs.length){ if(uMin<labs[0].u) pts.push([uMin,Math.min(y0,labs[0].ly)]); labs.forEach(l=>pts.push([l.u,l.ly])); if(uMax>labs[labs.length-1].u) pts.push([uMax,y1]); } else pts.push([uMin,y0],[uMax,y1]);
 strookPts=pts; const naarS=strookY;
 ctx.globalAlpha=.45; ctx.fillStyle=ZAND; ctx.fillRect(x0,y0,w,h); ctx.globalAlpha=1; ctx.strokeStyle=RAND; ctx.lineWidth=1; ctx.strokeRect(x0+.5,y0+.5,w-1,h-1);
 const kol=(w-G.strookJ)/5, xt=x0+G.strookJ; const alle=overgang.p<1?EV:zichtB;
 for(const e of alle){ if(!e.vA&&!e.vB) continue; const a=overgang.p<1?mix(e.vA,e.vB,q):1; if(a<.02) continue; const fi=FAMILIES.indexOf(FAM_OF[laneOf(e)]); const ys=naarS(e.u);
  ctx.globalAlpha=a*(mijn(e)?.95:.5); ctx.fillStyle=famKleur(FAMILIES[fi]); ctx.fillRect(xt+fi*kol+.5,ys-.5,Math.max(1,kol-1),1); }
 ctx.globalAlpha=1;
 /* the numerals are 11px and every year gets one, on its own tick */
 ctx.font='500 11px Inter'; ctx.fillStyle=SOFT; ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.lineWidth=1;
 labs.forEach(l=>{ const ys=l.ly; ctx.globalAlpha=.9; ctx.strokeStyle=RAND; ctx.beginPath(); ctx.moveTo(x0,Math.round(ys)+.5); ctx.lineTo(x0+w,Math.round(ys)+.5); ctx.stroke(); ctx.globalAlpha=1;
  if(phone){ ctx.save(); ctx.translate(x0+2,ys+3); ctx.rotate(Math.PI/2); ctx.fillText(String(l.jaar),0,0); ctx.restore(); } else ctx.fillText(String(l.jaar),x0+4,ys+11); });
 let bovenU, onderU;
 if(modusB.open){ bovenU=uMinB+(rel()-yTopVan(modusB))/modusB.m; onderU=bovenU+G.H/modusB.m; } else { bovenU=f-(boven.P+boven.W); onderU=f+(onder.P+onder.W); }
 const ya=clamp(naarS(bovenU),y0,y1), yb=clamp(naarS(onderU),y0,y1);
 ctx.globalAlpha=.05; ctx.fillStyle=NAVY; ctx.fillRect(x0-2,ya,w+4,Math.max(4,yb-ya));
 ctx.globalAlpha=1; ctx.strokeStyle=NAVY; ctx.lineWidth=1.2; ctx.strokeRect(x0-2+.5,ya+.5,w+4-1,Math.max(4,yb-ya)-1);
 const yf=clamp(naarS(f),y0,y1); ctx.fillStyle=NAVY; ctx.beginPath(); if(phone){ ctx.moveTo(x0+w+6,yf-3.5); ctx.lineTo(x0+w+1,yf); ctx.lineTo(x0+w+6,yf+3.5); } else { ctx.moveTo(x0+w+1,yf-3.5); ctx.lineTo(x0+w+6,yf); ctx.lineTo(x0+w+1,yf+3.5); } ctx.closePath(); ctx.fill();
 ctx.lineWidth=1;
 const jr=jaarBij(f); if(jr!==+strook.getAttribute('aria-valuenow')){ strook.setAttribute('aria-valuenow',jr); strook.setAttribute('aria-valuetext','je leest in '+jr); }
}
function jaarBij(u){ let j=rulesB.length?rulesB[0].jaar:JAAR_MIN; rulesB.forEach(r=>{ if(r.u<=u) j=r.jaar; }); return j; }

/* ---------- labels and the DOM window ---------- */
function mk(tag,cls,tekst){ const n=document.createElement(tag); n.className=cls; if(tekst!=null) n.textContent=tekst; return n; }
const IKSVG=`<svg class="mk-ik" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="#23201C" stroke-width="1.3"/><polygon points="6,3.2 8.6,7.6 3.4,7.6" fill="#FBFAF8" stroke="#6D6459" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
const LESSVG=`<svg class="mk-les" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><rect x="1.5" y="1.5" width="7" height="7" fill="none" stroke="#23201C" stroke-width="1.2"/></svg>`;
const OKSVG=`<svg class="mk-ok" width="11" height="11" viewBox="0 0 11 11" aria-hidden="true"><path d="M1.6 5.9 4.3 8.5 9.5 2.6" fill="none" stroke="#6D6459" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ariaVan=e=>e.titel+', '+wanneer(e)+', '+e.sporen.map(id=>SPOOR[id].titel).join(' en ')+(e.kern?', kernmoment':'')+(e.misser?', misser':'')+(mijn(e)?', jij was erbij':'')+(e.lessen?', '+mv(e.lessen,'les'):'')+(bekeken(e.id)?', nagekeken':'');
/* the kicker (date, the spoor in its colour, misser and the quiet marks as small pills), then the title */
const pil=(cls,html,titel)=>{ const p=mk('span','pil'+(cls?' '+cls:'')); p.innerHTML=html; if(titel) p.title=titel; return p; };
function vulLabel(lbl,e){
 lbl.textContent='';
 const k=mk('span','kick'); k.append(mk('span','d',wanneer(e)));
 const ln=laneOf(e); if(SPOOR[ln]) k.append(mk('span','sp',(KORT[ln]||SPOOR[ln].titel)+(e.sporen.length>1?' +'+(e.sporen.length-1):'')));
 if(e.misser) k.append(pil('m','misser'));
 if(mijn(e)) k.append(pil('',IKSVG,'jij was erbij'));
 if(e.lessen) k.append(pil('',LESSVG+e.lessen,mv(e.lessen,'les')));
 if(bekeken(e.id)) k.append(pil('',OKSVG,'nagekeken'));
 lbl.append(k,mk('span','t',e.titel.trim()));
}
const aanwezig=new Set(); let huidig=null, wilFocus=null;
function maakNode(e){
 const b=document.createElement('button'); b.className='ev'+(e.kern?' kern':''); b.type='button'; b.dataset.id=e.id; b.style.setProperty('--c',kleur(laneOf(e))); b.style.setProperty('--ct',tekstKleur(laneOf(e)));
 b.setAttribute('aria-label',ariaVan(e));
 const hit=mk('span','hit'); const lbl=mk('span','lbl'); vulLabel(lbl,e);
 b.append(hit,lbl);
 b.addEventListener('click',()=>openDetail(e,b));
 b.addEventListener('pointerenter',()=>{ hover=e; wek(); }); b.addEventListener('pointerleave',()=>{ if(hover===e) hover=null; wek(); });
 b.addEventListener('focus',()=>{ toetsFocus=e; huidig=e; if(b.matches(':focus-visible')) volgFocus(e); wek(); });
 b.addEventListener('blur',()=>{ if(toetsFocus===e) toetsFocus=null; wek(); });
 e.node=b; e.hit=hit; e.lbl=lbl; return b;
}
function volgFocus(e){ if(modusB.open){ if(e.y<40||e.y>G.H-80) scrollNaarU(e.uB,false); } else if(Math.abs(e.uB-focus)>G.PB*.6) scrollNaarU(e.uB,false); }
function zetVenster(venster,ruleY,aY){
 const nieuw=new Set(venster);
 for(const e of aanwezig) if(!nieuw.has(e)){ if(e.node&&document.activeElement!==e.node){ e.node.remove(); aanwezig.delete(e); e.lblA=0; e.lbl._a=-1; } }
 /* no slots, no ranking, no memory of the last frame and nothing from hover or focus: a title's opacity and place follow from where its mark
    stands, so a title cannot blink while the page scrolls or the pointer moves. it fades only in the edge bands (where the lens folds time away);
    in the reading area every title shows, and where two would touch they are pushed apart (least squares weighted by opacity, so a fading edge title gives way and a title coming in moves nothing) and an
    elbow leads from the mark to its title */
 const H=G.H, E0=modusB.open?0:H*.025, E1=modusB.open?Math.min(28,H*.05):H*.13;
 for(const e of venster){ e.lblA=e.alpha*smooth(E0,E1,e.y)*smooth(E0,E1,H-e.y)*smooth(.35,.8,e.mn); }
 for(const e of venster) e.lblTop=e.y-e.kop-G.halfLijn;
 for(const side of ['l','r']){ const rij=venster.filter(e=>e.lblA>0&&sideOf(e)===side).sort((a,b)=>a.y-b.y||a.uB-b.uB); const n=rij.length; if(!n) continue;
  const S=new Float64Array(n), c=new Float64Array(n), w=new Float64Array(n); let som=0;
  rij.forEach((e,i)=>{ S[i]=som; c[i]=e.y-e.kop-G.halfLijn-som; w[i]=1e-4+e.lblA*e.lblA; som+=e.h+3; });
  /* pool adjacent violators: the non-decreasing fit of c, weighted */
  const bv=[], bw=[], bn=[]; for(let i=0;i<n;i++){ let v=c[i], ww=w[i], k=1; while(bv.length&&bv[bv.length-1]>v){ const pv=bv.pop(), pw=bw.pop(), pk=bn.pop(); v=(v*ww+pv*pw)/(ww+pw); ww+=pw; k+=pk; } bv.push(v); bw.push(ww); bn.push(k); }
  let i=0; bv.forEach((v,b)=>{ for(let j=0;j<bn[b];j++,i++) rij[i].lblTop=v+S[i]; });
  /* open: the fit may not push the first titles above the top of the content (which scrolls with the page); they move down instead, as far as needed */
  if(modusB.open){ const e0=rij[0]; let vloer=4+e0.y-yTopVan(modusB)-(e0.uB-modusB.uMin)*modusB.m; rij.forEach(e=>{ if(e.lblTop<vloer) e.lblTop=vloer; vloer=e.lblTop+e.h+3; }); }
 }
 /* roving tabindex: one tab stop, the focused event or the readable label nearest the reading line */
 if(toetsFocus&&nieuw.has(toetsFocus)) huidig=toetsFocus;
 else if(!huidig||!nieuw.has(huidig)||huidig.lblA<.6){ let best=null, bd=1e9; for(const e of venster) if(e.lblA>=.6){ const d=modusB.open?(e.y<0?1e9:e.y):Math.abs(e.y-aY); if(d<bd){ bd=d; best=e; } } huidig=best; }
 const lw=laag.clientWidth;
 for(const e of venster){
  const n=e.node||maakNode(e); if(!aanwezig.has(e)){ laag.appendChild(n); aanwezig.add(e); }
  n.style.transform=`translate3d(0,${e.y.toFixed(2)}px,0)`; e.hit.style.transform=`translate3d(${e.x.toFixed(2)}px,0,0)`;
  e.hit.style.opacity=e.alpha<.5?0:1; e.hit.style.pointerEvents=e.alpha<.5?'none':'';
  const side=sideOf(e); const L=side==='l'?G.lblL:G.lblR;
  if(e.lbl._side!==side||e.lbl._w!==L.w||e.lbl._lw!==lw){ e.lbl._side=side; e.lbl._w=L.w; e.lbl._lw=lw; e.lbl.className='lbl '+side; e.lbl.style.maxWidth=L.w+'px';
   if(side==='l'){ e.lbl.style.left='auto'; e.lbl.style.right=(lw-L.x-L.w)+'px'; } else { e.lbl.style.right='auto'; e.lbl.style.left=L.x+'px'; } }
  e.lbl.style.transform=`translate3d(0,${(e.lblTop-e.y).toFixed(2)}px,0)`;
  const la=e.lblA; if(e.lbl._a!==la){ e.lbl.style.opacity=la.toFixed(3); e.lbl._a=la; e.lbl.classList.toggle('stil',la<.6); }
  n.classList.toggle('actief',actiefE===e);
  n.tabIndex=e===huidig?0:-1;
 }
 if(wilFocus&&wilFocus.node&&aanwezig.has(wilFocus)){ const w=wilFocus; wilFocus=null; w.node.focus({preventScroll:true}); }
}
/* keyboard: the arrows walk the visible events in date order and the lens follows; Tab leaves the field, so the page keeps a handful of tab stops */
function gaNaarEvent(e){ if(e.node&&aanwezig.has(e)) e.node.focus({preventScroll:true}); else { wilFocus=e; scrollNaarU(e.uB,false); } }
laag.addEventListener('keydown',ev=>{
 const n=ev.target.closest?ev.target.closest('.ev'):null; if(!n) return; const e=EV_ID[n.dataset.id]; const N=zichtB.length; if(!N) return;
 let i=zichtB.indexOf(e); if(i<0){ let k=zichtB.findIndex(x=>x.dag>=e.dag); if(k<0) k=N-1; i=k; }
 let j=null;
 switch(ev.key){ case 'ArrowDown': case 'ArrowRight': j=Math.min(N-1,i+1); break; case 'ArrowUp': case 'ArrowLeft': j=Math.max(0,i-1); break; case 'PageDown': j=Math.min(N-1,i+10); break; case 'PageUp': j=Math.max(0,i-10); break; case 'Home': j=0; break; case 'End': j=N-1; break;
  case 'Enter': case ' ': ev.preventDefault(); openDetail(e,n); return;
  case 'Escape': if(dp.classList.contains('open')) return; ev.preventDefault(); $('#filter-aanpassen').focus(); return; default: return; }
 ev.preventDefault(); gaNaarEvent(zichtB[j]);
});
function resetNodes(){ laag.textContent=''; aanwezig.clear(); meetEl.textContent=''; meetKey=''; EV.forEach(e=>{ e.node=null; e.meetLbl=null; }); huidig=null; }

/* ---------- filter application with a flowing transition; the reader keeps his place in time ---------- */
function pasToe(eerste){
 EV.forEach(e=>{ e.vA=e.vB; e.uA=e.uB; });
 rulesA=rulesB; uMinA=uMinB; uMaxA=uMaxB; zichtA=zichtB; modusA={...modusB,scrollVast:rel()};
 const oudeFocus=focus;
 /* the anchor is the moment the reader was at. across a run of filter changes without reading in between (Alle, Kern, Alle) the first
    anchor is kept, so the round trip lands where it started instead of on the nearest kern moment */
 let anker=null, off=0;
 if(ankerOrig&&!gelezen){ anker=ankerOrig.e; off=ankerOrig.off; }
 else { let best=1e18; zichtA.forEach(e=>{ const d=Math.abs(e.uA-oudeFocus); if(d<best){ best=d; anker=e; } }); off=anker?anker.uA-oudeFocus:0; ankerOrig=anker?{e:anker,off}:null; }
 gelezen=false; filterT=performance.now();
 Object.assign(G,geometry()); meetLabels();
 neemSchaal(bouwSchaal());
 EV.forEach(e=>{ e.vB=0; }); zichtB.forEach(e=>{ e.vB=1; });
 zetRuimte(); laneGradients=null;
 podium.classList.toggle('open',modusB.open);
 leegEl.hidden=zichtB.length>0;
 if(!eerste){
  let nieuweFocus;
  if(anker&&anker.vB) nieuweFocus=anker.uB-off;
  else { const dag=anker?anker.dag:0; let dicht=null, b2=1e18; zichtB.forEach(e=>{ const d=Math.abs(e.dag-dag); if(d<b2){ b2=d; dicht=e; } }); nieuweFocus=dicht?dicht.uB:uMinB; }
  focusA=oudeFocus; focus=clamp(nieuweFocus,uMinB,uMaxB);
  if(view==='tl') scrollTo(0,secTop()+scrollTopVoorU(focus));
  if(modusB.open) focus=focusDoel();
  if(RM){ podium.style.transition='opacity 120ms linear'; podium.style.opacity=0; setTimeout(()=>{ overgang={p:1,t0:0}; teken(); podium.style.opacity=''; podium.style.transition=''; },130); }
  else overgang={p:0,t0:performance.now()};
 }
 huidig=null; zetKoppen(); zetTeller(); zetLijst(); wek();
 if(actiefE&&!zichtB.includes(actiefE)) closeDetail();
}
/* the active filter, always in view under the bar: one chip per dimension that is narrowed, each with its own ×, and the way back to Mijn momenten
   (or to everything); so a moment that is hidden is always hidden for a reason the reader can see and undo */
function zetChips(){
 const c=$('#filterchips'); if(!c) return; const naam=state.ik?naamVan(state.ik):''; const d=[];
 const chip=(tekst,wis,uitleg)=>`<span class="fchip${wis?'':' vast'}">${tekst}${wis?`<button type="button" data-wis="${wis}" aria-label="${esc(uitleg)}">×</button>`:''}</span>`;
 if(state.ik&&!state.alleenIk) d.push(chip(`<span class="ikring" aria-hidden="true"></span>${esc(naam)}<span class="lang"> gemarkeerd</span>`,state.ik!==EIGENAAR&&EIGENAAR?'ik':'',EIGENAAR?'Terug naar '+naamVan(EIGENAAR):''));
 if(state.ik&&state.alleenIk) d.push(chip(`<span class="ikring" aria-hidden="true"></span><span class="lang">alleen waar </span>${esc(naam)}<span class="lang"> bij was</span>`,'alleen','Ook de momenten zonder '+naam));
 if(!state.ik&&EIGENAAR) d.push(chip('niemand gemarkeerd','ik','Terug naar '+naamVan(EIGENAAR)));
 if(KB_IDS) d.push(chip(`<span class="lang">alleen de momenten </span>${KB_WIE?'van '+esc(KB_WIE):'uit je keuze'}`,'kbids','Alle momenten van de kennisbank'));
 if(state.level!=='alle') d.push(chip(esc(lvl().label.toLowerCase()),'level','Alle gebeurtenissen, niet alleen '+lvl().label.toLowerCase()));
 if(state.van!==JAAR_MIN||state.tot!==JAAR_MAX) d.push(chip(state.van===state.tot?String(state.van):state.van+'–'+state.tot,'jaren','Alle jaren'));
 if(vernauwd()){ const delen=sporenDelen(); const top=delen.slice(0,3).map(x=>esc(x.naam)).join(', '); d.push(chip(delen.length>3?`${top} <span class="lang">en </span>+${delen.length-3}`:top,'sporen','Alle sporen')); }
 let knop='';
 if(EIGENAAR&&!isFilter('mijn')) knop+=`<button class="fpreset" type="button" data-preset="mijn">Mijn<span class="lang"> momenten</span></button>`;
 if(!isFilter('alles')) knop+=`<button class="fpreset" type="button" data-preset="alles">${EIGENAAR?'Alles<span class="lang"> tonen</span>':'Wis filters'}</button>`;
 c.innerHTML=`<span class="lab">Filter:</span>`+(d.length?d.join(''):chip('alles','',''))+knop;
}
$('#filterchips').addEventListener('click',ev=>{ const b=ev.target.closest('button'); if(!b) return;
 const w=b.dataset.wis, p=b.dataset.preset;
 if(p) zetFilter(FILTERS[p]());
 else if(w==='ik') zetFilter({ik:EIGENAAR}); else if(w==='alleen') zetFilter({alleenIk:false}); else if(w==='level') zetFilter({level:'alle'});
 else if(w==='kbids'){ KB_IDS=null; zetFilter({}); }
 else if(w==='jaren') zetFilter({van:JAAR_MIN,tot:JAAR_MAX}); else if(w==='sporen') zetFilter({sporen:LANE_ORDER});
 const v=$('#filterchips button'); if(v) v.focus({preventScroll:true}); else $('#filter-aanpassen').focus({preventScroll:true}); });
function zetTeller(){
 const n=zichtB.length, k=state.sporen.size;
 const delen=[`<b>${n}</b> ${n===1?'gebeurtenis':'gebeurtenissen'}`,`${k} ${k===1?'spoor':'sporen'}`]; // the filter itself stands in the chips under the bar
 $('#tlmeta').innerHTML=delen.join(' · ');
 $('#tab-tl-n').textContent=n; $('#pf-tel').innerHTML=`<b>${n}</b> ${n===1?'gebeurtenis':'gebeurtenissen'} in je tijdlijn`;
 zetVoortgang();
}
/* off-screen list per year for screen readers */
function zetLijst(){
 let html='', j=null;
 zichtB.forEach(e=>{ if(e.jaar!==j){ if(j!==null) html+='</ol>'; j=e.jaar; html+=`<h2>${j}</h2><ol>`; } html+=`<li>${esc(e.titel)}, ${esc(wanneer(e))}, ${e.sporen.map(id=>esc(SPOOR[id].titel)).join(' en ')}${e.kern?', kernmoment':''}${e.misser?', misser':''}${mijn(e)?', jij was erbij':''}${bekeken(e.id)?', nagekeken':''}</li>`; });
 if(j!==null) html+='</ol>'; $('#lijst').innerHTML=html||'<p>Geen gebeurtenissen gekozen.</p>';
}
/* the strip: click or drag to jump, through the strip's own scale; the arrows step through the years. a click on a year numeral (in the strip's
   own left column) goes to the start of that year */
let sleep=false;
function strookNaar(ev,klik){ const r=strook.getBoundingClientRect(); const cy=ev.clientY-r.top+G.strookY0-4;
 if(klik){ const cx=ev.clientX-r.left-5; const opLabel=cx<G.strookJ;
  if(opLabel){ const l=strookLabs.find(l=>cy>=l.ly&&cy<=l.ly+(phone?30:12)); if(l){ naarJaar(l.jaar); return; } } }
 scrollNaarU(clamp(strookU(cy),uMinB,uMaxB),false); }
strook.addEventListener('pointerdown',ev=>{ sleep=true; strook.setPointerCapture(ev.pointerId); strookNaar(ev,true); });
strook.addEventListener('pointermove',ev=>{ if(sleep) strookNaar(ev); });
strook.addEventListener('pointerup',()=>sleep=false); strook.addEventListener('pointercancel',()=>sleep=false);
strook.addEventListener('keydown',ev=>{ if(!rulesB.length) return; const j=jaarBij(focus); let i=rulesB.findIndex(r=>r.jaar===j); let t=null;
 if(ev.key==='End'){ ev.preventDefault(); scrollNaarU(uMaxB,false); return; } // the end of the last year, not its start
 if(ev.key==='ArrowDown'||ev.key==='ArrowRight'){ if(i>=rulesB.length-1){ ev.preventDefault(); return; } t=i+1; } else if(ev.key==='ArrowUp'||ev.key==='ArrowLeft') t=Math.max(0,i-1); else if(ev.key==='Home') t=0; if(t===null) return;
 ev.preventDefault(); scrollNaarU(rulesB[t].u+8,false); });
function naarJaar(j){ const r=rulesB.find(x=>x.jaar===j)||rulesB[rulesB.length-1]; if(r) scrollNaarU(r.u+8,true); }

/* ---------- loop ---------- */
let actiefLoop=false;
function wek(){ if(!gestart||tl.hidden) return; if(!actiefLoop){ actiefLoop=true; requestAnimationFrame(tik); } }
function tik(ts){
 let bezig=false; const doel=focusDoel();
 if(Math.abs(doel-focus)>.02){ focus=(RM||modusB.open)?doel:focus+(doel-focus)*.25; if(Math.abs(doel-focus)<.02) focus=doel; bezig=true; }
 if(overgang.p<1){ overgang.p=Math.min(1,(ts-overgang.t0)/420); bezig=true; }
 teken();
 if(bezig) requestAnimationFrame(tik); else actiefLoop=false;
}
addEventListener('scroll',wek,{passive:true});
addEventListener('scroll',()=>{ if(performance.now()-filterT>700) gelezen=true; },{passive:true});
function zetBalkH(){ document.documentElement.style.setProperty('--balk-h',balkH()+(KB_MODE?kbH():0)+'px'); }
/* a re-layout keeps the reader at the same moment; it never scrolls during the handover glide (the camera owns the scroll then) or when the caller asks for quiet */
function herschik(opts={}){ if(!gestart) return; const u=focus; zetBalkH(); if(meetGeometrie()) resetNodes(); meetLabels(); neemSchaal(bouwSchaal()); zetKoppen(); modusA={...modusB}; rulesA=rulesB; zetRuimte(); podium.classList.toggle('open',modusB.open); if(view==='tl'&&opts.scroll!==false&&!seqActive) scrollNaarU(u,true); teken(); }
if('ResizeObserver' in window){ let bh=0, rzb; new ResizeObserver(()=>{ const h=balkH(); if(h!==bh){ bh=h; zetBalkH(); clearTimeout(rzb); rzb=setTimeout(()=>{ const vers=performance.now()-viewT<500; herschik({scroll:!vers}); if(vers&&view==='tl') plaatsTl(); },60); } /* a tab switch changes the bar's height; the place it set is set again after the relayout */ }).observe(balk); }

// ---------- the three views: the timeline, the lessons and the open questions ----------
const VIEWS=['tl','vr','les'], TAB={tl:'#tab-tl',les:'#tab-les',vr:'#tab-vr'};
/* each tab keeps its own place. the timeline keeps it as the moment it was reading (tlU), because the loop keeps steering focus from the
   page scroll while another tab is shown, and the timeline's height depends on the filter */
let view='tl'; const viewScroll={tl:0,les:0,vr:0}; let tlU=null, tlF=null, viewT=-1e9;
/* back on the timeline: with the same filter the exact pixel place, with a changed filter the same moment */
function plaatsTl(){ if(tlU==null) return; if(tlF===filterJson(state)){ scrollTo(0,secTop()+viewScroll.tl); focus=focusDoel(); } else scrollNaarU(tlU,true); }
function zetView(v,opts={}){
 if(v===view&&!opts.force) return;
 viewT=performance.now(); viewScroll[view]=scrollY-secTop(); if(view==='tl'&&gestart){ tlU=focusDoel(); tlF=filterJson(state); }
 view=v; const isTl=v==='tl';
 podium.style.display=isTl?'':'none'; ruimte.style.display=isTl?'':'none'; $('#algemeen-kaart').hidden=!isTl; if(isTl) groei($('#algemeen')); $('#lessen').hidden=v!=='les'; $('#vragen').hidden=v!=='vr'; $('#lijst').hidden=!isTl;
 VIEWS.forEach(k=>{ const t=$(TAB[k]); t.setAttribute('aria-selected',String(k===v)); t.tabIndex=k===v?0:-1; });
 $('#legendaknop').style.display=isTl?'':'none'; $('#bocht').style.display=isTl?'':'none'; // the bend from the picture into the spine belongs to the timeline tab; under the lessons and the questions it would run through the headings
 $('#rij2').classList.toggle('zonder',!isTl); // the other tabs keep the bar, minus the lane heads
 if(v==='les') renderLessen(); else if(v==='vr') renderVragen(); else zetVoortgang();
 if(!opts.stil) scrollTo({top:secTop()+Math.max(0,viewScroll[v]),behavior:'auto'});
 if(isTl){ if(opts.stil) viewT=-1e9; herschik({scroll:false}); if(!opts.stil) plaatsTl(); wek(); }

}
/* with a way back pending, the Tijdlijn tab itself also lands on that moment */
VIEWS.forEach(k=>{ $(TAB[k]).onclick=()=>{ if(k==='tl'&&terugPunt) terugNaarTl(); else zetView(k); }; });
$('.wissel').addEventListener('keydown',ev=>{ if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ ev.preventDefault(); const i=VIEWS.indexOf(view); const t=VIEWS[(i+(ev.key==='ArrowRight'?1:VIEWS.length-1))%VIEWS.length]; zetView(t); $(TAB[t]).focus(); } });

// ---------- whose moments: the interviewees in one plain drop-down, in the intro and in the filter pop-up (the reader was resolved above the review store) ----------
// only the people with moments in the archive become options; the rest is one quiet count, so no first name appears twice
const PERSONEN=DATA.personen.filter(x=>x.act);
const NOG_NIET=DATA.personen.filter(x=>!x.act).length;
const telWie=act=>EV.filter(e=>bijE(e,act)).length;
// one option reads "Voornaam, rol (N)"; the count is the moments within the current choice of sporen, detail and years
const optieTekst=(p,n)=>`${p.naam}, ${p.rol||'geïnterviewd'} (${n})`;
function maakWie(root){
 root.innerHTML='';
 const niemand=document.createElement('option'); niemand.value=''; niemand.textContent='Niemand in het bijzonder'; root.appendChild(niemand);
 PERSONEN.forEach(p=>{ const o=document.createElement('option'); o.value=p.act; o.textContent=optieTekst(p,telWie(p.act)); root.appendChild(o); });
 root.value=state.ik||'';
 /* Niemand switches the person off and with it the "alleen waar ik bij was" switch; the same choice again changes nothing */
 root.onchange=()=>{ const v=root.value; if(v===(state.ik||'')) return; zetFilter({ik:v||null}); };
}
maakWie($('#wie')); maakWie($('#pf-wie'));
if(NOG_NIET){ const r=$('#wie-rest'); r.hidden=false; r.textContent=NOG_NIET===1?'Eén geïnterviewde staat nog niet in het archief; de naam komt erbij zodra de momenten er zijn.':`${telwoord(NOG_NIET).replace(/^./,c=>c.toUpperCase())} geïnterviewden staan nog niet in het archief; hun namen komen erbij zodra hun momenten er zijn.`; }
// the count on a name chip is the same in the intro and in the pop-up: the moments within the current choice of sporen, detail and years
function zetWie(){
 const lv=lvl(); const basis=EV.filter(e=>lv.test(e)&&inPeriode(e)&&e.sporen.some(s=>state.sporen.has(s)));
 document.querySelectorAll('.wie-select').forEach(s=>{ [...s.options].forEach(o=>{ if(o.value) o.textContent=optieTekst(PERS[o.value],basis.filter(e=>bijE(e,o.value)).length); }); s.value=state.ik||''; });
 const n=state.ik?basis.filter(e=>bijE(e,state.ik)).length:0; const naam=state.ik?naamVan(state.ik):''; const tot=state.ik?telWie(state.ik):0;
 $('#wie-tel').textContent=state.ik?`${naam} staat bij ${mv(n)} binnen je huidige keuze${tot!==n?` (${tot} in het hele archief)`:''}.`:'Kies je naam, of ga door zonder.';
 $('#hint2').textContent=state.ik?`${naam} · ${mv(n)}${state.alleenIk?', alleen die':''}`:'niemand gekozen';
 $('#s-wie').innerHTML=state.ik?`<b>${esc(naam)}</b><small>${esc(PERS[state.ik].rol)} · ${mv(n)} met een stil teken${state.alleenIk?', alleen die':''}</small>`:`<b>Niemand</b><small>geen teken in de tijdlijn</small>`;
 ['#pf-alleen','#wie-alleen'].forEach(s=>{ const al=$(s); al.disabled=!state.ik; al.setAttribute('aria-pressed',String(!!state.alleenIk)); al.classList.toggle('uit',!state.ik); });
 const li=$('#les-ik'); li.hidden=!state.ik; li.setAttribute('aria-pressed',String(!!state.alleenIk)); if(state.ik){ li.querySelector('span:last-child').textContent=`alleen waar ${naam} bij was`; }
 document.title=state.ik?`Tijdlijn voor ${naam} · Slim Strandnet`:'Tijdlijn · Slim Strandnet';
}
$('#pf-alleen').onclick=$('#wie-alleen').onclick=$('#les-ik').onclick=()=>{ if(state.ik) zetFilter({alleenIk:!state.alleenIk}); };

// ---------- the filter pop-up: the same choices as the intro, in compact form; it applies in place ----------
const pf=$('#popup-filter'), pl=$('#popup-legenda');
LEVELS.forEach(l=>{ const b=document.createElement('button'); b.type='button'; b.className='chip'; b.dataset.level=l.id; b.innerHTML=`${esc(l.label)} <span class="n"></span>`; b.onclick=()=>zetFilter({level:l.id}); $('#pf-levels').appendChild(b); });
const radioLevels=radioGroep($('#pf-levels'));
maakKiezer($('#pf-kiezer'),false);
maakSchuif($('#schuif-3'), $('#periode-tekst-3'));
function zetPopup(){
 radioLevels.zet(b=>b.dataset.level===state.level);
 pf.querySelectorAll('[data-level]').forEach(b=>{ const l=LEVELS.find(x=>x.id===b.dataset.level); b.querySelector('.n').textContent=EV.filter(e=>(!KB_PUBLIEK||e.publiek)&&(!KB_IDS||KB_IDS.has(e.id))&&l.test(e)&&inPeriode(e)&&e.sporen.some(s=>state.sporen.has(s))&&(!state.alleenIk||!state.ik||bijE(e,state.ik))).length; });
}
/* one pop-up at a time. opening moves the focus in, Tab and Shift+Tab stay inside, Escape (below) closes and returns the focus to the button that opened it;
   every button that can open the same pop-up gets its aria-expanded reset on close */
let popOpen=null, popOpener=null;
const FOCUSBAAR='button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
function popup(el,knop,open){
 if(open&&popOpen&&popOpen!==el) popup(popOpen,popOpener,false);
 el.hidden=!open; if(knop) knop.setAttribute('aria-expanded',String(open));
 if(open){ popOpen=el; popOpener=knop; el.scrollTop=0; setTimeout(()=>{ const f=el.querySelector('button:not([data-sluit]),input,textarea'); if(f) f.focus({preventScroll:true}); },30); }
 else { if(popOpen===el){ popOpen=null; } document.querySelectorAll(`[aria-controls="${el.id}"]`).forEach(b=>b.setAttribute('aria-expanded','false')); if(knop&&document.activeElement&&el.contains(document.activeElement)) knop.focus({preventScroll:true}); }
}
document.querySelectorAll('.popup').forEach(p=>p.addEventListener('keydown',ev=>{ if(ev.key!=='Tab') return; const fs=[...p.querySelectorAll(FOCUSBAAR)].filter(f=>f.offsetParent!==null); if(!fs.length) return;
 const i=fs.indexOf(document.activeElement); if(ev.shiftKey&&(i<=0)){ ev.preventDefault(); fs[fs.length-1].focus(); } else if(!ev.shiftKey&&(i===fs.length-1||i<0)){ ev.preventDefault(); fs[0].focus(); } }));
const pd=$('#popup-download'), pn=$('#popup-nieuw');
$('#filter-aanpassen').onclick=()=>popup(pf,$('#filter-aanpassen'),pf.hidden);
$('#legendaknop').onclick=()=>popup(pl,$('#legendaknop'),pl.hidden);
$('#uitklap-legenda').onclick=()=>popup(pl,$('#uitklap-legenda'),pl.hidden);
// the download menu opens under the button that asked for it (the bar, the last intro card, the questions tab); a format closes it and saves the file
/* a menu outside the bar is measured first and then placed under its button; when that does not fit, above it; when neither fits, at the top with a height that fits the screen */
function plaatsMenu(p,k,breed){
 const r=k.getBoundingClientRect(); p.style.setProperty('--menu-x',Math.max(24,Math.min(r.left,docW()-breed))+'px');
 if(balk.contains(k)){ p.style.setProperty('--menu-y','calc(var(--balk-h,53px) + 8px)'); p.style.maxHeight=''; return; }
 const was=p.hidden; p.hidden=false; const h=p.offsetHeight; p.hidden=was;
 let y; if(r.bottom+8+h<=innerHeight-8) y=r.bottom+8; else if(r.top-8-h>=8) y=r.top-8-h; else y=8;
 p.style.setProperty('--menu-y',y+'px'); p.style.maxHeight=innerWidth<=760?'':(innerHeight-y-8)+'px';
}
function openDownload(k){ if(pd.hidden){ pd.classList.remove('klaar'); $('#pd-klaar').hidden=true; plaatsMenu(pd,k,364); } popup(pd,k,pd.hidden); }
['#downloadknop','#downloadknop-intro','#downloadknop-vr'].forEach(s=>{ $(s).onclick=()=>openDownload($(s)); });
/* a format saves the file; the menu then says where it is and what to do with it, as the sheet did, and closes on Begrepen */
pd.addEventListener('click',ev=>{ const b=ev.target.closest('[data-fmt]'); if(!b) return; const naam=download(b.dataset.fmt);
 $('#pd-naam').textContent=naam; $('#pd-klaar').hidden=false; pd.classList.add('klaar'); const ok=$('#pd-klaar .knop'); if(ok) ok.focus({preventScroll:true}); });
// the added-event form, from the bar (the expandable list on a phone) and from the questions tab
function openNieuw(k){ if(pn.hidden){ $('#pn-fout').hidden=true; toonNieuw(); plaatsMenu(pn,k,544); } popup(pn,k,pn.hidden); }
['#nieuwknop','#nieuwknop-2','#nieuwknop-3'].forEach(s=>{ $(s).onclick=()=>{ uitklap(false); openNieuw($(s)); }; });
/* closing the review: what the reader did, a gentle pointer to open core questions, one download (the feedback report) and how to send it back */
const pr=$('#popup-review');
const tel=(n,een,meer)=>`${n} ${n===1?een:meer}`;
function zetReview(){
 const nagekeken=EV.filter(e=>bekeken(e.id)).length, notities=[...Object.values(S.notitie),...Object.values(S.les)].filter(v=>v&&String(v).trim()).length;
 const beantwoord=ALLE_VRAGEN.filter(v=>S.vraag[v.id]).length, open=VRAGEN.kernvragen.filter(v=>!S.vraag[v.id]).length;
 $('#pr-samen').textContent=`Je hebt ${tel(nagekeken,'moment','momenten')} nagekeken, ${tel(notities,'notitie','notities')}, ${tel(beantwoord,'vraag','vragen')} beantwoord, ${tel(S.nieuw.length,'gebeurtenis','gebeurtenissen')} toegevoegd${S.algemeen.trim()?' en een algemene opmerking over de tijdlijn geschreven':''}.`;
 $('#pr-open').hidden=!open; $('#pr-open-t').textContent=open===1?'Er staat nog één kernvraag open; fijn als je die nog bekijkt, maar het hoeft niet.':`Er staan nog ${open} kernvragen open; fijn als je die nog bekijkt, maar het hoeft niet.`;
}
function openReview(k){ if(pr.hidden){ zetReview(); $('#pr-klaar').hidden=true; plaatsMenu(pr,k,464); } popup(pr,k,pr.hidden); }
['#reviewknop','#reviewknop-2'].forEach(s=>{ $(s).onclick=()=>{ uitklap(false); openReview($(s)); }; });
$('#pr-download').onclick=()=>{ const naam=download('review'); $('#pr-naam').textContent=naam; $('#pr-klaar').hidden=false; };
$('#pr-naar-vr').onclick=()=>{ popup(pr,popOpener,false); zetView('vr'); scrollTo({top:secTop(),behavior:'auto'}); };
document.querySelectorAll('.popup [data-sluit]').forEach(b=>b.onclick=()=>{ const p=b.closest('.popup'); popup(p,popOpener,false); });
// the phone's expandable list: all lane names and the legend, under the compact row
function uitklap(open){ const u=$('#uitklap'); if(u.hidden===!open) return; u.hidden=!open; $('#uitklapknop').setAttribute('aria-expanded',String(open)); $('#uitklapknop').setAttribute('aria-label',open?'Sporen en legenda verbergen':'Sporen en legenda tonen'); }
$('#uitklapknop').onclick=()=>uitklap($('#uitklap').hidden);
document.addEventListener('pointerdown',ev=>{ if(!$('#uitklap').hidden&&!balk.contains(ev.target)) uitklap(false); });
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&!$('#uitklap').hidden){ uitklap(false); $('#uitklapknop').focus(); } });
$('#pf-kern').onclick=()=>zetFilter({level:'kern'});
$('#pf-kern').textContent='alleen kern'; document.querySelectorAll('#ww-n,[data-nkern]').forEach(x=>{ x.textContent=telwoord(NKERN); });
// the first card: the sheet already stands on the reader; one click goes straight in (alleen waar ik bij was), the other two land on a card
function zetVoorjou(sel){
 const naam=state.ik?naamVan(state.ik):''; const mij=state.ik?telWie(state.ik):0; const p=$('#vj-tekst');
 /* the sentence follows the current selection: all moments, only his, or a filter he set (also after "intro opnieuw") */
 const alles=sel.length===N; const mijSel=state.ik?sel.filter(e=>bijE(e,state.ik)).length:0;
 const kernZin=state.level==='kern'?' (alleen de kern)':'';
 if(state.ik&&alles) p.innerHTML=`Dit blad staat al op jou, <b>${esc(naam)}</b>: je ziet alle ${mv(N,'moment')}, en de ${mij} waar jij bij was hebben een ring.`;
 else if(state.ik&&state.alleenIk) p.innerHTML=`Dit blad staat al op jou, <b>${esc(naam)}</b>: je ziet nu alleen de ${mv(sel.length,'moment')} waar jij bij was${kernZin}.`;
 else if(state.ik) p.innerHTML=`Dit blad staat al op jou, <b>${esc(naam)}</b>: je ziet nu ${sel.length} van de ${N} momenten${kernZin}, en ${mijSel===0?'geen daarvan was':mijSel===1?'één daarvan was':mijSel+' daarvan waren'} met jou erbij${mijSel?' (die hebben een ring)':''}.`;
 else if(alles) p.innerHTML=`Dit blad toont alle ${mv(N,'moment')}. Kies bij 'Wiens momenten wil je zien?' je eigen naam, dan krijgen de momenten waar jij bij was een ring.`;
 else p.innerHTML=`Dit blad toont nu ${sel.length} van de ${N} momenten${kernZin}. Kies bij 'Wiens momenten wil je zien?' je eigen naam, dan krijgen de momenten waar jij bij was een ring.`;
 $('#vj-alleen').hidden=!state.ik; $('#vj-alleen').setAttribute('aria-pressed',String(!!state.alleenIk));
 $('#vj-kern').textContent='alleen de kern';
 zetEerder();
}
function zetEerder(){ const n=eigenWerk(); $('#vj-eerder').hidden=!n; $('#vj-eerder-t').textContent=`Je eerdere notities staan er nog (${n})`; }
/* the reader's own work in this browser: answered or confirmed moments and lessons, answers to the open questions, the free fields and added moments */
function eigenWerk(){ return EV.filter(e=>bekeken(e.id)).length+LES.filter(l=>S.les[l.id]||S.klopt[l.id]).length+Object.values(S.vraag).filter(v=>v&&String(v).trim()).length+(S.mist.trim()?1:0)+(S.vrij.trim()?1:0)+(S.algemeen.trim()?1:0)+S.nieuw.length; }
/* starting over wipes the work too, after a confirm; the reload that follows starts the experience fresh like any other load */
$('#vj-wis').onclick=()=>{ if(!confirm('Helemaal opnieuw beginnen? Je notities, antwoorden en toegevoegde gebeurtenissen op dit blad worden gewist.')) return;
 try{ Object.keys(localStorage).filter(k=>k.startsWith('ssn-tijdlijn-')).forEach(k=>localStorage.removeItem(k)); }catch(e){} location.reload(); };
const naarTijdlijnNu=()=>{ gaNaar(6,{focus:false}); setTimeout(()=>openTimeline(true),RM?0:700); };
$('#vj-alleen').onclick=()=>{ if(!state.ik) return; viaZelf=false; zetFilter(FILTERS.mijn()); naarTijdlijnNu(); };
$('#vj-kern').onclick=()=>{ viaZelf=false; zetFilter({...FILTERS.alles(),level:'kern'}); gaNaar(6); };
/* Terug on the personal route (to the card that stands on the reader) puts back the start as a whole, so nothing chosen elsewhere lingers */
$('#terug6').addEventListener('click',()=>{ if($('#terug6').dataset.ga==='1') zetFilter(FILTERS.alles()); });
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&popOpen) popup(popOpen,popOpener,false); });
document.addEventListener('pointerdown',ev=>{ if(popOpen&&!popOpen.contains(ev.target)&&!popOpener.contains(ev.target)) popup(popOpen,popOpener,false); });
/* back to the intro, from every tab: the filter, the notes and the choices stay as they are; only the view goes back to the first card */
function naarIntro(){ if(popOpen) popup(popOpen,popOpener,false); closeDetail(); viaZelf=false; zetEerder(); tlOpen=false; gaNaar(1,{focus:false,force:true}); scrollTo({top:0,behavior:RM?'auto':'smooth'}); setTimeout(()=>$('#k1').focus({preventScroll:true}),RM?0:500); }
$('#pf-opnieuw').onclick=naarIntro; $('#introknop').onclick=naarIntro;
/* the short tour along the controls, the first time the reader lands on the timeline; skipping is always one click, Escape or a click
   elsewhere. it dims lightly and never blocks the page. a step whose control is hidden (on a phone) is left out */
let tourGezien=false; // per load: a reload shows the tour again
const zicht=el=>!!el&&el.offsetParent!==null&&el.getBoundingClientRect().width>0;
const TOUR=[
 {doel:()=>[phone?$('#uitklapknop'):$('#legenda-kort')], tekst:()=>phone?'Een dicht driehoekje is een kernmoment, een open driehoekje een gewoon moment. Onder deze knop staan de sporen en de legenda.':'Een dicht driehoekje is een kernmoment, een open driehoekje een gewoon moment. Bij Legenda staat de volledige uitleg.'},
 {doel:()=>[$('#filter-aanpassen'),...$('#filterchips').querySelectorAll('.fchip,.fpreset')], tekst:()=>'Met Filter aanpassen kies je sporen, jaren en wie. De chips laten zien wat er nu verborgen is, en met Mijn momenten ga je terug naar jouw momenten.'},
 {doel:()=>{ const n=[...document.querySelectorAll('#laag .ev')].map(x=>x.querySelector('.lbl')).filter(l=>+l.style.opacity>.9).sort((a,b)=>Math.abs(a.getBoundingClientRect().top-innerHeight*.45)-Math.abs(b.getBoundingClientRect().top-innerHeight*.45))[0]; return [n]; }, tekst:()=>'Klik op een moment om het te openen. Daar zet je een notitie bij of zeg je dat het klopt zo.'},
 {doel:()=>[$('#voortgang2')], tekst:()=>'Hier zie je hoeveel momenten, lessen en vragen je al hebt nagekeken.'},
 {doel:()=>[$('#tab-vr'),$('#tab-les')], tekst:()=>'Bij Open vragen staan de vragen voor het gesprek. Bij Lessen staan de lessen uit het dossier, met hetzelfde filter als je tijdlijn.'},
 {doel:()=>[$('#downloadknop')], tekst:()=>'Download je tijdlijn, lessen en antwoorden als Excel, Word of tekst.'},
 {doel:()=>[$('#introknop')], tekst:()=>'Hiermee ga je terug naar het begin. Je filter en je notities blijven staan.'},
 {doel:()=>[phone?$('#reviewknop-2'):$('#reviewknop')], tekst:()=>'Klaar met nakijken? Met Review afsluiten download je je review en lees je hoe je die terugstuurt.'},
];
let tourStappen=null, tourI=0;
const tourEl=$('#tour'), tourKaart=$('#tour-kaart');
function tourDoos(st){ const els=st.doel().filter(zicht); if(!els.length) return null; const rs=els.map(e=>e.getBoundingClientRect());
 return {left:Math.min(...rs.map(r=>r.left))-4, top:Math.min(...rs.map(r=>r.top))-4, right:Math.max(...rs.map(r=>r.right))+4, bottom:Math.max(...rs.map(r=>r.bottom))+4}; }
function tourPlaats(){ if(!tourStappen) return; const st=tourStappen[tourI]; const d=tourDoos(st); if(!d){ tourGa(tourI+1); return; }
 const sp=$('#tour-spot'); Object.assign(sp.style,{left:d.left+'px',top:d.top+'px',width:(d.right-d.left)+'px',height:(d.bottom-d.top)+'px'});
 $('#tour-tel').textContent=`${tourI+1} van ${tourStappen.length}`; $('#tour-tekst').textContent=st.tekst();
 $('#tour-vorige').hidden=tourI===0; $('#tour-volgende').textContent=tourI===tourStappen.length-1?'Klaar':'Volgende';
 const vw=document.documentElement.clientWidth, vh=innerHeight, w=tourKaart.offsetWidth, h=tourKaart.offsetHeight, m=12;
 const onder=d.bottom+12+h<=vh-m||d.top-12-h<m; const top=onder?Math.min(d.bottom+12,vh-m-h):d.top-12-h;
 const cx=(d.left+d.right)/2; const left=Math.max(m,Math.min(vw-m-w,cx-w/2));
 tourKaart.classList.toggle('onder',onder); tourKaart.classList.toggle('boven',!onder); tourKaart.style.left=left+'px'; tourKaart.style.top=Math.max(m,top)+'px';
 $('#tour-pijl').style.left=(Math.max(14,Math.min(w-26,cx-left-6)))+'px'; }
function tourGa(i){ if(!tourStappen) return; if(i<0) i=0; if(i>=tourStappen.length){ tourStop(); return; } tourI=i; tourPlaats(); }
function tourStart(){ if(tourStappen||view!=='tl'||!tlOpen) return; tourStappen=TOUR.filter(st=>tourDoos(st)); if(!tourStappen.length){ tourStappen=null; return; }
 tourEl.hidden=false; tourGa(0); $('#tour-volgende').focus({preventScroll:true}); }
function tourStop(){ if(!tourStappen) return; tourStappen=null; tourEl.hidden=true; tourGezien=true; }
$('#tour-volgende').onclick=()=>tourGa(tourI+1); $('#tour-vorige').onclick=()=>tourGa(tourI-1); $('#tour-skip').onclick=tourStop;
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&tourStappen) tourStop(); });
document.addEventListener('pointerdown',ev=>{ if(tourStappen&&!tourKaart.contains(ev.target)) tourStop(); },true);
addEventListener('resize',()=>tourPlaats()); addEventListener('scroll',()=>{ if(tourStappen) tourPlaats(); },{passive:true});
document.querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>{ if(popOpen) popup(popOpen,popOpener,false); uitklap(false); if(view!=='tl') zetView('tl'); setTimeout(tourStart,RM?0:300); });
const planTour=animate=>{ if(KB_MODE) return; if(!tourGezien) setTimeout(tourStart,(animate&&!RM)?(phone?1500:2600):700); };
/* straight to the open questions from the intro */
document.querySelectorAll('[data-naar="vr"]').forEach(b=>b.onclick=()=>{ openTimeline(false,true); zetView('vr',{force:true}); scrollTo({top:secTop(),behavior:'auto'}); });

// ---------- legend ----------
/* a triangle in the legend: filled for a kern moment, open (paper fill, the colour as outline) for an ordinary one, as in the timeline */
const tri=(pts,c,kern,w,extra)=>kern?`<polygon points="${pts}" fill="${c}"${extra||''}/>`:`<polygon points="${pts}" fill="#FBFAF8" stroke="${c}" stroke-width="${w||1.2}" stroke-linejoin="round"${extra||''}/>`;
function glyph(kind){
 const c='#6D6459', ink='#23201C';
 if(kind==='kern') return `<svg width="54" height="18" viewBox="0 0 54 18">${tri('14,2.5 21.5,14.5 6.5,14.5','#005F8A',true)}${tri('40,3.5 46.5,14 33.5,14','#005F8A',false,1.4)}</svg>`;
 if(kind==='kernkort') return `<svg width="13" height="12" viewBox="0 0 13 12">${tri('6.5,1 12,10.5 1,10.5','#005F8A',true)}</svg>`;
 if(kind==='gewoonkort') return `<svg width="13" height="12" viewBox="0 0 13 12">${tri('6.5,1.5 11.5,10 1.5,10','#005F8A',false)}</svg>`;
 if(kind==='multi') return `<svg width="54" height="16" viewBox="0 0 54 16">${tri('27,3 33,12.5 21,12.5','#005F8A')}<line x1="12" y1="8" x2="19" y2="8" stroke="${ink}" stroke-opacity=".4"/>${tri('9,5 12,10.5 6,10.5','#E71846',false,1)}<line x1="35" y1="8" x2="42" y2="8" stroke="${ink}" stroke-opacity=".4"/>${tri('45,5 48,10.5 42,10.5','#C77700',false,1)}</svg>`;
 if(kind==='ik') return `<svg width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11.5" r="9" fill="none" stroke="${ink}" stroke-width="1.2"/>${tri('11,5.5 16,13.5 6,13.5','#93093F')}</svg>`;
 if(kind==='les') return `<svg width="26" height="18" viewBox="0 0 26 18">${tri('9,3 15,12.5 3,12.5','#008545')}<rect x="17.5" y="8.5" width="4" height="4" fill="none" stroke="${ink}"/></svg>`;
 if(kind==='misser') return `<span style="font:500 11.5px/1 Inter;color:${c}">misser</span>`;
 if(kind==='multikort') return `<svg width="30" height="12" viewBox="0 0 30 12">${tri('15,2 19,9.5 11,9.5','#005F8A',false,1)}<line x1="4.5" y1="6" x2="10" y2="6" stroke="${ink}" stroke-opacity=".4"/>${tri('3.2,3.5 5.8,8 .6,8','#E71846',false,.9)}<line x1="20" y1="6" x2="25.5" y2="6" stroke="${ink}" stroke-opacity=".4"/>${tri('26.8,3.5 29.4,8 24.2,8','#C77700',false,.9)}</svg>`;
 if(kind==='ok') return `<svg width="26" height="18" viewBox="0 0 26 18">${tri('8,3 14,12.5 2,12.5','#2F7FA8')}<path d="M16.5 9.5l2.4 2.4 4.6-5.4" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
 if(kind==='banen') return `<svg width="54" height="18" viewBox="0 0 54 18">${FAMILIES.map((f,k)=>`<line x1="${7+k*10}" y1="0" x2="${7+k*10}" y2="18" stroke="${famKleur(f)}" stroke-opacity=".55"/>`).join('')}${tri('17,4 21.5,11.5 12.5,11.5',famKleur(FAMILIES[1]),true)}${tri('37,8 41,14.5 33,14.5',famKleur(FAMILIES[3]))}</svg>`;
 if(kind==='lens') return `<svg width="54" height="22" viewBox="0 0 54 22">${tri('8,10 10,13.5 6,13.5',c,false,1,' opacity=".45"')}${tri('20,8.5 23,13.5 17,13.5',c,false,1,' opacity=".7"')}${tri('33,5 38,13.5 28,13.5','#005F8A',false,1.4)}${tri('47,8.5 50,13.5 44,13.5',c,false,1,' opacity=".7"')}<line x1="0" y1="17.5" x2="54" y2="17.5" stroke="#B9B1A5" stroke-dasharray="3 3"/></svg>`;
 if(kind==='strook') return `<svg width="22" height="24" viewBox="0 0 22 24"><rect x="4" y="1" width="14" height="22" fill="#F1E3C4" opacity=".8"/><rect x="6" y="5" width="2" height="1" fill="#005F8A"/><rect x="9" y="8" width="2" height="1" fill="#E71846"/><rect x="12" y="11" width="2" height="1" fill="#93093F"/><rect x="6" y="15" width="2" height="1" fill="#005F8A"/><rect x="2.5" y="9.5" width="17" height="6" fill="none" stroke="${ink}" stroke-width="1.2"/></svg>`;
 return '';
}
$('#legenda-lijst').innerHTML=
 `<dt>${glyph('banen')}</dt><dd><span class="fams">${FAMILIES.map(f=>`<span style="--c:${famKleur(f)};--ct:${css(f.t)}"><i></i>${f.naam}</span>`).join('')}</span><small>Elke baan is een spoor; de kleur is de familie waar het spoor bij hoort. Beweeg over een teken, of open een moment, dan staat de naam van het spoor boven aan zijn baan en licht de baan op. Het detail noemt alle sporen van het moment.</small></dd>`
+`<dt>${glyph('kern')}</dt><dd>gevulde driehoek: kernmoment; open driehoek: gewoon moment<small>De ${telwoord(NKERN)} kernmomenten dragen het verhaal. Ze hebben een gevulde driehoek, een vette titel en een iets groter teken. Elk ander moment heeft een open driehoek in de kleur van zijn spoor.</small></dd>`
+`<dt>${glyph('lens')}</dt><dd>de leeslijn<small>Bij de stippellijn is de tijd uitvergroot en staan de titels. Erboven en eronder is de tijd samengedrukt: de tekens worden kleiner en lichter en hun titels verdwijnen. Scrollen brengt een ander moment op de leeslijn.</small></dd>`
+`<dt>${glyph('strook')}</dt><dd>de jaarstrook<small>De strook aan de zijkant toont alle jaren van je keuze, met een streepje per moment. Het kader is waar je nu leest; klik of sleep in de strook om te springen.</small></dd>`
+`<dt>${glyph('multi')}</dt><dd>meer sporen<small>Dit moment hoort bij meer sporen. Het staat één keer in de tijdlijn, in de baan van zijn eerste spoor; de streepjes met kleine driehoekjes wijzen naar zijn andere sporen en zijn geen aparte gebeurtenissen. Een cijfer erbij telt de sporen als het er drie of meer zijn.</small></dd>`
+`<dt>${glyph('misser')}</dt><dd>misser<small>Een geplande datum die niet gehaald is; het woord staat achter de datum.</small></dd>`
+`<dt>${glyph('ik')}</dt><dd>jij was erbij<small>Een stille ring om het teken van een moment waar de gekozen persoon bij was.</small></dd>`
+`<dt>${glyph('les')}</dt><dd>hier komt een les uit<small>Een klein vierkant bij het teken. De lessen staan in het detail van het moment en op het tabblad Lessen.</small></dd>`
+`<dt>${glyph('ok')}</dt><dd>nagekeken<small>Een moment of les waar je iets mee deed: een antwoord, een notitie of 'klopt zo'. Alleen openen telt niet. Het vinkje staat bij het teken en telt mee in de voortgang boven in de balk.</small></dd>`;
// the compact legend in the frozen bar (and in the phone's expandable list); the pop-up above keeps the full explanation
const LEGENDA_KORT=`<span class="li">${glyph('kernkort')} kern</span><span class="li">${glyph('gewoonkort')} gewoon</span><span class="li">${glyph('multikort')} meer sporen</span><span class="li"><span class="m">misser</span> niet gehaald</span><span class="li"><span class="ikring" aria-hidden="true"></span> jij was erbij</span><span class="li">${LESSVG} les</span><span class="li">${OKSVG} nagekeken</span>`;
$('#legenda-kort').innerHTML=LEGENDA_KORT; $('#legenda-kort-2').innerHTML=LEGENDA_KORT;

// ---------- lessons ----------
const LES=DATA.lessen.slice().sort((a,b)=>(a.datum||'9999').localeCompare(b.datum||'9999')||a.id.localeCompare(b.id)); const LES_ID={}; LES.forEach(l=>LES_ID[l.id]=l);
$('#f-l').textContent=LES.length; $('#les-tot').textContent=LES.length; $('#tab-les-n').textContent=LES.length;
const VAKNAAM=v=>v.replace(/-en-/g,' en ').replace(/-/g,' ');
const VAKKEN=[...new Set(LES.flatMap(l=>l.vakgebieden))].sort((a,b)=>a.localeCompare(b,'nl'));
const les={vak:'',zoek:''};
const vakSel=$('#les-vak'), spoorSel=$('#les-spoor');
vakSel.innerHTML=`<option value="">Alle vakgebieden</option>`+VAKKEN.map(v=>`<option value="${v}">${esc(VAKNAAM(v))} (${LES.filter(l=>l.vakgebieden.includes(v)).length})</option>`).join('')+`<option value="-">Zonder vakgebied (${LES.filter(l=>!l.vakgebieden.length).length})</option>`;
spoorSel.innerHTML=`<option value="">Alle sporen</option><option value="*" hidden>Eigen keuze</option>`+FAMILIES.map(f=>`<optgroup label="${esc(f.naam)}"><option value="t:${f.id}">Heel thema ${esc(f.naam)} (${LES.filter(l=>l.sporen.some(x=>f.sporen.includes(x))).length})</option>`+f.sporen.map(id=>`<option value="${id}">${esc(SPOOR[id].titel)} (${LES.filter(l=>l.sporen.includes(id)).length})</option>`).join('')+`</optgroup>`).join('');
vakSel.onchange=()=>{ les.vak=vakSel.value; renderLessen(); };
/* the spoor menu on the lessons tab is the filter's sporen: one spoor, or all */
spoorSel.onchange=()=>{ const v=spoorSel.value; if(v==='*') return; const f=v.startsWith('t:')&&FAMILIES.find(x=>x.id===v.slice(2)); zetFilter({sporen:f?f.sporen:v?[v]:LANE_ORDER}); };
let zt; $('#les-zoek').addEventListener('input',()=>{ clearTimeout(zt); zt=setTimeout(()=>{ les.zoek=$('#les-zoek').value.trim().toLowerCase(); renderLessen(); },120); });
const wisLesEigen=()=>{ les.vak=''; les.zoek=''; vakSel.value=''; $('#les-zoek').value=''; };
$('#les-wis').onclick=()=>{ wisLesEigen(); renderLessen(); };
/* the lessons follow the one filter: a lesson shows when at least one of its moments passes the filter (sporen, jaren, wie, kern or missers),
   and a lesson with sporen of its own must also share one with the chosen sporen. vakgebied and zoekterm narrow it further on the tab itself */
let lesKey='', lesSet=new Set();
const lesMomenten=()=>{ const k=filterJson(state); if(k!==lesKey){ lesKey=k; lesSet=new Set(selected().map(e=>e.id)); } return lesSet; };
const lesInFilter=l=>{ if(isFilter('alles')) return true; const m=lesMomenten(); return l.gebeurtenissen.some(id=>m.has(id))&&(!l.sporen.length||l.sporen.some(s=>state.sporen.has(s))); };
const lesPast=l=>lesInFilter(l)&&(!les.vak||(les.vak==='-'?!l.vakgebieden.length:l.vakgebieden.includes(les.vak)))&&(!les.zoek||(l.titel+' '+l.tekst).toLowerCase().includes(les.zoek));
let lesGebouwd=false;
function renderLessen(){
 const lijst=$('#leslijst');
 if(!lesGebouwd){ lesGebouwd=true; lijst.innerHTML=''; LES.forEach(l=>{ const li=document.createElement('li'); li.className='les'; li.id='les-'+l.id; li.dataset.id=l.id;
  const sp=l.sporen.filter(s=>SPOOR[s]).map(s=>`<i style="--c:${kleur(s)}" title="${esc(SPOOR[s].titel)}"></i>`).join('');
  /* a card is the date line and the title, and never changes size; the title is the button that opens the lesson in the detail panel,
     the same panel a moment opens in (text, vakgebieden, who was there, the moments, the note and 'klopt zo') */
  li.innerHTML=`<div class="dat"><span>${l.datum?esc(fmt(l.datum,true)):'zonder datum'}</span><span class="sp">${sp}</span><span>${esc(l.repliceerbaarheid||'')}</span><span class="ok" hidden>${OKSVG} nagekeken</span></div><h3><button type="button" class="open" id="lk-${l.id}" aria-haspopup="dialog"><span>${esc(l.titel)}</span></button></h3>`;
  lijst.appendChild(li); syncLes(l); });
  lijst.addEventListener('click',ev=>{ const li=ev.target.closest('.les'); if(li) openLes(LES_ID[li.dataset.id],li.querySelector('h3 .open')); }); }
 let n=0; for(const li of lijst.children){ const ok=lesPast(LES_ID[li.dataset.id]); li.hidden=!ok; if(ok) n++; }
 { const dl=sporenDelen(); spoorSel.value=!vernauwd()?'':dl.length!==1?'*':dl[0].thema?'t:'+dl[0].thema.id:dl[0].id; }
 $('#les-wis').hidden=!(les.vak||les.zoek);
 $('#tab-les-n').textContent=n; $('#les-tel').textContent=n===LES.length?`${n} lessen, op datum`:`${n} van ${LES.length} lessen`;
 let leeg=$('#lessen .leeg2'); if(!n){ if(!leeg){ leeg=document.createElement('div'); leeg.className='leeg2'; leeg.textContent='Geen les past bij deze keuze. Kies ruimer of wis de filters.'; lijst.after(leeg); } } else if(leeg) leeg.remove();
 toonOpslag(); zetVoortgang();
}
function naarLes(id){ zetView('les',{stil:true}); const li=document.getElementById('les-'+id); if(!li) return; wisLesEigen(); if(!lesPast(LES_ID[id])) zetFilter(FILTERS.alles()); renderLessen();
 document.querySelectorAll('.les.licht').forEach(x=>x.classList.remove('licht')); li.classList.add('licht'); li.scrollIntoView({block:'start',behavior:'auto'}); openLes(LES_ID[id],li.querySelector('h3 .open')); setTimeout(()=>li.classList.remove('licht'),2400); }
/* a jump from a moment to one of its lessons remembers the moment and the filter, so one click brings the reader back to the same place */
let terugPunt=null;
function zetTerug(){ const t=terugPunt; $('#les-terug').hidden=!t; if(!t) $('#d-terug').hidden=true; if(!t) return;
 $('#d-terug').innerHTML=`<span aria-hidden="true">←</span> Terug naar de tijdlijn <small>bij ${esc(t.e.titel)}</small>`;
 $('#les-terug').innerHTML=`<span aria-hidden="true">←</span> Terug naar je plek in de tijdlijn <small>${esc(t.e.titel)}</small>`; }
function terugNaarTl(){ const t=terugPunt; if(!t) return; terugPunt=null; zetTerug(); closeDetail(); if(filterJson(state)!==filterJson(t.filter)) zetFilter(t.filter); zetView('tl'); openDetail(t.e,null); }
$('#d-terug').addEventListener('click',terugNaarTl); $('#les-terug').addEventListener('click',terugNaarTl);
function naarGebeurtenis(id){ const e=EV_ID[id]; if(!e) return; terugPunt=null; zetTerug(); zetView('tl',{stil:true}); if(zichtB.includes(e)){ scrollNaarU(e.uB,true); wilFocus=e; teken(); } openDetail(e,null); }

// ---------- open questions: the sheet's questions for the interview as cards with an answer field (S.vraag, the builder's field); then what is
// missing (S.mist), the added events (S.nieuw) and the free line (S.vrij). the context line links to its moment when that moment is in the data ----------
const VR_EV={}; EV.forEach(e=>{ VR_EV[e.titel]=e; });
const vraagEvent=v=>{ if(!v.c) return null; const t=v.c.split(' · ').slice(1).join(' · '); return VR_EV[t]||null; };
let vrGebouwd=false;
function vraagKaart(v,ouder){
 const d=mk('div','vraag'); d.dataset.id=v.id;
 const dat=mk('div','dat'); if(v.nr) dat.appendChild(mk('span','nr',v.nr)); const ok=mk('span','ok'); ok.innerHTML=OKSVG+' beantwoord'; ok.hidden=true; dat.appendChild(ok); d.appendChild(dat);
 d.appendChild(mk('p','vv',v.v));
 if(v.c){ const c=mk('p','vc'); const e=vraagEvent(v); c.append('Bij: ');
  if(e){ const b=document.createElement('button'); b.type='button'; b.innerHTML=`${esc(v.c)} <i class="pijl" aria-hidden="true"></i>`; b.title='Open dit moment in de tijdlijn'; b.onclick=()=>naarGebeurtenis(e.id); c.appendChild(b); } else c.append(v.c);
  d.appendChild(c); }
 const lab=document.createElement('label'); lab.htmlFor='vr-'+v.id; lab.textContent='Je antwoord'; d.appendChild(lab);
 const t=document.createElement('textarea'); t.id='vr-'+v.id; t.rows=2; t.placeholder='Jouw antwoord, of wat je ervan weet'; t.value=S.vraag[v.id]||'';
 const toon=()=>{ d.classList.toggle('beantwoord',!!t.value); ok.hidden=!t.value; };
 t.oninput=()=>{ if(t.value) S.vraag[v.id]=t.value; else delete S.vraag[v.id]; bewaar(); toon(); zetVoortgang(); };
 d.appendChild(t); toon(); ouder.appendChild(d);
}
/* the questions are one person's; a reader who chose another name is told so, and answers under his own name */
function zetVrWie(){ const voor=VRAGEN.act&&PERS[VRAGEN.act]?naamVan(VRAGEN.act):''; const w=$('#vr-wie'); if(!voor||state.ik===VRAGEN.act){ w.hidden=true; return; }
 w.hidden=false; w.textContent=`Deze vragen zijn voor ${voor}. Je antwoorden worden bewaard onder ${state.ik?naamVan(state.ik):'"niemand gekozen"'}.`; }
function renderVragen(){
 if(!vrGebouwd){ vrGebouwd=true; const root=$('#vr-lijst'); root.innerHTML='';
  const w=mk('p','sub'); w.id='vr-wie'; w.hidden=true; $('#vr-sub').after(w);
  VRAGEN.kernvragen.forEach(v=>{ if(v.kop) root.appendChild(mk('h3','vkop',v.kop)); vraagKaart(v,root); });
  VRAGEN.vragen.forEach(g=>{ root.appendChild(mk('h3','vkop',g.o)); g.v.forEach(v=>vraagKaart(v,root)); });
  if(!ALLE_VRAGEN.length) root.appendChild(mk('p','sub','Er staan nog geen open vragen klaar.')); }
 zetVrWie(); $('#vr-opslag').hidden=!opslagKapot;
 zetVoortgang();
}
function syncVragen(){ document.querySelectorAll('.vraag').forEach(d=>{ const t=d.querySelector('textarea'); const v=S.vraag[d.dataset.id]||''; if(t.value!==v) t.value=v; d.classList.toggle('beantwoord',!!v); const ok=d.querySelector('.ok'); if(ok) ok.hidden=!v; });
 if(vrGebouwd) zetVrWie(); if($('#mist').value!==(S.mist||'')) $('#mist').value=S.mist||''; if($('#vrij').value!==(S.vrij||'')) $('#vrij').value=S.vrij||'';
 if($('#algemeen').value!==(S.algemeen||'')){ $('#algemeen').value=S.algemeen||''; groei($('#algemeen')); } }
$('#mist').oninput=()=>{ S.mist=$('#mist').value; bewaar(); }; $('#vrij').oninput=()=>{ S.vrij=$('#vrij').value; bewaar(); };
/* the card under the timeline: its box grows with the text, so the reader never scrolls inside it */
function groei(t){ if(!t.offsetParent){ t.style.height=''; return; } t.style.height='auto'; t.style.height=t.scrollHeight+2+'px'; }
addEventListener('resize',()=>groei($('#algemeen')));
$('#algemeen').oninput=()=>{ S.algemeen=$('#algemeen').value; bewaar(); groei($('#algemeen')); };
/* the added events: the same list on the questions tab and in the pop-up; the form adds one, "verwijderen" takes it out again */
function toonNieuw(){
 ['#nieuw-lijst','#nieuw-lijst-2'].forEach(s=>{ const root=$(s); root.innerHTML='';
  S.nieuw.forEach((n,i)=>{ const k=mk('div','nieuwrij'); k.appendChild(mk('span','d',n.d||'datum onbekend')); k.appendChild(mk('span','t',n.t)); if(n.w) k.appendChild(mk('span','w','Erbij: '+n.w));
   const weg=document.createElement('button'); weg.type='button'; weg.className='weg'; weg.textContent='verwijderen'; weg.setAttribute('aria-label','Verwijder: '+n.t); weg.onclick=()=>{ S.nieuw.splice(i,1); bewaar(); toonNieuw(); }; k.appendChild(weg); root.appendChild(k); }); });
 const n=S.nieuw.length; $('#pn-tel').textContent=n?`${n} ${n===1?'gebeurtenis':'gebeurtenissen'} toegevoegd`:''; $('#nieuwknop-3').textContent=n?'+ nog een gebeurtenis toevoegen':'+ gebeurtenis toevoegen';
}
$('#pn-toevoegen').onclick=()=>{ const d=$('#pn-d'), t=$('#pn-t'), w=$('#pn-w'); if(!t.value.trim()){ $('#pn-fout').hidden=false; t.focus(); return; } $('#pn-fout').hidden=true;
 S.nieuw.push({d:d.value.trim(), t:t.value.trim(), w:w.value.trim()}); bewaar(); d.value=''; t.value=''; w.value=''; toonNieuw(); d.focus(); };
syncVragen(); toonNieuw();

// ---------- review controls: the interview sheet's rows (a question left, the pills right), a note and "klopt zo" ----------
/* a question row: the question is the accessible name of the group of answers, so a screen reader hears "Was je erbij?, was ik bij, radio button, checked" */
let vlN=0;
function vraagrij(ouder,label,groep){ const r=mk('div','vraagrij'); const vl=mk('span','vl',label); vl.id='vl-'+(++vlN); r.append(vl); const p=mk('div','pillen'); p.setAttribute('role',groep?'group':'radiogroup'); p.setAttribute('aria-labelledby',vl.id); r.appendChild(p); ouder.appendChild(r); return p; }
/* one answer at a time: radios with a roving tab stop, the arrows move and choose; returns the function that sets the state */
function pillen(rij,opties,nu,kies){
 const bs=opties.map(c=>{ const b=document.createElement('button'); b.type='button'; b.setAttribute('role','radio'); b.dataset.k=c[0]; b.textContent=c[1]; b.onclick=()=>kies(c[0]); rij.appendChild(b); return b; });
 rij.addEventListener('keydown',ev=>{ const i=bs.indexOf(ev.target); if(i<0) return; let j=null;
  if(ev.key==='ArrowRight'||ev.key==='ArrowDown') j=(i+1)%bs.length; else if(ev.key==='ArrowLeft'||ev.key==='ArrowUp') j=(i-1+bs.length)%bs.length; else if(ev.key==='Home') j=0; else if(ev.key==='End') j=bs.length-1;
  if(j===null) return; ev.preventDefault(); bs[j].focus(); bs[j].click(); });
 const zet=v=>{ let any=false; bs.forEach(b=>{ const on=b.dataset.k===v; b.setAttribute('aria-checked',String(on)); b.tabIndex=on?0:-1; any=any||on; }); if(!any) bs[0].tabIndex=0; }; zet(nu); return zet;
}
/* sporen: a fold-out with a tick per spoor, the current ones ticked; only a deviation from the archive is stored */
function sporenKeuze(rij,e,gezien){
 const dd=document.createElement('details'); dd.className='spoorkeuze'; const sm=document.createElement('summary'); const lijst=mk('div','sporen'); dd.append(sm,lijst); rij.appendChild(dd);
 let nu=sporenVan(e).slice();
 LANE_ORDER.forEach(id=>{ const lab=document.createElement('label'); const cb=document.createElement('input'); cb.type='checkbox'; cb.checked=nu.includes(id); cb.dataset.l=id; const i=document.createElement('i'); i.style.background=kleur(id); lab.append(cb,i,document.createTextNode(SPOOR[id].titel)); lijst.appendChild(lab);
  cb.onchange=()=>{ nu=LANE_ORDER.filter(x=>lijst.querySelector(`input[data-l="${x}"]`).checked); if(nu.slice().sort().join()===e.sporen.slice().sort().join()) delete S.spoor[e.id]; else S.spoor[e.id]=nu; toon(); gezien(); }; });
 function toon(){ sm.innerHTML=''; if(!nu.length){ sm.textContent='geen spoor gekozen'; return; } nu.forEach(id=>{ const s=mk('span','chip'); const i=document.createElement('i'); i.style.background=kleur(id); s.append(i,document.createTextNode(SPOOR[id].titel)); sm.appendChild(s); }); }
 toon();
}
function bouwReview(e){
 const root=$('#d-review'); root.innerHTML=''; root.hidden=false; root.dataset.id=e.id;
 root.appendChild(mk('div','k','Jouw review'));
 const nt=document.createElement('textarea'); nt.rows=2; nt.placeholder='Wat herinner je je hiervan?'; nt.value=S.notitie[e.id]||''; nt.hidden=!nt.value; nt.setAttribute('aria-label','Notitie bij '+e.titel);
 const ok=document.createElement('button'); ok.type='button'; ok.className='klopt'; ok.textContent='klopt zo ✓';
 /* the button shows the explicit confirmation only; an answer or a note never lights it */
 const toonOk=()=>ok.setAttribute('aria-pressed',String(!!S.klopt[e.id]));
 /* every click counts as seen for the progress, as on the sheet */
 const gezien=()=>{ S.gezien[e.id]=1; bewaar(); toonOk(); stand(e); };
 /* its own class: "vragen" is the open-questions tab, whose 140px bottom padding would open a hole under the rows */
 const vragen=mk('div','reviewvragen');
 /* kern is our judgement, not his: he confirms it or says no; on no the note opens for the why.
    "nee" and "klopt zo" exclude each other: nee switches klopt zo off; klopt zo on a moment he said nee to sets kern back to ja, with a line that says so */
 let zetKern=null, regel=null;
 if(e.kern){ const nee='Waarom niet, en wat was dan wel de kern?'; if(S.geenKern[e.id]) nt.placeholder=nee;
  zetKern=pillen(vraagrij(vragen,'Kernmoment?'),[['ja','ja'],['nee','nee']],S.geenKern[e.id]?'nee':'ja',v=>{ if(v==='nee'){ S.geenKern[e.id]=true; delete S.klopt[e.id]; nt.hidden=false; nt.placeholder=nee; regel.textContent="Je zegt nee: 'klopt zo' is daarmee uit."; regel.hidden=false; } else { delete S.geenKern[e.id]; nt.placeholder='Wat herinner je je hiervan?'; regel.hidden=true; } zetKern(v); gezien(); });
  regel=mk('p','regel',"'Klopt zo' en 'geen kernmoment' sluiten elkaar uit."); regel.hidden=!S.geenKern[e.id]; if(S.geenKern[e.id]) regel.textContent="Je zei nee bij kernmoment; 'klopt zo' zet dat terug op ja."; }
 const zetBij=pillen(vraagrij(vragen,'Was je erbij?'),KEUZES,keuzeVan(e),v=>{ const nu=keuzeVan(e)===v&&!standaardKeuze(e)?'':v; if(!nu||nu===standaardKeuze(e)) delete S.keuze[e.id]; else S.keuze[e.id]=nu; zetBij(keuzeVan(e)); gezien(); });
 const zetPub=pillen(vraagrij(vragen,'Intern of publiek?'),PUB,pubVan(e),v=>{ if(v===(e.publiek?'publiek':'intern')) delete S.pub[e.id]; else S.pub[e.id]=v; zetPub(v); gezien(); });
 sporenKeuze(vraagrij(vragen,'Spoor',true),e,gezien);
 const slot=mk('div','slot'); const nk=document.createElement('button'); nk.type='button'; nk.className='nt'; nk.textContent='+ notitie'; nk.onclick=()=>{ nt.hidden=false; nt.focus(); };
 /* "klopt zo" is its own field; another click switches it off again, the moment stays seen */
 ok.onclick=()=>{ if(S.klopt[e.id]) delete S.klopt[e.id]; else { S.klopt[e.id]=1; S.gezien[e.id]=1;
   if(e.kern&&S.geenKern[e.id]){ delete S.geenKern[e.id]; zetKern('ja'); nt.placeholder='Wat herinner je je hiervan?'; regel.textContent="Kernmoment staat weer op ja: 'klopt zo' bevestigt het moment zoals het er staat."; regel.hidden=false; } }
  bewaar(); toonOk(); stand(e); };
 nt.oninput=()=>{ if(nt.value) S.notitie[e.id]=nt.value; else delete S.notitie[e.id]; if(nt.value) S.gezien[e.id]=1; bewaar(); toonOk(); stand(e); };
 toonOk(); slot.append(nk,ok); root.append(vragen,slot); if(regel) root.appendChild(regel); root.appendChild(nt);
 if(opslagKapot) root.appendChild(mk('p','waarschuw','Deze browser bewaart je antwoorden niet. Download ze via de knop Download voordat je de pagina sluit.'));
}
/* a lesson gets a note and "klopt zo", on the lessons tab and inside an event's detail; the two views stay in step */
function lesReview(l,root){
 const w=mk('div','lesreview'); w.dataset.id=l.id;
 const nt=document.createElement('textarea'); nt.rows=2; nt.placeholder='Klopt dit, en geldt het nog nu?'; nt.value=S.les[l.id]||''; nt.hidden=!nt.value; nt.setAttribute('aria-label','Notitie bij de les '+l.titel);
 const slot=mk('div','slot'); const nk=document.createElement('button'); nk.type='button'; nk.className='nt'; nk.textContent='+ notitie'; nk.onclick=()=>{ nt.hidden=false; nt.focus(); };
 /* a lesson's "klopt zo" lives in klopt too; gezien stays a list of event ids, as in the sheet's export */
 const ok=document.createElement('button'); ok.type='button'; ok.className='klopt'; ok.textContent='klopt zo ✓'; ok.setAttribute('aria-pressed',String(!!S.klopt[l.id]));
 ok.onclick=()=>{ if(S.klopt[l.id]) delete S.klopt[l.id]; else S.klopt[l.id]=1; bewaar(); stand(null,l); };
 nt.oninput=()=>{ if(nt.value) S.les[l.id]=nt.value; else delete S.les[l.id]; bewaar(); stand(null,l); };
 slot.append(nk,ok); w.append(slot,nt); root.appendChild(w);
}
function syncLes(l){
 document.querySelectorAll(`.lesreview[data-id="${l.id}"]`).forEach(r=>{ const t=r.querySelector('textarea'); const v=S.les[l.id]||''; if(t.value!==v) t.value=v; if(v) t.hidden=false; r.querySelector('.klopt').setAttribute('aria-pressed',String(!!S.klopt[l.id])); });
 const li=document.getElementById('les-'+l.id); if(li){ const ok=bekeken(l.id); li.classList.toggle('bekeken',ok); const m=li.querySelector('.ok'); if(m) m.hidden=!ok; }
}
/* a reviewed event gets its quiet mark in the label, the aria-label and the screen-reader list; the canvas follows on the next frame */
function verversEvent(e){ if(e.lbl) vulLabel(e.lbl,e); if(e.meetLbl){ vulLabel(e.meetLbl,e); meetEen(e); } if(e.node) e.node.setAttribute('aria-label',ariaVan(e)); zetLijst(); wek(); }
function stand(e,l){ if(e) verversEvent(e); if(l) syncLes(l); zetVoortgang(); }
/* the progress follows the filters: the events the timeline shows now, and the lessons under the lessons filter */
function voortgang(){ const g=gestart?zichtB:selected(), ls=LES.filter(lesPast); return {gebeurtenissen:{bekeken:g.filter(x=>bekeken(x.id)).length,totaal:g.length}, lessen:{bekeken:ls.filter(x=>bekeken(x.id)).length,totaal:ls.length}, vragen:{beantwoord:ALLE_VRAGEN.filter(v=>S.vraag[v.id]).length,totaal:ALLE_VRAGEN.length}}; }
/* the main line and bar follow the tab (moments, lessons or questions); a desktop adds the other two as a light line, a phone has room for one */
function zetVoortgang(){
 const v=voortgang(), g=v.gebeurtenissen, l=v.lessen, q=v.vragen, ph=innerWidth<=760;
 const t=$('#vb-tekst');
 const h=view==='les'?{n:l.bekeken,t:l.totaal,w:'lessen nagekeken'}:(view==='vr'?{n:q.beantwoord,t:q.totaal,w:'vragen beantwoord'}:{n:g.bekeken,t:g.totaal,w:'nagekeken'});
 t.innerHTML=ph?`<b>${h.n}</b>/${h.t} ${h.w}`:`<b>${h.n}</b> van ${h.t} ${h.w}`;
 const zin=`${g.bekeken} van ${g.totaal} ${g.totaal===1?'moment':'momenten'} nagekeken, lessen ${l.bekeken} van ${l.totaal}, vragen ${q.beantwoord} van ${q.totaal} beantwoord`; t.setAttribute('aria-label',zin); $('#voortgang2').title=zin;
 $('#vb-g').style.width=(h.t?100*h.n/h.t:0)+'%';
 const rest=view==='tl'?[`lessen ${l.bekeken} van ${l.totaal}`,`vragen ${q.beantwoord} van ${q.totaal}`]:(view==='les'?[`momenten ${g.bekeken} van ${g.totaal}`,`vragen ${q.beantwoord} van ${q.totaal}`]:[`momenten ${g.bekeken} van ${g.totaal}`,`lessen ${l.bekeken} van ${l.totaal}`]);
 const l2=view==='tl'?l:{bekeken:g.bekeken,totaal:g.totaal};
 $('#vb-ltekst').textContent=rest.join(' · '); $('#vb-l').style.width=(l2.totaal?100*l2.bekeken/l2.totaal:0)+'%';
}
/* another person: the store changes, so every mark, the list, the lessons and an open detail follow */
function verversReview(){
 meetKey=''; if(gestart){ meetLabels(); aanwezig.forEach(e=>{ vulLabel(e.lbl,e); e.node.setAttribute('aria-label',ariaVan(e)); }); zetLijst(); }
 if(lesGebouwd) LES.forEach(syncLes);
 if(dp.classList.contains('open')&&actiefE) bouwReview(actiefE);
 syncVragen(); toonNieuw();
 zetVoortgang(); wek();
}
/* the lane heads in the frozen bar: one per visible lane, on the lane's own x, so they follow every filter change.
   they are not tab stops: the names are in their aria-labels and in the screen-reader list, and fifteen stops before the events is too many */
function zetKoppen(){
 const root=$('#koppen'); root.innerHTML=''; const lijst=$('#uitklap-sporen'); lijst.innerHTML=''; if(!gestart||!G.vis) return;
 const rij2=$('#rij2'); rij2.style.setProperty('--railL',G.railL+'px'); rij2.style.setProperty('--railR',(G.W-G.railL-G.railW)+'px');
 /* angled names, as c10 had them, at 45 degrees on a desktop so the bar stays low and 62 on a phone: each rises from a dot on its own lane. two neighbours never touch as long
    as the lanes are sin(angle) × their width apart, more than a line of text: always on a desktop (lanes 28px), on a phone when the filter leaves at most seven lanes.
    with more lanes a phone shows the lane numbers instead, in two staggered rows (odd ones shifted along the slant), and the expandable list maps them */
 /* a phone always shows the names too, in two staggered rows: the odd lanes are shifted along the slant past the longest name, so a name never
    runs into its neighbour's; same-row neighbours are two lanes apart, which at 52 degrees is a line of text or more. the row height follows the
    longest of all fifteen names, not of the visible ones, so the bar keeps one height whatever the filter */
 const HOEK=(phone?52:45)*Math.PI/180, SIN=Math.sin(HOEK), COS=Math.cos(HOEK); const lijnH=phone?10:11;
 let maxAll=0; const breed={}; { const proef=mk('span','laankop'); LANE_ORDER.forEach(id=>{ const nm=mk('span','nm'); nm.appendChild(mk('span','k',KORT[id]||SPOOR[id].titel)); proef.appendChild(nm); }); root.appendChild(proef); [...proef.children].forEach((nm,i)=>{ breed[LANE_ORDER[i]]=nm.offsetWidth; maxAll=Math.max(maxAll,nm.offsetWidth); }); proef.remove(); }
 const schuif=phone?maxAll+3:0;
 /* the leader of a shifted name runs back along the slant towards its lane, but the lower name of the lane to its right lies on that same
    line (one lane apart is 5px across the slant, inside a 10px line of text), so the leader stops 4px past the end of that name: a stub
    that points at the lane and crosses no letters. with no lane to the right it runs all the way */
 const stub=i=>{ const r=G.vis[i+1]; if(r==null) return schuif; const s=schuif-breed[r]-4; return s<6?0:s; }; // a stub under 6px says nothing and is dropped
 G.vis.forEach((id,i)=>{ const fam=FAM_OF[id]; const k=document.createElement('span'); k.className='laankop'; k.setAttribute('role','listitem'); k.style.setProperty('--c',kleur(id)); k.style.setProperty('--ct',tekstKleur(id)); k.style.setProperty('--x',G.laneX[id]+'px');
  k.setAttribute('aria-label',SPOOR[id].titel+', '+fam.naam);
  const nm=mk('span','nm'); nm.appendChild(mk('span','k',KORT[id]||SPOOR[id].titel)); if(schuif&&(i%2)){ nm.style.setProperty('--schuif',schuif+'px'); nm.style.setProperty('--lijn',stub(i)+'px'); }
  k.appendChild(nm); if(!phone) k.appendChild(mk('span','v',SPOOR[id].titel+' · '+fam.naam)); k.appendChild(mk('i','')); root.appendChild(k);
  const li=document.createElement('li'); li.style.setProperty('--c',kleur(id)); li.style.setProperty('--ct',tekstKleur(id)); li.innerHTML=`<i aria-hidden="true"></i>${esc(SPOOR[id].titel)}`; lijst.appendChild(li); });
 const maxW=maxAll;
 /* the row is as low as the longest name allows: the tick, the slanted name, and on a phone the stagger */
 const tick=phone?5:7; const h=Math.ceil(tick+(maxW+schuif)*SIN+lijnH*COS+(phone?4:5));
 rij2.style.setProperty('--kop-h',h+'px');
 rij2.style.setProperty('--railEnd',Math.round(G.railL+G.railW+(maxW+schuif)*COS)+'px');
}

// ---------- export: exactly what the reader sees now, in the format of his choice; xlsx and docx are built here with a small stored zip writer ----------
const enc=new TextEncoder();
const xml=v=>String(v==null?'':v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const vandaag=()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const CRC_T=(()=>{ const t=new Uint32Array(256); for(let i=0;i<256;i++){ let c=i; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[i]=c>>>0; } return t; })();
function crc32(u8){ let c=0xFFFFFFFF; for(let i=0;i<u8.length;i++) c=CRC_T[(c^u8[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
/* a zip with stored entries (no compression), CRC32 and UTF-8 names */
function zip(bestanden){
 const d=new Date(); const dosT=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1), dosD=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
 const delen=[], cd=[]; let off=0;
 bestanden.forEach(f=>{ const nm=enc.encode(f.naam); const data=typeof f.data==='string'?enc.encode(f.data):f.data; const crc=crc32(data);
  const lh=new Uint8Array(30+nm.length), v=new DataView(lh.buffer);
  v.setUint32(0,0x04034b50,true); v.setUint16(4,20,true); v.setUint16(6,0x0800,true); v.setUint16(8,0,true); v.setUint16(10,dosT,true); v.setUint16(12,dosD,true); v.setUint32(14,crc,true); v.setUint32(18,data.length,true); v.setUint32(22,data.length,true); v.setUint16(26,nm.length,true); v.setUint16(28,0,true); lh.set(nm,30);
  const ch=new Uint8Array(46+nm.length), w=new DataView(ch.buffer);
  w.setUint32(0,0x02014b50,true); w.setUint16(4,20,true); w.setUint16(6,20,true); w.setUint16(8,0x0800,true); w.setUint16(10,0,true); w.setUint16(12,dosT,true); w.setUint16(14,dosD,true); w.setUint32(16,crc,true); w.setUint32(20,data.length,true); w.setUint32(24,data.length,true); w.setUint16(28,nm.length,true); w.setUint32(42,off,true); ch.set(nm,46);
  delen.push(lh,data); cd.push(ch); off+=lh.length+data.length; });
 const cdLen=cd.reduce((a,b)=>a+b.length,0); const end=new Uint8Array(22), x=new DataView(end.buffer);
 x.setUint32(0,0x06054b50,true); x.setUint16(8,bestanden.length,true); x.setUint16(10,bestanden.length,true); x.setUint32(12,cdLen,true); x.setUint32(16,off,true);
 const alles=[...delen,...cd,end]; const uit=new Uint8Array(alles.reduce((a,b)=>a+b.length,0)); let p=0; alles.forEach(a=>{ uit.set(a,p); p+=a.length; }); return uit;
}
function filterTekst(){ const naam=state.ik?naamVan(state.ik):''; const wie=state.ik?(state.alleenIk?`alleen waar ${naam} bij was`:`${naam} gemarkeerd`):'iedereen'; const nsp=state.sporen.size; const sp=nsp===LANE_ORDER.length?'alle':(nsp?LANE_ORDER.filter(l=>state.sporen.has(l)).map(l=>SPOOR[l].titel).join(', '):'geen'); const jr=state.van===state.tot?`alleen ${state.van}`:`${state.van} tot ${state.tot}`; return `Gefilterd op: ${wie}; sporen: ${sp}; jaren ${jr}; niveau: ${lvl().label.toLowerCase()}`; }
function lesFilterTekst(){ const d=[]; if(les.vak) d.push('vakgebied '+(les.vak==='-'?'zonder vakgebied':VAKNAAM(les.vak))); if(state.sporen.size<LANE_ORDER.length) d.push('sporen '+LANE_ORDER.filter(l=>state.sporen.has(l)).map(l=>SPOOR[l].titel).join(', ')); if(state.alleenIk&&state.ik) d.push('met '+naamVan(state.ik)); if(les.zoek) d.push(`zoekterm "${les.zoek}"`); return d.length?'Lessen gefilterd op: '+d.join('; '):'Lessen: alle'; }
const keuzeTekst=e=>{ const c=KEUZES.find(x=>x[0]===keuzeVan(e)); return c?c[1]:''; };
/* the answers as the sheet shows them; voorgevuld names the ones the reader never touched, so a default is not read as an answer.
   kloptZo is the explicit confirmation only (S.klopt), never the seen mark */
const reviewVan=e=>{ const eigenK=!!S.geenKern[e.id], eigenB=!!S.keuze[e.id], eigenP=!!S.pub[e.id]; const erbij=keuzeTekst(e);
 return { kernmoment:e.kern?(eigenK?'nee':'ja'):'', erbij, publiek:pubVan(e), spoor:S.spoor[e.id]?S.spoor[e.id].map(id=>SPOOR[id]?SPOOR[id].titel:id).join(', '):'', notitie:S.notitie[e.id]||'', kloptZo:S.klopt[e.id]?'ja':'',
  voorgevuld:[e.kern&&!eigenK?'kernmoment':'', erbij&&!eigenB?'erbij':'', !eigenP?'publiek':''].filter(Boolean) }; };
/* the answers the reader gave himself, for the docx and markdown lines */
const eigenAntwoorden=rv=>[rv.kernmoment&&!rv.voorgevuld.includes('kernmoment')?'kernmoment '+rv.kernmoment:'', rv.erbij&&!rv.voorgevuld.includes('erbij')?'erbij: '+rv.erbij:'', rv.voorgevuld.includes('publiek')?'':'intern of publiek: '+rv.publiek, rv.spoor?'spoor: '+rv.spoor:'', rv.kloptZo?'klopt zo ✓':''].filter(Boolean);
function verzamel(){ const naam=state.ik?naamVan(state.ik):''; const lijst=gestart?zichtB:selected(); return { persoon:naam||'iedereen', datum:vandaag(), filter:filterTekst(), lesFilter:lesFilterTekst(),
 gebeurtenissen:lijst.map(e=>({ id:e.id, datum:wanneer(e), iso:e.datum, jaar:e.jaar, titel:e.titel, sporen:e.sporen.map(id=>SPOOR[id].titel), kern:!!e.kern, misser:!!e.misser, erbij:e.wie.map(naamVan).filter(Boolean), samenvatting:e.samenvatting||'', review:reviewVan(e) })),
 lessen:LES.filter(lesPast).map(l=>({ id:l.id, titel:l.titel, tekst:l.tekst, vakgebieden:l.vakgebieden.map(VAKNAAM), momenten:l.gebeurtenissen.filter(id=>EV_ID[id]).map(id=>EV_ID[id].titel), review:{notitie:S.les[l.id]||'', kloptZo:S.klopt[l.id]?'ja':''} })),
 /* the sheet's own parts: the open questions with their answers, what is missing, the added events and the free line */
 vragen:ALLE_VRAGEN.map(v=>({ id:v.id, blok:VRAAG_BLOK[v.id]||'', nr:v.nr||'', vraag:v.v, bij:v.c||'', antwoord:S.vraag[v.id]||'' })), mist:S.mist||'', nieuw:S.nieuw.map(n=>({d:n.d||'',t:n.t||'',w:n.w||''})), vrij:S.vrij||'', algemeen:S.algemeen||'' }; }
const KOL_V=['Onderdeel','Blok','Nr','Vraag of veld','Bij','Je antwoord'];
/* the third sheet and the last sections: every question (answered or not) with its block heading, then only the free fields the reader filled */
function rijenV(d){ const r=d.vragen.map(v=>['vraag',v.blok,v.nr,v.vraag,v.bij,v.antwoord]);
 if(d.mist) r.push(['wat mist er','','','Wat mist er?','',d.mist]);
 d.nieuw.forEach(n=>r.push(['ontbrekende gebeurtenis','','',n.t,n.d||'datum onbekend',n.w?'erbij: '+n.w:'']));
 if(d.algemeen) r.push(['algemeen','','','Algemene opmerkingen over de tijdlijn','',d.algemeen]);
 if(d.vrij) r.push(['verder','','','Nog iets wat je kwijt wilt?','',d.vrij]); return r; }
/* the questions in their blocks, in the order of the tab, for the docx, the markdown and the report */
function perBlok(vragen){ const uit=[]; vragen.forEach(v=>{ let b=uit[uit.length-1]; if(!b||b.blok!==v.blok){ b={blok:v.blok,v:[]}; uit.push(b); } b.v.push(v); }); return uit; }
const KOL_G=['Datum','Titel','Sporen','Kern','Misser','Erbij','Samenvatting','Kernmoment?','Was je erbij?','Intern of publiek?','Spoor (jouw keuze)','Notitie','Klopt zo'];
const vg=(rv,k,v)=>v&&rv.voorgevuld.includes(k)?v+' (voorgevuld)':v;
const rijG=g=>{ const rv=g.review; return [g.datum,g.titel,g.sporen.join(', '),g.kern?'ja':'nee',g.misser?'ja':'nee',g.erbij.join(', '),g.samenvatting,vg(rv,'kernmoment',rv.kernmoment),vg(rv,'erbij',rv.erbij),vg(rv,'publiek',rv.publiek),rv.spoor,rv.notitie,rv.kloptZo]; };
const KOL_L=['Titel','Tekst','Vakgebieden','Momenten','Notitie','Klopt zo'];
const rijL=l=>[l.titel,l.tekst,l.vakgebieden.join(', '),l.momenten.join(' · '),l.review.notitie,l.review.kloptZo];
const XMLH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function kolLetter(n){ let s=''; n++; while(n){ const m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=(n-m-1)/26; } return s; }
function xlsxBlad(kop,rijen,meta,breedtes){
 const cel=(ri,ci,v,s)=>`<c r="${kolLetter(ci)}${ri}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
 let r=0; const rows=[];
 meta.forEach(m=>{ r++; rows.push(`<row r="${r}">${cel(r,0,m,3)}</row>`); });
 r+=2; const kopRij=r; rows.push(`<row r="${r}">${kop.map((k,i)=>cel(r,i,k,1)).join('')}</row>`);
 rijen.forEach(rij=>{ r++; rows.push(`<row r="${r}">${rij.map((v,i)=>cel(r,i,v,2)).join('')}</row>`); });
 return XMLH+`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${kopRij}" topLeftCell="A${kopRij+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${breedtes.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData></worksheet>`;
}
function xlsx(d){
 const meta=[d.filter,d.lesFilter,`Geëxporteerd op ${d.datum}, persoon: ${d.persoon}`];
 const s1=xlsxBlad(KOL_G,d.gebeurtenissen.map(rijG),meta,[16,44,30,7,8,22,70,12,14,16,24,40,9]);
 const s2=xlsxBlad(KOL_L,d.lessen.map(rijL),meta,[44,80,28,60,40,9]);
 const s3=xlsxBlad(KOL_V,rijenV(d),meta,[22,26,6,70,50,60]);
 const wb=XMLH+`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Tijdlijn" sheetId="1" r:id="rId1"/><sheet name="Lessen" sheetId="2" r:id="rId2"/><sheet name="Vragen" sheetId="3" r:id="rId4"/></sheets></workbook>`;
 const rels=XMLH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
 const styles=XMLH+`<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="11"/><color rgb="FF6D6459"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 const ct=XMLH+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
 const root=XMLH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
 return zip([{naam:'[Content_Types].xml',data:ct},{naam:'_rels/.rels',data:root},{naam:'xl/workbook.xml',data:wb},{naam:'xl/_rels/workbook.xml.rels',data:rels},{naam:'xl/styles.xml',data:styles},{naam:'xl/worksheets/sheet1.xml',data:s1},{naam:'xl/worksheets/sheet2.xml',data:s2},{naam:'xl/worksheets/sheet3.xml',data:s3}]);
}
function docx(d){
 const run=(t,b)=>`<w:r>${b?'<w:rPr><w:b/></w:rPr>':''}${String(t).split('\n').map((s,i)=>(i?'<w:br/>':'')+`<w:t xml:space="preserve">${xml(s)}</w:t>`).join('')}</w:r>`;
 const par=(runs,stijl)=>`<w:p>${stijl?`<w:pPr><w:pStyle w:val="${stijl}"/></w:pPr>`:''}${runs}</w:p>`;
 const body=[par(run(`Slim Strandnet, tijdlijn van ${d.persoon}`),'Title'),par(run(d.filter)),par(run(d.lesFilter)),par(run(`Geëxporteerd op ${d.datum}, persoon: ${d.persoon}. ${d.gebeurtenissen.length} ${d.gebeurtenissen.length===1?'moment':'momenten'} en ${d.lessen.length} ${d.lessen.length===1?'les':'lessen'}.`))];
 let jaar=null;
 d.gebeurtenissen.forEach(g=>{ if(g.jaar!==jaar){ jaar=g.jaar; body.push(par(run(String(jaar)),'Heading1')); }
  body.push(par(run(`${g.datum} · ${g.titel}`),'Heading2'));
  const vl=[g.kern?'kern':'',g.misser?'misser':''].filter(Boolean).join(', ');
  body.push(par(run('Sporen: ',true)+run(g.sporen.join(', ')+(vl?` (${vl})`:''))));
  if(g.erbij.length) body.push(par(run('Erbij: ',true)+run(g.erbij.join(', '))));
  if(g.samenvatting) body.push(par(run(g.samenvatting)));
  const rv=g.review, ea=eigenAntwoorden(rv); body.push(par(run('Jouw antwoorden: ',true)+run(ea.length?ea.join(' · '):'nog niets ingevuld')));
  if(rv.notitie) body.push(par(run('Notitie: ',true)+run(rv.notitie))); });
 body.push(par(run('Lessen'),'Heading1'));
 d.lessen.forEach(l=>{ body.push(par(run(l.titel),'Heading2')); body.push(par(run(l.tekst))); if(l.vakgebieden.length) body.push(par(run('Vakgebieden: ',true)+run(l.vakgebieden.join(', ')))); if(l.momenten.length) body.push(par(run('Momenten: ',true)+run(l.momenten.join(' · ')))); const rv=l.review; if(rv.notitie||rv.kloptZo) body.push(par(run('Jouw antwoord: ',true)+run([rv.notitie,rv.kloptZo?'klopt zo ✓':''].filter(Boolean).join(' · ')))); });
 if(d.vragen.length){ body.push(par(run('Open vragen voor het gesprek'),'Heading1'));
  perBlok(d.vragen).forEach(b=>{ if(b.blok) body.push(par(run(b.blok),'Heading2'));
   b.v.forEach(v=>{ body.push(par(run((v.nr?v.nr+' · ':'')+v.vraag),'Heading3')); if(v.bij) body.push(par(run('Bij: ',true)+run(v.bij))); body.push(par(run('Je antwoord: ',true)+run(v.antwoord||'nog niet beantwoord'))); }); }); }
 if(d.mist||d.nieuw.length||d.vrij||d.algemeen){ body.push(par(run('Aanvullingen'),'Heading1'));
  if(d.mist){ body.push(par(run('Wat mist er?'),'Heading2')); body.push(par(run(d.mist))); }
  if(d.nieuw.length){ body.push(par(run('Gebeurtenissen die ontbreken'),'Heading2')); d.nieuw.forEach(n=>body.push(par(run((n.d||'datum onbekend')+' · ',true)+run(n.t+(n.w?' (erbij: '+n.w+')':''))))); }
  if(d.algemeen){ body.push(par(run('Algemene opmerkingen over de tijdlijn'),'Heading2')); body.push(par(run(d.algemeen))); }
  if(d.vrij){ body.push(par(run('Nog iets wat je kwijt wilt?'),'Heading2')); body.push(par(run(d.vrij))); } }
 const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const doc=XMLH+`<w:document xmlns:w="${W}"><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 const st=(id,naam,extra,rpr)=>`<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${naam}"/><w:basedOn w:val="Normal"/><w:qFormat/>${extra}<w:rPr>${rpr}</w:rPr></w:style>`;
 const styles=XMLH+`<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="nl-NL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${st('Title','Title','<w:pPr><w:spacing w:after="200"/></w:pPr>','<w:b/><w:color w:val="1B2833"/><w:sz w:val="40"/>')}${st('Heading1','heading 1','<w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr>','<w:b/><w:color w:val="243644"/><w:sz w:val="30"/>')}${st('Heading2','heading 2','<w:pPr><w:keepNext/><w:spacing w:before="240" w:after="60"/><w:outlineLvl w:val="1"/></w:pPr>','<w:b/><w:color w:val="23201C"/><w:sz w:val="24"/>')}${st('Heading3','heading 3','<w:pPr><w:keepNext/><w:spacing w:before="200" w:after="40"/><w:outlineLvl w:val="2"/></w:pPr>','<w:b/><w:color w:val="23201C"/><w:sz w:val="22"/>')}</w:styles>`;
 const ct=XMLH+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
 const root=XMLH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
 const rels=XMLH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
 return zip([{naam:'[Content_Types].xml',data:ct},{naam:'_rels/.rels',data:root},{naam:'word/document.xml',data:doc},{naam:'word/_rels/document.xml.rels',data:rels},{naam:'word/styles.xml',data:styles}]);
}
/* a reader's note in markdown: angle brackets are escaped so a renderer does not swallow "<noot>" as a tag; a line break stays a line break */
const mdNoot=(t,inspring)=>String(t).replace(/[<>]/g,'\\$&').split('\n').join('  \n'+(inspring||''));
function markdown(d){
 const r=[`# Slim Strandnet, tijdlijn van ${d.persoon}`,'',d.filter,'',d.lesFilter,'',`Geëxporteerd op ${d.datum}, persoon: ${d.persoon}.`,'',`## Tijdlijn (${d.gebeurtenissen.length} ${d.gebeurtenissen.length===1?'moment':'momenten'})`,''];
 let jaar=null;
 d.gebeurtenissen.forEach(g=>{ if(g.jaar!==jaar){ jaar=g.jaar; r.push(`### ${jaar}`,''); }
  const vl=[g.kern?'kern':'',g.misser?'misser':''].filter(Boolean); const rv=g.review, ea=eigenAntwoorden(rv);
  r.push(`- **${g.datum} · ${g.titel}**${vl.length?' ('+vl.join(', ')+')':''}  `);
  r.push(`  Sporen: ${g.sporen.join(', ')}${g.erbij.length?' · Erbij: '+g.erbij.join(', '):''}  `);
  if(g.samenvatting) r.push(`  ${g.samenvatting.replace(/\s*\n+\s*/g,' ')}  `);
  r.push(`  Antwoorden: ${ea.length?ea.join(' · '):'nog niets ingevuld'}  `);
  if(rv.notitie) r.push(`  Notitie: ${mdNoot(rv.notitie,'  ')}`);
  r.push(''); });
 r.push(`## Lessen (${d.lessen.length})`,'');
 d.lessen.forEach(l=>{ const rv=l.review; r.push(`### ${l.titel}`,'',l.tekst,''); if(l.vakgebieden.length) r.push(`Vakgebieden: ${l.vakgebieden.join(', ')}  `); if(l.momenten.length) r.push(`Momenten: ${l.momenten.join(' · ')}  `); if(rv.notitie) r.push(`Notitie: ${mdNoot(rv.notitie)}  `); if(rv.kloptZo) r.push('klopt zo ✓  '); r.push(''); });
 if(d.vragen.length){ r.push(`## Open vragen voor het gesprek (${d.vragen.length})`,''); perBlok(d.vragen).forEach(b=>{ if(b.blok) r.push(`### ${b.blok}`,''); b.v.forEach(v=>{ r.push(`#### ${v.nr?v.nr+' · ':''}${v.vraag}`,''); if(v.bij) r.push(`Bij: ${v.bij}  `); r.push(`Je antwoord: ${v.antwoord?mdNoot(v.antwoord):'nog niet beantwoord'}  `,''); }); }); }
 if(d.mist||d.nieuw.length||d.vrij||d.algemeen){ r.push('## Aanvullingen','');
  if(d.mist) r.push('### Wat mist er?','',mdNoot(d.mist),'');
  if(d.nieuw.length){ r.push(`### Gebeurtenissen die ontbreken (${d.nieuw.length})`,''); d.nieuw.forEach(n=>r.push(`- **${n.d||'datum onbekend'}** · ${mdNoot(n.t)}${n.w?' (erbij: '+mdNoot(n.w)+')':''}`)); r.push(''); }
  if(d.algemeen) r.push('### Algemene opmerkingen over de tijdlijn','',mdNoot(d.algemeen),'');
  if(d.vrij) r.push('### Nog iets wat je kwijt wilt?','',mdNoot(d.vrij),''); }
 return r.join('\n');
}
/* the feedback report in the shape of the interview sheet: only the answers and notes, over everything the reader touched (not only the
   current filter, so the header names no filter), with the data for the builder at the end */
function rapportTekst(){
 const naam=state.ik?naamVan(state.ik):'iedereen'; const r=[`# Feedbackrapport Slim Strandnet, ${naam}`,'',`Gemaakt op ${vandaag()} vanuit de tijdlijn, over alle momenten en lessen die ${naam==='iedereen'?'de lezer':naam} iets mee deed.`,''];
 /* a note is printed once, under the first section that lists its moment (geen kern, then the reader's own 'was je erbij') */
 const regel=e=>`- ${wanneer(e)} · ${e.titel}`; const gedrukt=new Set(); const noot=e=>{ if(!S.notitie[e.id]||gedrukt.has(e.id)) return []; gedrukt.add(e.id); return ['  '+mdNoot(S.notitie[e.id],'  ')]; };
 const geen=EV.filter(e=>S.geenKern[e.id]); if(geen.length){ r.push(`## Volgens mij geen kernmoment (${geen.length})`,''); geen.forEach(e=>r.push(regel(e),...noot(e))); r.push(''); }
 /* only what the reader set himself: the prefilled "was ik bij" (every moment he stands at in the archive) is named once as a count, never listed as answers */
 KEUZES.forEach(c=>{ const rijen=EV.filter(e=>S.keuze[e.id]===c[0]); if(!rijen.length) return; r.push(`## ${c[1].charAt(0).toUpperCase()+c[1].slice(1)} (${rijen.length}, zelf gezet)`,''); rijen.forEach(e=>r.push(regel(e),...noot(e))); r.push(''); });
 const voor=EV.filter(e=>!S.keuze[e.id]&&standaardKeuze(e)==='bij').length; if(voor) r.push(`Voorgevuld en niet aangepast: 'was ik bij' bij ${mv(voor,'moment')} uit het archief.`,'');
 const los=EV.filter(e=>S.notitie[e.id]&&!gedrukt.has(e.id)); if(los.length){ r.push('## Notities zonder eigen keuze',''); los.forEach(e=>r.push(regel(e),...noot(e))); r.push(''); }
 const pub=EV.filter(e=>S.pub[e.id]); if(pub.length){ r.push(`## Intern of publiek anders (${pub.length})`,''); pub.forEach(e=>r.push(regel(e),`  ${e.publiek?'publiek':'intern'} wordt ${S.pub[e.id]}`)); r.push(''); }
 const namen=ids=>ids.map(id=>SPOOR[id]?SPOOR[id].titel:id).join(', ')||'geen';
 const sp=EV.filter(e=>S.spoor[e.id]); if(sp.length){ r.push(`## Spoor anders (${sp.length})`,''); sp.forEach(e=>r.push(regel(e),'  was: '+namen(e.sporen),'  wordt: '+namen(S.spoor[e.id]))); r.push(''); }
 const ok=EV.filter(e=>S.klopt[e.id]); if(ok.length){ r.push(`## Bevestigd met 'klopt zo' (${ok.length})`,''); ok.forEach(e=>r.push(regel(e))); r.push(''); }
 /* a click that left the archive's answer as it was (for instance 'was ik bij' on a prefilled moment) still counts as nagekeken; name those moments too */
 const zag=EV.filter(e=>S.gezien[e.id]&&!S.keuze[e.id]&&!S.notitie[e.id]&&!S.geenKern[e.id]&&!S.pub[e.id]&&!S.spoor[e.id]&&!S.klopt[e.id]); if(zag.length){ r.push(`## Nagekeken, zonder wijziging (${zag.length})`,''); zag.forEach(e=>r.push(regel(e))); r.push(''); }
 const lesN=LES.filter(l=>S.les[l.id]||S.klopt[l.id]); if(lesN.length){ r.push(`## Lessen (${lesN.length})`,''); lesN.forEach(l=>{ r.push(`### ${l.titel}`,''); if(S.les[l.id]) r.push(mdNoot(S.les[l.id]),''); if(S.klopt[l.id]) r.push('klopt zo ✓',''); }); }
 /* the sheet's own parts, as the builder's report has them */
 const antw=ALLE_VRAGEN.filter(v=>S.vraag[v.id]); if(antw.length){ r.push(`## Antwoorden op vragen (${antw.length})`,''); perBlok(antw.map(v=>({...v,blok:VRAAG_BLOK[v.id]||''}))).forEach(b=>{ if(b.blok) r.push(`### ${b.blok}`,''); b.v.forEach(v=>r.push(`- ${v.nr?v.nr+' ':''}${v.v}`,'  '+mdNoot(S.vraag[v.id],'  '))); r.push(''); }); }
 if(S.mist) r.push('## Wat mist er','',mdNoot(S.mist),'');
 if(S.nieuw.length){ r.push(`## Gebeurtenissen die ontbreken (${S.nieuw.length})`,''); S.nieuw.forEach(n=>r.push(`- ${n.d||'datum onbekend'} · ${mdNoot(n.t)}${n.w?' (erbij: '+mdNoot(n.w)+')':''}`)); r.push(''); }
 if(S.algemeen.trim()) r.push('## Algemene opmerkingen over de tijdlijn','',mdNoot(S.algemeen),'');
 if(S.vrij) r.push('## Verder','',mdNoot(S.vrij),'');
 /* work stored under an id this sheet no longer has (a merged or renamed moment, lesson or question) is listed by id, never dropped */
 const wees=[]; const bekend=new Set([...EV.map(e=>e.id),...LES.map(l=>l.id)]), vraagId=new Set(ALLE_VRAGEN.map(v=>v.id));
 [['notitie','notitie'],['les','notitie bij les'],['keuze','was je erbij'],['pub','intern of publiek'],['spoor','spoor'],['geenKern','geen kernmoment'],['klopt','klopt zo'],['gezien','nagekeken']].forEach(([k,w])=>Object.keys(S[k]).forEach(id=>{ if(!bekend.has(id)) wees.push(`- ${id} · ${w}: ${k==='spoor'?S[k][id].join(', '):typeof S[k][id]==='string'?mdNoot(S[k][id],'  '):'ja'}`); }));
 Object.keys(S.vraag).forEach(id=>{ if(!vraagId.has(id)) wees.push(`- ${id} · antwoord: ${mdNoot(S.vraag[id],'  ')}`); });
 if(wees.length) r.push(`## Bij onderdelen die niet meer op het blad staan (${wees.length})`,'',...wees,'');
 r.push('Stuur dit bestand terug naar de projectleider, als bijlage bij een antwoord op zijn mail.','');
 /* gezien is the sheet's key (seen, event ids); klopt is new here: the explicit confirmations, event and lesson ids */
 const uit={persoon:naam, blad:'tijdlijn-'+slugVan(), gemaakt:new Date().toISOString(), keuzes:EV.reduce((o,e)=>{ const k=keuzeVan(e); if(k) o[e.id]=k; return o; },{}), eigen_keuzes:S.keuze, gezien:Object.keys(S.gezien), klopt:Object.keys(S.klopt), geen_kern:Object.keys(S.geenKern), publiek:S.pub, sporen:S.spoor, notities:S.notitie, lessen:S.les, vragen:S.vraag, mist:S.mist||'', nieuw:S.nieuw, vrij:S.vrij||'', algemeen:S.algemeen||'', stand:S};
 r.push('--- gegevens voor de verwerking, niet aanpassen ---','','```json',JSON.stringify(uit,null,1),'```','');
 return r.join('\n');
}
const MIME={xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',json:'application/json',md:'text/markdown',rapport:'text/markdown',review:'text/markdown'};
function maakBestand(fmt){
 const d=verzamel(); const basis=`slim-strandnet-tijdlijn-${slugVan()}-${d.datum}`; let bytes, naam;
 if(fmt==='xlsx'){ bytes=xlsx(d); naam=basis+'.xlsx'; }
 else if(fmt==='docx'){ bytes=docx(d); naam=basis+'.docx'; }
 else if(fmt==='json'){ bytes=enc.encode(JSON.stringify({...d, reviewStand:S},null,2)); naam=basis+'.json'; }
 else if(fmt==='md'){ bytes=enc.encode(markdown(d)); naam=basis+'.md'; }
 else if(fmt==='review'){ bytes=enc.encode(rapportTekst()); naam=`slim-strandnet-review-${slugVan()}-${d.datum}.md`; }
 else { bytes=enc.encode(rapportTekst()); naam=`slim-strandnet-feedbackrapport-${slugVan()}-${d.datum}.md`; fmt='rapport'; }
 return {naam,bytes,mime:MIME[fmt]};
}
function download(fmt){ const f=maakBestand(fmt); const url=URL.createObjectURL(new Blob([f.bytes],{type:f.mime})); const a=document.createElement('a'); a.href=url; a.download=f.naam; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),2000); return f.naam; }
function b64(u8){ let s=''; for(let i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s); }
const bestand=fmt=>Promise.resolve().then(()=>{ const f=maakBestand(fmt); return {naam:f.naam,b64:b64(f.bytes)}; });

// ---------- detail ----------
const dp=$('#detail-paneel'); let opener=null, actiefL=null;
/* a lesson opens in the same panel as a moment: the same look, Escape or a click outside closes it and the focus goes back to its card */
function openLes(l,from){
 actiefE=null; actiefL=l; opener=from||null; klein();
 $('#d-dat').innerHTML=`<span>${l.datum?esc(fmt(l.datum,true)):'zonder datum'}</span><span class="vlag">${LESSVG} les${l.repliceerbaarheid?' · '+esc(l.repliceerbaarheid):''}</span>`;
 $('#d-titel').textContent=l.titel; $('#d-sam').textContent=l.tekst||'';
 $('#d-sp').innerHTML=l.sporen.filter(s=>SPOOR[s]).map(s=>`<span style="--c:${kleur(s)};--ct:${tekstKleur(s)}"><i></i>${esc(SPOOR[s].titel)}</span>`).join('');
 const vk=$('#d-vak'); vk.hidden=!l.vakgebieden.length; vk.innerHTML=l.vakgebieden.map(v=>`<button type="button" data-vak="${v}" title="Alleen dit vakgebied">${esc(VAKNAAM(v))}</button>`).join('');
 const namen=l.wie.map(naamVan).filter(Boolean); const er=$('#d-erbij'); er.hidden=!namen.length; if(namen.length) er.innerHTML=`Erbij: <b>${namen.map(esc).join(', ')}</b>`;
 $('#d-buiten').hidden=true; $('#d-lessen').hidden=true;
 const ids=l.gebeurtenissen.filter(id=>EV_ID[id]); const gb=$('#d-gebs'); gb.hidden=!ids.length;
 gb.innerHTML=ids.length?`<span class="k">In de tijdlijn</span>${ids.map(id=>`<button type="button" data-geb="${id}"><span>${esc(EV_ID[id].titel)} <i class="pijl" aria-hidden="true"></i></span><span class="d">${esc(wanneer(EV_ID[id]))}</span></button>`).join('')}`:'';
 const rv=$('#d-review'); rv.innerHTML=''; rv.hidden=false; delete rv.dataset.id; lesReview(l,rv);
 /* a lesson reads text, sporen, vakgebieden, who was there, its moments, then the note and 'klopt zo' */
 dp.insertBefore(vk,er); dp.appendChild(rv);
 dp.classList.add('les'); dp.setAttribute('aria-modal','true'); $('#d-terug').hidden=!terugPunt;
 dp.inert=false; dp.classList.add('open'); $('#d-titel').focus({preventScroll:true});
}
$('#d-vak').addEventListener('click',ev=>{ const v=ev.target.closest('[data-vak]'); if(!v) return; closeDetail(); les.vak=v.dataset.vak; vakSel.value=les.vak; renderLessen(); });
$('#d-gebs').addEventListener('click',ev=>{ const g=ev.target.closest('[data-geb]'); if(!g) return; opener=null; closeDetail(); naarGebeurtenis(g.dataset.geb); });
document.addEventListener('pointerdown',ev=>{ if((actiefL||actiefE)&&dp.classList.contains('open')&&fg.hidden&&!dp.contains(ev.target)&&!(opener&&opener.contains(ev.target))) closeDetail(); });
/* the large pop-up of a moment (c9) and back to the plain panel for a lesson */
const sluitKnop=$('#sluit');
function klein(){ dp.classList.remove('groot','metfoto'); $('#d-balk').hidden=true; $('#d-media').hidden=true; sluitKnop.textContent='×'; sluitKnop.setAttribute('aria-label','Sluiten'); }
let fotoLijst=[], fotoI=0;
function toonFoto(i){ fotoI=i; const f=fotoLijst[i]; $('#d-img').src=FOTOS.b[f[0]]; $('#d-n').textContent=`${i+1} / ${fotoLijst.length}`; $('#d-n').hidden=fotoLijst.length<2; $('#d-bij').textContent=f[1]||'';
 $('#d-strook').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-current',String(j===i))); if(!$('#fotogroot').hidden) toonGroot(); }
function zetMedia(e){ fotoLijst=(FOTOS.m[e.id]||[]).filter(f=>FOTOS.b[f[0]]); const md=$('#d-media'); md.hidden=!fotoLijst.length; dp.classList.toggle('metfoto',!!fotoLijst.length);
 const st=$('#d-strook'); st.innerHTML=''; st.hidden=fotoLijst.length<2;
 fotoLijst.forEach((f,j)=>{ const b=document.createElement('button'); b.type='button'; b.setAttribute('aria-label',`Foto ${j+1} van ${fotoLijst.length}`); const im=document.createElement('img'); im.alt=''; im.src=FOTOS.b[f[0]]; b.appendChild(im); b.onclick=()=>toonFoto(j); st.appendChild(b); });
 if(fotoLijst.length) toonFoto(0); }
const fg=$('#fotogroot'); let fgOpener=null;
function toonGroot(){ const f=fotoLijst[fotoI]; $('#fg-img').src=FOTOS.b[f[0]]; $('#fg-bij').textContent=(f[1]||'')+(fotoLijst.length>1?`  (${fotoI+1} / ${fotoLijst.length})`:''); $('#fg-vorig').hidden=$('#fg-volgend').hidden=fotoLijst.length<2; }
function openGroot(){ if(!fotoLijst.length) return; fgOpener=document.activeElement; toonGroot(); fg.hidden=false; $('#fg-sluit').focus({preventScroll:true}); }
function sluitGroot(){ if(fg.hidden) return; fg.hidden=true; if(fgOpener&&document.contains(fgOpener)) fgOpener.focus({preventScroll:true}); fgOpener=null; }
const stapFoto=d=>{ if(fotoLijst.length<2) return; toonFoto((fotoI+d+fotoLijst.length)%fotoLijst.length); };
$('#d-foto').onclick=openGroot; $('#fg-sluit').onclick=sluitGroot; $('#fg-vorig').onclick=()=>stapFoto(-1); $('#fg-volgend').onclick=()=>stapFoto(1);
fg.addEventListener('click',ev=>{ if(ev.target===fg||ev.target.tagName==='FIGURE') sluitGroot(); });
fg.addEventListener('keydown',ev=>{ if(ev.key==='ArrowLeft'){ ev.preventDefault(); stapFoto(-1); } else if(ev.key==='ArrowRight'){ ev.preventDefault(); stapFoto(1); } else if(ev.key==='Tab'){ /* keep the focus inside the photo view */
 const k=[...fg.querySelectorAll('button')].filter(b=>!b.hidden); const i=k.indexOf(document.activeElement); ev.preventDefault(); k[(i+(ev.shiftKey?-1:1)+k.length)%k.length].focus(); } });
/* Vorig and Volgend walk the moments of the current choice, in the order of the timeline; the timeline scrolls along under the pop-up,
   and closing gives the focus to the moment last shown when its mark is on screen */
function buren(e){ const l=zichtB.includes(e)?zichtB:[]; const i=l.indexOf(e); return {vorig:i>0?l[i-1]:null, volgend:i>=0&&i<l.length-1?l[i+1]:null}; }
function blader(d){ const e=actiefE; if(!e) return; const n=buren(e)[d]; if(!n) return; scrollNaarU(n.uB,true); openDetail(n,null); opener=n.node&&aanwezig.has(n)?n.node:null; }
$('#d-vorig').onclick=()=>blader('vorig'); $('#d-volgend').onclick=()=>blader('volgend');
function openDetail(e,from){
 dp.classList.remove('les'); dp.setAttribute('aria-modal','true'); $('#d-terug').hidden=true;
 actiefE=e; if(from!==null) opener=from||null;
 dp.classList.add('groot'); $('#d-balk').hidden=false; sluitKnop.textContent='← Terug naar de tijdlijn'; sluitKnop.setAttribute('aria-label','Terug naar de tijdlijn');
 const bu2=buren(e); $('#d-vorig').disabled=!bu2.vorig; $('#d-volgend').disabled=!bu2.volgend;
 zetMedia(e); dp.scrollTop=0;
 const vlag=[e.kern?'kernmoment':'gewoon moment',e.publiek?'publiek':'intern',e.fase||''].filter(Boolean).join(' · ');
 $('#d-dat').innerHTML=`<span>${esc(wanneer(e))}</span>${e.misser?'<span class="misser">misser</span>':''}<span class="vlag">${glyph(e.kern?'kernkort':'gewoonkort')} ${esc(vlag)}</span>`;
 $('#d-titel').textContent=e.titel; $('#d-sam').textContent=e.samenvatting||'';
 $('#d-sp').innerHTML=e.sporen.map(s=>`<span style="--c:${kleur(s)};--ct:${tekstKleur(s)}"><i></i>${esc(SPOOR[s].titel)}</span>`).join('');
 const namen=e.wie.map(naamVan).filter(Boolean); const er=$('#d-erbij'); er.hidden=!namen.length; if(namen.length) er.innerHTML=`${mijn(e)?'<span class="ikring" aria-hidden="true"></span>':''}Erbij: <b>${namen.map(esc).join(', ')}</b>${mijn(e)?' <span>· jij dus</span>':''}`;
 const bu=$('#d-buiten'); bu.hidden=zichtB.includes(e); bu.textContent='Dit moment valt buiten je huidige filter; pas het filter aan om het in de tijdlijn te zien.';
 $('#d-vak').hidden=true; $('#d-gebs').hidden=true; actiefL=null; dp.insertBefore($('#d-review'),$('#d-lessen'));
 if(KB_MODE){ $('#d-review').hidden=true; const bl=$('#d-blad'); if(bl){ const inBlad=parent!==window&&document.body.classList.contains('kb-in')&&KB_IDS, inRev=!inBlad&&parent!==window&&document.body.classList.contains('kb-in')&&KB_REV; bl.hidden=!(inBlad||inRev); if(inBlad) bl.innerHTML=`<button type="button" class="dbladknop">Zet je opmerking bij dit moment</button>`; else if(inRev) bl.innerHTML=`<button type="button" class="dbladknop" data-oordeel>Zet je opmerking bij dit moment</button>`; } } else bouwReview(e);
 /* the lessons of this moment: a jump to the lesson, and the same note and "klopt zo" as on the lessons tab */
 const dl=$('#d-lessen'); dl.hidden=!e.lesIds.length; dl.innerHTML='';
 if(e.lesIds.length){ dl.innerHTML=`<div class="k">${LESSVG} ${mv(e.lesIds.length,'les')} uit dit moment</div>`;
  e.lesIds.forEach(id=>{ const l=LES_ID[id]; const w=mk('div','dles'); const b=document.createElement('button'); b.type='button'; b.className='naar'; b.setAttribute('aria-expanded','false'); b.innerHTML=`${esc(l.titel)} <i class="pijl" aria-hidden="true"></i>`;
   const lt=mk('div','lt'); lt.hidden=true; lt.appendChild(mk('p','',l.tekst||'')); const nt=document.createElement('button'); nt.type='button'; nt.className='naartab'; nt.dataset.les=id; nt.textContent='Open op het tabblad Lessen ›'; lt.appendChild(nt);
   b.onclick=()=>{ const open=lt.hidden; lt.hidden=!open; b.setAttribute('aria-expanded',String(open)); };
   w.append(b,lt); if(!KB_MODE) lesReview(l,w); dl.appendChild(w); }); }
 const tset=[...(e.tools||[]),...e.lesIds.flatMap(id=>(LES_ID[id].tools||[]))].filter((t,i,a)=>a.findIndex(x=>x.id===t.id)===i);
 if(KB_MODE&&tset.length){ dl.hidden=false; dl.insertAdjacentHTML('beforeend',`<div class="k dtools-k">Gereedschap hierbij</div><div class="dtools">${tset.map(t=>`<a href="index.html#/toolbox?tool=${encodeURIComponent(t.id)}" data-kbtool="${esc(t.id)}">${esc(t.titel)} <i class="pijl" aria-hidden="true"></i></a>`).join('')}</div>`); }
 dp.inert=false; dp.classList.add('open'); $('#d-titel').focus({preventScroll:true}); wek();
}
$('#d-lessen').addEventListener('click',ev=>{ const b=ev.target.closest('[data-les]'); if(!b) return; const e=actiefE;
 terugPunt=e?{e,filter:{...state,sporen:new Set(state.sporen)}}:null; zetTerug(); closeDetail(); naarLes(b.dataset.les); });
function closeDetail(){ if(!dp.classList.contains('open')) return; sluitGroot(); dp.classList.remove('open'); dp.inert=true; actiefE=null; actiefL=null; if(opener&&document.contains(opener)) opener.focus({preventScroll:true}); opener=null; wek(); }
$('#sluit').onclick=closeDetail;
document.addEventListener('keydown',ev=>{ if(ev.key!=='Escape') return; if(!fg.hidden){ ev.stopImmediatePropagation(); sluitGroot(); return; } if(dp.classList.contains('open')) closeDetail(); },true);

// ---------- handover: the cable leaves the picture and runs into the spine of the stage ----------
function tekenBocht(animate){
 const b=$('#bocht'), p=$('#bochtpad'); if(!gestart||!kabel.G) return null; b.style.display=view==='tl'?'':'none';
 const v0=kabel.voet(); const v={x:v0.x+0.5,y:v0.y}; const top=secTop()+balkH(); const spineX=tlGeom(phone).left+G.spineX+0.5;
 const W=docW(); const total=top+8; b.setAttribute('width',W); b.setAttribute('height',total); b.setAttribute('viewBox',`0 0 ${W} ${total}`); b.setAttribute('preserveAspectRatio','none');
 const r=Math.min(36,Math.max(10,Math.abs(spineX-v.x)/2-2)); const dir=spineX>v.x?1:-1; const bendY=Math.max(v.y+40,top-(phone?140:220));
 let d; if(Math.abs(spineX-v.x)<4) d=`M${v.x} ${v.y} V ${Math.round(top)+1}`; else d=`M${v.x} ${v.y} V ${bendY-r} a ${r} ${r} 0 0 ${dir>0?0:1} ${dir*r} ${r} H ${spineX-dir*r} a ${r} ${r} 0 0 ${dir>0?1:0} ${dir*r} ${r} V ${top}`;
 p.setAttribute('d',d); const len=p.getTotalLength(); p.style.strokeDasharray=len;
 b.classList.remove('teken'); document.body.classList.add('kabel-door');
 if(!animate||RM){ p.style.strokeDashoffset=0; return null; }
 p.style.strokeDashoffset=len; b.classList.add('teken'); return {p,len,b,lad:$('#bochtlading')};
}
let seqTask=null, seqActive=false, volgen=true;
const stopSeq=()=>{ if(seqTask){ loop.remove(seqTask); seqTask=null; } seqActive=false; };
addEventListener('wheel',()=>{ if(seqActive) volgen=false; },{passive:true}); addEventListener('touchstart',()=>{ if(seqActive) volgen=false; },{passive:true});
function startTl(){ if(gestart) return; tl.hidden=false; zetBalkH(); meetGeometrie(); gestart=true; pasToe(true); focus=uMinB; focusA=focus; }
function openTimeline(animate,ookLeeg){
 const sel=selected(); if(!sel.length&&!ookLeeg) return; closeDetail(); planTour(animate);
 tl.hidden=false; tlOpen=true; const was=gestart; startTl(); if(was) pasToe(true);
 zetView('tl',{force:true,stil:true}); stopSeq(); volgen=true;
 const land=()=>{ tl.classList.add('wakker'); focus=uMinB; focusA=focus; scrollTo({top:secTop(),behavior:'auto'}); teken(); setTimeout(()=>$('#filter-aanpassen').focus({preventScroll:true}),50); };
 if(!animate){ tekenBocht(false); land(); return; }
 if(RM){ tekenBocht(false); $('#intro').classList.add('weg'); setTimeout(()=>{ land(); setTimeout(()=>$('#intro').classList.remove('weg'),300); },140); return; }
 tl.classList.remove('wakker');
 const st=tekenBocht(true); if(!st){ land(); return; }
 /* a phone shows little beside the line, so its glide is short (at most 0.9 s) and the stage wakes halfway, as the tip nears the bar */
 const eind=secTop(); const D=phone?Math.min(900,Math.max(550,st.len/700*1000)):Math.min(1800,Math.max(700,st.len/450*1000)); seqActive=true;
 let t0=null, off0=null, cam=null, wakker=false;
 const volg=(y,t)=>{ if(!volgen) return; if(off0===null){ off0=y-scrollY; cam=scrollY; } const off=off0+(innerHeight*0.62-off0)*ease(Math.min(1,t/700)); const want=Math.min(eind,y-off); if(want>cam) cam+=Math.min(36,(want-cam)*0.22); if(Math.abs(cam-scrollY)>=0.5) scrollTo({top:cam,behavior:'auto'}); };
 seqTask=now=>{ if(t0===null) t0=now; const t=now-t0; const u=Math.min(1,t/D); const drawn=st.len*ease(u); st.p.style.strokeDashoffset=st.len-drawn; const tip=st.p.getPointAtLength(drawn); st.lad.style.transform=`translate(${tip.x.toFixed(1)}px,${tip.y.toFixed(1)}px)`; volg(tip.y,t);
  if(!wakker&&u>=(phone?.45:.7)){ wakker=true; focus=uMinB; focusA=focus; teken(); tl.classList.add('wakker'); }
  if(u<1) return; seqActive=false; seqTask=null; st.b.classList.remove('teken'); st.p.style.strokeDashoffset=0; tl.classList.add('wakker'); focus=uMinB; focusA=focus; teken(); $('#intro').classList.remove('weg'); if(volgen) scrollTo({top:eind,behavior:'smooth'}); setTimeout(()=>$('#filter-aanpassen').focus({preventScroll:true}),400); return false; };
 naFrame(()=>naFrame(()=>{ if(!seqActive) return; $('#intro').classList.add('weg'); loop.add(seqTask); }));
}

// ---------- the knowledge base's Tijdlijn page: the site's bar, the storylines from the address, Publiek or Alles; straight onto the timeline ----------
function kbH(){ const k=document.getElementById('kbkop'); return KB_MODE&&k?k.offsetHeight:0; }
/* the address: tijdlijn.html#sporen=VL-02,VL-12&focus=G-... ; a theme's id (net, geld, recht, mens, leren) stands for all its sporen; none is all */
function kbAdres(){
 const q=new URLSearchParams(location.hash.replace(/^#\/?(tijdlijn)?\??/,'')); const ids=[];
 (q.get('sporen')||'').split(',').map(s=>s.trim()).filter(Boolean).forEach(s=>{ const f=FAMILIES.find(x=>x.id===s); (f?f.sporen:[s]).forEach(id=>{ if(LANE_ORDER.includes(id)&&!ids.includes(id)) ids.push(id); }); });
 const nv=q.get('niveau'); const mom=(q.get('ids')||'').split(',').map(s=>s.trim()).filter(id=>EV_ID[id]);
 return {sporen:ids.length?ids:LANE_ORDER, focus:q.get('focus')||'', level:LEVELS.some(l=>l.id===nv)?nv:'alle', ingebed:q.get('ingebed')==='1', ids:mom.length?new Set(mom):null, wie:q.get('wie')||'', rev:q.get('review')==='1', vraag:/^LV-\d{3}$/.test(q.get('vraag')||'')?q.get('vraag'):''};
}
function kbModus(){ document.querySelectorAll('#kb-modus [data-modus]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.modus==='publiek')===KB_PUBLIEK))); }
function kbZetModus(publiek,bewaar){ KB_PUBLIEK=!!publiek; if(bewaar){ try{ localStorage.setItem('kb-modus',KB_PUBLIEK?'publiek':'alles'); }catch(e){} } kbModus(); zetFilter({}); }
function kbFocus(id){ if(id&&EV_ID[id]) naarGebeurtenis(id); }
function kbStart(){
 if(!KB_MODE) return;
 window.ssnHerfilter=()=>zetFilter({});
 // the legend keeps what the page shows: no ring for a reader, no tick for a reviewed moment, and the lessons live in the moment itself
 ['#legenda-kort','#legenda-kort-2'].forEach(s=>$(s).querySelectorAll('.li').forEach(li=>{ if(li.querySelector('.ikring,.mk-ok')) li.remove(); }));
 [...$('#legenda-lijst').querySelectorAll('dd')].forEach(dd=>{ const t=dd.textContent;
  if(/^(jij was erbij|nagekeken)/.test(t)){ dd.previousElementSibling.remove(); dd.remove(); }
  else if(/^hier komt een les uit/.test(t)){ const s=dd.querySelector('small'); if(s) s.textContent='Een klein vierkant bij het teken. Open het moment, dan staan de lessen eronder.'; } });
 kbModus();
 $('#kb-modus').addEventListener('click',ev=>{ const b=ev.target.closest('[data-modus]'); if(b) kbZetModus(b.dataset.modus==='publiek',true); });
 addEventListener('storage',ev=>{ if(ev.key==='kb-modus') kbZetModus(ev.newValue==='publiek',false); });
 $('#pd-uitleg').textContent='Precies wat je nu ziet: de momenten in je filter, met de lessen die erbij horen.';
 $('#downloadknop').setAttribute('aria-label','Download de tijdlijn zoals je hem nu ziet');
 $('#popup-download [data-fmt=xlsx] small').textContent='de momenten en de lessen in tabbladen';
 $('#popup-download [data-fmt=docx] small').textContent='een kop per jaar, dan de lessen';
 const a=kbAdres(); if(a.ingebed) document.body.classList.add('kb-in'); KB_IDS=a.ids; KB_WIE=a.wie; KB_REV=a.rev; zetFilter({sporen:a.sporen,level:a.level});
 openTimeline(false,true);
 if(a.focus) setTimeout(()=>kbFocus(a.focus),400);
 // opened from a learning question (index.html#/leervragen, decision G 30-11): a way back to that question
 if(a.vraag&&!a.ingebed){ const t=mk('a','kb-terug'); t.href='index.html#/leervragen?lv='+a.vraag; t.textContent='\u2190 Terug naar de vraag'; document.body.appendChild(t); }
 if(/(^|[#&])download(=|&|$)/.test(location.hash)) setTimeout(()=>openDownload($('#downloadknop')),700);
 // the interview sheet sends the address as a message: inside the Desk's sandbox it cannot set this frame's hash itself (memo 28-11 15:52)
 addEventListener('message',ev=>{ if(ev.source!==parent||!ev.data||typeof ev.data.kbHash!=='string') return; if(!/(^|&)focus=[^&]/.test(ev.data.kbHash)){ sluitGroot(); if(popOpen) popup(popOpen,popOpener,false); closeDetail(); } location.hash=ev.data.kbHash; dispatchEvent(new Event('resize')); });  // a fresh visit starts clean: no moment left open from the last one
 addEventListener('hashchange',()=>{ const b=kbAdres(); KB_IDS=b.ids; KB_WIE=b.wie; KB_REV=b.rev; zetFilter({sporen:b.sporen,level:b.level}); kbFocus(b.focus); });
 /* inside an interview sheet (same origin, srcdoc): a moment's detail gets a button that opens the sheet's comment field for it */
 const bl=mk('div','dblad'); bl.id='d-blad'; bl.hidden=true; $('#d-lessen').before(bl);
 bl.addEventListener('click',ev=>{ if(ev.target.closest('button')&&actiefE) try{ parent.postMessage(ev.target.closest('[data-oordeel]')?{kbOordeel:actiefE.id}:{kbOpmerking:actiefE.id},'*'); }catch(e){} });
 $('#d-lessen').addEventListener('click',ev=>{ const a=ev.target.closest('[data-kbtool]'); if(!a||parent===window) return; ev.preventDefault(); try{ parent.postMessage({kbTool:a.dataset.kbtool},'*'); }catch(e){} });
}

// ---------- boot (the reader, from ?ik= or IK, was resolved above the wie chips) ----------
update();
gaNaar(1,{focus:false,direct:true,force:true}); scrollTo(0,0);
if(!RM){ const w=document.getElementById('welkom'); if(w&&!w.hidden) addEventListener('ssn-begin',()=>kabel.intro(),{once:true}); else kabel.intro(); }
kbStart();
window.__c19={state,update,selected,naarGebeurtenis,get G(){return G;},get zicht(){return zichtB;},get rules(){return rulesB;},get ruleAdj(){return ruleAdj;},get focus(){return focus;},set focus(v){focus=v;},teken,scrollNaarU,naarJaar,openTimeline,gaNaar,zetView,get tlOpen(){return tlOpen;},get stap(){return stap;},get view(){return view;},EV,LES,scene,kabel,pasToe,
 get S(){return S;},rapportTekst,bestand,voortgang,stand,bewaar,openDetail,closeDetail,renderLessen,renderVragen,zetKoppen,les,VRAGEN,ALLE_VRAGEN,toonNieuw,syncVragen,popup,get popOpen(){return popOpen;},get scrollLengte(){return scrollLengte();},get strookLabs(){return strookLabs;}};
let rt2; addEventListener('resize',()=>{ clearTimeout(rt2); rt2=setTimeout(()=>{ if(tlOpen&&!seqActive){ herschik(); tekenBocht(false); } },150); });
if(document.fonts&&document.fonts.load){ document.fonts.load("400 15px 'Playfair Display'"); document.fonts.load("700 15px 'Playfair Display'"); document.fonts.load("400 12px Inter"); }
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ scene.layout(); if(tlOpen&&!seqActive){ meetKey=''; herschik(); tekenBocht(false); } });
if('ResizeObserver' in window){ let ro; new ResizeObserver(()=>{ clearTimeout(ro); ro=setTimeout(()=>scene.layout(),80); }).observe($('#overzicht')); }
})();
