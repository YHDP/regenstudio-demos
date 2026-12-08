/* gemaakt door bouw-site.py uit kennisbank-demo/index.html; niet met de hand aanpassen */
(function(){
const KB=window.KB, ICON=window.KB_ICONEN||{}, $=s=>document.querySelector(s), main=$("#main");
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SP=Object.fromEntries(KB.sporen.map(s=>[s.id,s])), FAM=Object.fromEntries(KB.families.map(f=>[f.id,f]));
const LES=Object.fromEntries(KB.lessen.map(l=>[l.id,l])), EV=Object.fromEntries(KB.gebeurtenissen.map(e=>[e.id,e]));
const TOOL=Object.fromEntries(KB.tools.map(t=>[t.id,t])), CAT=Object.fromEntries(KB.categorieen.map(c=>[c.id,c]));
// the tools of a moment and of a lesson, from the links each tool carries (gereedschap.yaml and artefacten.yaml, built by maak-site.py)
const TOOLS_BIJ={m:{},l:{}};KB.tools.forEach(t=>{(t.momenten||[]).forEach(g=>(TOOLS_BIJ.m[g]=TOOLS_BIJ.m[g]||[]).push(t));(t.lessen||[]).forEach(x=>(TOOLS_BIJ.l[x]=TOOLS_BIJ.l[x]||[]).push(t))});
const toolLinks=ts=>ts&&ts.length?`<div class="oog" style="margin-top:22px">Gereedschap hierbij</div><div class="toollinks">${ts.map(t=>`<button type="button" data-tool="${esc(t.id)}">${lijn("toolbox")}<span>${esc(t.titel)}</span>${t.pagina||t.pdf?`<small>direct te openen</small>`:""}</button>`).join("")}</div>`:"";
const ORDE=KB.sporen.filter(s=>!s.reis).map(s=>s.id);
const PERS=Object.fromEntries((KB.personen||[]).map(p=>[p.act,p]));
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
let modus="alles"; try{modus=localStorage.getItem("kb-modus")||"alles"}catch(e){}
/* an interview sheet in the demo's shape (maak-blad-demo.py puts window.KB_BLAD beside window.KB): the reader sees everything (intern too),
   gets his own moments, lessons, tools and open questions, a comment field on every surface and one report. Without KB_BLAD the demo is unchanged */
const BLAD=window.KB_BLAD||null;
if(BLAD)modus="alles";
const MIJN=BLAD?{m:new Set(BLAD.momenten),g:new Set(BLAD.gesprek||[]),l:new Set(BLAD.lessen),t:new Set(BLAD.tools)}:null;
// a moment of the reader's: he was there, or his interview added to it (BLAD.gesprek)
const jijTag=id=>MIJN.g.has(id)?`<span class="jij">uit ons gesprek</span>`:`<span class="jij">jij was erbij</span>`;
// the sheet's own comments: moments, lessons, tools, questions, storylines and one general field; the timeline is the knowledge base's own, read-only
const OP={moment:{},les:{},tool:{},vraag:{},thema:{},verslag:{},algemeen:""};
let opslagKapot=false;
if(BLAD){try{const b=JSON.parse(localStorage.getItem(BLAD.sleutel)||"null");if(b&&typeof b==="object"){["moment","les","tool","vraag","thema","verslag"].forEach(k=>{if(b[k]&&typeof b[k]==="object")OP[k]=b[k]});if(typeof b.algemeen==="string")OP.algemeen=b.algemeen}}catch(e){}}
const MND=["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"];
function datum(e){const d=e.datum||"";const[j,m,dg]=d.split("-");if(!j)return"";
 if(e.precisie==="dag"&&dg)return`${+dg} ${MND[+m-1]} ${j}`;if((e.precisie==="maand"||e.precisie==="dag")&&m)return`${MND[+m-1]} ${j}`;return j}
const zichtbaar=e=>!!e&&(modus==="alles"||e.publiek||!!e.pv);
// an intern moment with an approved public version (pv, memo 0934): Publiek shows that title and summary only, and no photos
const pvZet=()=>KB.gebeurtenissen.forEach(e=>{if(!e.pv)return;e._eigen=e._eigen||{titel:e.titel,samenvatting:e.samenvatting,fotos:e.fotos};Object.assign(e,modus==="alles"?e._eigen:{...e.pv,fotos:[]})});
const toolZichtbaar=t=>modus==="alles"||t.status!=="intern";
const eerste=t=>{t=String(t||"");const m=t.match(/^.*?[.!?](\s|$)/);return(m?m[0]:t).trim()};
const kort=(t,n)=>{t=String(t||"");if(t.length<=n)return t;const c=t.slice(0,n);return c.slice(0,c.lastIndexOf(" "))+" …"};
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
const LIJN={
 tijdlijn:'<svg viewBox="0 0 24 24"><path d="M4 12h16"/><circle cx="7" cy="12" r="2.2"/><circle cx="13" cy="12" r="2.2"/><circle cx="19" cy="12" r="1.6"/><path d="M7 5v4M13 15v4"/></svg>',
 lessen:'<svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/><path d="M9.5 19h5M10.5 21.5h3"/></svg>',
 toolbox:'<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M3 13h18M11 12v2h2v-2"/></svg>',
 rapport:'<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
 ai:'<svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/></svg>',
 download:'<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
 vraag:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01"/></svg>',
 agenda:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/></svg>'};
const lijn=id=>`<span class="ic">${LIJN[id]}</span>`;
const tri='<svg viewBox="0 0 24 24"><path d="M12 4 L21 20 L3 20 Z" fill="currentColor"/></svg>';
const ic=(id,px)=>`<span class="ic" style="width:${px}px;height:${px}px">${ICON[id]||tri}</span>`;
const bol=(id,kleur,px,ipx)=>`<span class="bol" style="--k:${kleur};width:${px}px;height:${px}px">${ic(id,ipx)}</span>`;
// the timeline as a page of its own (also the frame on a theme page), or inside the knowledge base: on a sheet, and in the review mode,
// where the review bar stays on top and a moment's comment opens over the timeline (memo 2026-12-01_0946_mac M2)
const tlBestand=(sporen,focus,extra)=>"tijdlijn.html"+(sporen&&sporen.length?"#sporen="+sporen.join(",")+(focus?"&focus="+encodeURIComponent(focus):"")+(extra||""):"");
const tl=(sporen,focus,extra)=>{if(!BLAD&&!RV)return tlBestand(sporen,focus,extra);
 const q=new URLSearchParams({...(sporen&&sporen.length?{sporen:sporen.join(",")}:{}),...(focus?{focus}:{})});new URLSearchParams(extra||"").forEach((v,k)=>q.set(k,v));
 return"#/tijdlijn"+(q.toString()?"?"+q:"")};
const lesVan=id=>KB.lessen.filter(l=>(l.sporen||[]).includes(id));
const lesEigen=id=>KB.lessen.filter(l=>(l.sporen||[])[0]===id); // a lesson belongs to its first storyline; the rest it only touches (Yvo, 25-11)
const momVan=id=>KB.gebeurtenissen.filter(e=>zichtbaar(e)&&(e.sporen||[]).includes(id));
const bg=src=>src?`style="background-image:url('${esc(src)}')"`:"";
function parse(){const h=location.hash.replace(/^#\/?/,"");const[pad,q]=h.split("?");return{seg:pad.split("/").filter(Boolean),p:new URLSearchParams(q||"")}}
function setNav(r){document.querySelectorAll("#nav a").forEach(a=>a.classList.toggle("aan",a.dataset.r===r));const n=$("#nav"),a=n&&n.querySelector("a.aan");if(a&&n.scrollWidth>n.clientWidth){const r=a.getBoundingClientRect(),q=n.getBoundingClientRect();if(r.left<q.left)n.scrollLeft-=q.left-r.left+8;else if(r.right>q.right)n.scrollLeft+=r.right-q.right+8}}  // phone: scroll only as far as needed to show the lit item
function setModus(){document.querySelectorAll("#modus button").forEach(b=>b.classList.toggle("aan",b.dataset.m===modus))}
function vbKaart(e,kleur,sid){const f=(e.fotos||[])[0];
 return`<a class="vbkaart" data-item="moment:${esc(e.id)}" href="${tl(e.sporen&&e.sporen.length?e.sporen:[sid],e.id)}"${BLAD||RV?` data-mom="${esc(e.id)}"`:""} style="--k:${kleur}"><span class="bl" ${f?bg(f.src):""}>${f?"":ic(sid,26)}</span><span><small class="num">${esc(datum(e))}${BLAD&&MIJN.m.has(e.id)?jijTag(e.id):""}${BLAD&&ja(OP.moment,e.id)?`<span class="optag">opmerking</span>`:""}</small><b>${esc(e.titel)}</b><span>${esc(kort(e.samenvatting,150))}</span></span></a>`}

function zetAI(){}

/* ================= home ================= */
let famOpen=null;
// the six hand-picked photos of KB.held (maak-site.py HELD); a sheet or an older build without them falls back to the moments with photos
function introMomenten(){const held=(KB.held||[]).map(h=>EV[h.id]&&{e:EV[h.id],src:h.src,kort:h.kort}).filter(x=>x&&zichtbaar(x.e));if(held.length)return held;
 const met=KB.gebeurtenissen.filter(e=>zichtbaar(e)&&e.datum&&(e.fotos||[]).length).sort((a,b)=>a.datum.localeCompare(b.datum));
 const n=Math.min(6,met.length);return Array.from({length:n},(_,i)=>met[Math.round(i*(met.length-1)/Math.max(1,n-1))]).map(e=>({e,src:e.fotos[0].src}))}
/* ---------- the network on the front page: NetPuls (lab voorpagina net-puls.js, rounds 2 and 3, c10; inline for the CSP and the sheets) ----------
   Reads the network from the SVG itself: [data-kabel] a cable (data-naar the node where a pulse arrives, data-langs the nodes it passes,
   data-bron "elke,start" in seconds when current comes on its own, data-dan the cable a data pulse goes on to), [data-knoop] a node
   (data-xy its centre, data-tap its tap on the cable, data-verdeel the cables the station feeds in turn), [data-stub] a short branch.
   A pulse is a yellow piece of cable inside the petrol cable; a node scales briefly as current passes (pure-scale pulse, no glow).
   opt.data sends blue data pulses along the rides; opt.piek is the sunny peak: every [data-piek] cable sends yellow to the station, which
   feeds the surplus back to Stedin, and those pulses carry a plus. Still under prefers-reduced-motion, off screen and after "Beweging stoppen". */
const NetPuls=(()=>{let nu=null;
 function start(svg,opt){if(nu)nu.weg();nu=null;
  opt=Object.assign({snelheid:210,segment:44,tekenen:1.2},opt||{});
  const laag=svg.querySelector(".vp-stroomlaag"), knopen={}, stubs={}, kabels={};
  svg.querySelectorAll("[data-knoop]").forEach(g=>{knopen[g.dataset.knoop]=g});
  svg.querySelectorAll("[data-stub]").forEach(p=>{stubs[p.dataset.stub]=p});
  svg.querySelectorAll("[data-kabel]").forEach(p=>{const L=p.getTotalLength(), taps=[];
   (p.dataset.langs||"").split(/\s+/).filter(Boolean).forEach(k=>{const g=knopen[k];if(!g)return;
    const[tx,ty]=(g.dataset.tap||g.dataset.xy).split(",").map(Number);let best=0,bd=Infinity;
    for(let s=0;s<=L;s+=1.5){const q=p.getPointAtLength(s), d=(q.x-tx)**2+(q.y-ty)**2;if(d<bd){bd=d;best=s}}
    taps.push({k,len:best})});
   taps.sort((a,b)=>a.len-b.len);kabels[p.dataset.kabel]={p,L,taps,naar:p.dataset.naar||null}});
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){svg.classList.add("vp-stil");return null}
  // the network draws itself once
  const basis=svg.querySelectorAll(".vp-kabel");
  basis.forEach(p=>{const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=L;p.getBoundingClientRect();
   p.style.transition=`stroke-dashoffset ${opt.tekenen}s cubic-bezier(.4,0,.2,1)`;p.style.strokeDashoffset=0});
  setTimeout(()=>basis.forEach(p=>{p.style.strokeDasharray="";p.style.transition=""}),opt.tekenen*1000+60);
  function puls(id){const g=knopen[id];if(!g)return;g.classList.remove("vp-puls");void g.getBBox();g.classList.add("vp-puls");
   const st=stubs[id];if(st){st.classList.remove("vp-aan");void st.getBBox();st.classList.add("vp-aan")}}
  const ronde={};
  function verdeel(id){const g=knopen[id];if(!g||!g.dataset.verdeel)return;const uit=g.dataset.verdeel.split(/\s+/), i=ronde[id]||0;
   ronde[id]=(i+1)%uit.length;wachtrij.push({op:tijd+.15,kabel:uit[i]})}
  const vlucht=[];
  function stuur(id,soort){const k=kabels[id];if(!k)return;soort=soort||"stroom";const el=k.p.cloneNode(false);
   ["data-kabel","data-naar","data-langs","data-bron","data-dan","data-piek","data-van","id","style"].forEach(a=>el.removeAttribute(a));
   const seg=soort==="data"?(opt.data.segment||22):opt.segment;
   el.setAttribute("class",soort==="data"?"vp-stroom vp-data":"vp-stroom");
   el.style.strokeDasharray=`${seg} ${k.L+seg}`;el.style.strokeDashoffset=seg;laag.appendChild(el);
   let plus=null;
   if(soort==="piek"&&P&&P.plus&&id===P.uit){plus=document.createElementNS("http://www.w3.org/2000/svg","g");plus.setAttribute("class","vp-plusje");
    plus.innerHTML='<circle r="11"/><path d="M-5.5,0H5.5M0,-5.5V5.5"/>';laag.appendChild(plus)}
   vlucht.push({k,el,s:0,ti:0,aan:false,soort,seg,plus})}
  // the sunny peak: every producer at once, and the station feeds back to the grid
  const P=opt.piek, piekKabels=[];
  let piekVan=-1,piekTot=-1,piekVolgende=P?opt.tekenen+P.begin:Infinity,laatsteUit=-1;
  if(P)svg.querySelectorAll("[data-piek]").forEach(p=>piekKabels.push({id:p.dataset.kabel,van:p.dataset.van}));
  function piek(){piekVan=tijd;piekTot=tijd+P.duur;svg.classList.add("vp-piek");
   for(let w=0;w<P.golven;w++)piekKabels.forEach(c=>wachtrij.push({op:tijd+w*P.tussen,kabel:c.id,soort:"piek",van:c.van}))}
  const piekAan=()=>tijd>=piekVan&&tijd<piekTot;
  // blue data: the rides in turn, onwards via data-dan
  const DT=opt.data;let dataVolgende=DT?opt.tekenen+DT.begin:Infinity,dataRit=0;
  const bronnen=[];
  Object.entries(kabels).forEach(([id,k])=>{if(!k.p.dataset.bron)return;const[elke,begin]=k.p.dataset.bron.split(",").map(Number);
   bronnen.push({id,elke,volgende:opt.tekenen+(begin||0),van:k.p.dataset.van})});
  const wachtrij=[];
  let tijd=0,vorige=null,raf=0,zichtbaar=true,dicht=false;
  function stap(t){const dt=vorige==null?0:Math.min(.05,(t-vorige)/1000);vorige=t;tijd+=dt;
   bronnen.forEach(b=>{if(tijd>=b.volgende){b.volgende+=b.elke;if(piekAan())return;if(b.van)puls(b.van);stuur(b.id)}});
   if(tijd>=piekVolgende){piekVolgende+=P.elke;piek()}
   if(piekTot>=0&&tijd>=piekTot){piekTot=-1;svg.classList.remove("vp-piek")}
   if(tijd>=dataVolgende){dataVolgende+=DT.elke;stuur(DT.ritten[dataRit],"data");dataRit=(dataRit+1)%DT.ritten.length}
   for(let i=wachtrij.length-1;i>=0;i--){const w=wachtrij[i];if(tijd>=w.op){if(w.van)puls(w.van);stuur(w.kabel,w.soort);wachtrij.splice(i,1)}}
   for(let i=vlucht.length-1;i>=0;i--){const v=vlucht[i];v.s+=opt.snelheid*dt;v.el.style.strokeDashoffset=v.seg-v.s;
    if(v.plus){const q=v.el.getPointAtLength(Math.max(0,Math.min(v.k.L,v.s-v.seg/2)));v.plus.setAttribute("transform",`translate(${q.x},${q.y})`)}
    while(v.soort!=="data"&&v.ti<v.k.taps.length&&v.s>=v.k.taps[v.ti].len){puls(v.k.taps[v.ti].k);v.ti++}
    if(!v.aan&&v.s>=v.k.L){v.aan=true;
     if(v.soort==="data"){if(v.k.p.dataset.dan)stuur(v.k.p.dataset.dan,"data");if(v.k.naar)puls(v.k.naar)}
     else if(v.soort==="piek"){if(v.k.naar)puls(v.k.naar);
      // the station passes the surplus on to the grid, no more often than every 0.3 s
      if(v.k.naar===P.naar&&tijd-laatsteUit>.3){laatsteUit=tijd;wachtrij.push({op:tijd+.1,kabel:P.uit,soort:"piek"})}}
     else if(v.k.naar){puls(v.k.naar);verdeel(v.k.naar)}}
    if(v.s>=v.k.L+v.seg){v.el.remove();if(v.plus)v.plus.remove();vlucht.splice(i,1)}}
   raf=requestAnimationFrame(stap)}
  const speel=()=>{if(!raf&&!dicht&&zichtbaar&&!document.hidden&&svg.isConnected){vorige=null;raf=requestAnimationFrame(stap)}};
  const stop=()=>{cancelAnimationFrame(raf);raf=0};
  const zicht=()=>document.hidden?stop():speel();
  document.addEventListener("visibilitychange",zicht);
  const io="IntersectionObserver" in window?new IntersectionObserver(e=>{zichtbaar=e[0].isIntersecting;zichtbaar?speel():stop()}):null;
  if(io)io.observe(svg);
  speel();
  return nu={stop:()=>{dicht=true;stop()},speel:()=>{dicht=false;speel()},weg:()=>{stop();document.removeEventListener("visibilitychange",zicht);if(io)io.disconnect()}}}
 return{start,stop:()=>nu&&nu.stop(),speel:()=>nu&&nu.speel()}})();
/* ---------- the smart layer: three animation proposals on the front-page map (memo 2026-12-01_1457_mac), review mode only ----------
   Only what website/controle-slimme-laag/feiten.md supports: the price plan (since May 2024), a GOPACS call (first calls November 2025,
   rare, on hold since November 2026), the local limit at one pavilion's sauna (since winter 2025), and the layered control since summer 2026
   (tariffs and limits go down, each pavilion's own system sets its setpoints; the battery gets its setpoint from the station).
   No market trading all day, no data centre as the brain, no measured day profile. Each proposal says it is a sketch. Solid colours, no glow. */
const SlimLaag=(()=>{let nu=null;const NS="http://www.w3.org/2000/svg";
 const PAD={pop:"M118,-592 L118,-430 L60,-97 L10,-30 L0,0",bat:"M0,0 L-78,-52",aloha:"M0,0 L-19,-29 L-114,-420 L-188,-420",
  shore:"M0,0 L-19,-29 L-91,-326 L-166,-326",pav:"M0,0 L-19,-29 L-124,-462 L-71,-484",stad:"M0,0 L-189,68 L-151,224"};
 const om=d=>{const p=d.slice(1).split(" L");return"M"+p.reverse().join(" L")};
 function start(held,soort){if(nu)nu.weg();nu=null;
  const svg=held.querySelector(".vp-net"),paneel=held.querySelector(".vp-slim");if(!svg||!paneel||!MAAK[soort])return null;
  const laag=svg.querySelector(".vp-stroomlaag"),boven=document.createElementNS(NS,"g");boven.setAttribute("class","vp-slimtop");
  svg.querySelector(".vp-raam").appendChild(boven);
  const lading=svg.querySelector(".vp-lading"),lad0=lading&&lading.getAttribute("width");
  const vlucht=[],klok=[];let tijd=0,vorige=null,raf=0,dicht=false,zichtbaar=true,niveau=.5,doel=.5;
  const H={svg,paneel,boven,netNaam,
   el(tag,attr,ouder){const e=document.createElementNS(NS,tag);Object.entries(attr||{}).forEach(([k,v])=>e.setAttribute(k,v));(ouder||boven).appendChild(e);return e},
   // a pulse along a path in map coordinates: yellow current or blue data, as in NetPuls; klaar runs on arrival
   puls(d,soort,klaar){const e=H.el("path",{d,class:"vp-stroom vp-sl"+(soort==="data"?" vp-data":soort==="grens"?" vp-sl-grens":"")},laag),L=e.getTotalLength(),seg=soort==="stroom"?40:20;
    e.style.strokeDasharray=`${seg} ${L+seg}`;e.style.strokeDashoffset=seg;vlucht.push({e,L,seg,s:0,klaar})},
   knoop(k){const g=svg.querySelector(`[data-knoop="${k}"]`);if(!g)return;g.classList.remove("vp-puls");void g.getBBox();g.classList.add("vp-puls")},
   xy:k=>svg.querySelector(`[data-knoop="${k}"]`).dataset.xy.split(",").map(Number),
   na(t,f){klok.push({t:tijd+t,f})},
   batterij(f,direct){doel=Math.max(.08,Math.min(1,f));if(direct)niveau=doel},
   get tijd(){return tijd}};
  const v=MAAK[soort](H);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){if(v.stil)v.stil();zet();return nu={stop(){},speel(){},weg}}
  function zet(){if(lading)lading.setAttribute("width",(2+22*niveau).toFixed(1))}
  function stap(t){if(!svg.isConnected){weg();return}const dt=vorige==null?0:Math.min(.05,(t-vorige)/1000);vorige=t;tijd+=dt;
   for(let i=klok.length-1;i>=0;i--)if(tijd>=klok[i].t){const f=klok[i].f;klok.splice(i,1);f()}
   if(v.tik)v.tik(dt);
   niveau+=(doel-niveau)*Math.min(1,dt*1.4);zet();
   for(let i=vlucht.length-1;i>=0;i--){const p=vlucht[i];p.s+=260*dt;p.e.style.strokeDashoffset=p.seg-p.s;
    if(p.klaar&&p.s>=p.L){const k=p.klaar;p.klaar=null;k()}
    if(p.s>=p.L+p.seg){p.e.remove();vlucht.splice(i,1)}}
   raf=requestAnimationFrame(stap)}
  const speel=()=>{if(!raf&&!dicht&&zichtbaar&&!document.hidden&&svg.isConnected){vorige=null;raf=requestAnimationFrame(stap)}};
  const stop=()=>{cancelAnimationFrame(raf);raf=0};
  const zicht=()=>document.hidden?stop():speel();
  document.addEventListener("visibilitychange",zicht);
  const io="IntersectionObserver" in window?new IntersectionObserver(e=>{zichtbaar=e[0].isIntersecting;zichtbaar?speel():stop()}):null;
  if(io)io.observe(svg);
  function weg(){stop();document.removeEventListener("visibilitychange",zicht);if(io)io.disconnect();boven.remove();
   vlucht.forEach(p=>p.e.remove());if(lading&&lad0)lading.setAttribute("width",lad0);svg.classList.remove("vp-zakt","vp-sl-stedinaf")}
  if(v.begin)v.begin();speel();
  return nu={stop:()=>{dicht=true;stop()},speel:()=>{dicht=false;speel()},weg}}
 const MAAK={
  // 1, de reeks: the layer rises step by step while the current dips, then sinks again; three documented chains in turn
  "1"(H){const naam=H.netNaam("aloha");
   const S=[{wat:"Prijs",status:"Loopt sinds mei 2024.",stappen:["De prijzen voor morgen worden voorspeld.","Het energiebeheer plant de batterij en koopt in.","Het schema gaat naar de batterij en blijft staan."],
     fx:[()=>H.puls(om(PAD.pop),"data",()=>H.knoop("cs")),()=>reken(true),()=>H.puls(PAD.bat,"data",()=>{H.knoop("bat");H.batterij(.9)})]},
    {wat:"Netbeheerder",status:"Eerste afroepen november 2025, daarna zelden; sinds november 2026 stil tot een nieuw contract.",stappen:["Stedin vraagt via GOPACS om minder afname.","Het energiebeheer beperkt de stroom uit het Stedin-net.","De batterij voedt zolang het strand."],
     fx:[()=>{H.knoop("stedin");H.puls(om(PAD.pop),"data",()=>H.knoop("cs"))},()=>{reken(true);H.svg.classList.add("vp-sl-stedinaf")},
      ()=>{H.batterij(.3);[0,.5,1,1.5].forEach(t=>H.na(t,()=>H.puls(om(PAD.bat),"stroom",()=>{H.knoop("cs");H.puls(t%1?PAD.stad:PAD.pav,"stroom")})))}]},
    {wat:"Eigen grens",status:"Loopt sinds de winter van 2025, bij één paviljoen.",stappen:[`De aansluiting van ${naam} zit te lang boven de grens.`,"Het energiebeheer zet een relais om.","Alleen de sauna gaat uit, het verbruik zakt."],
     fx:[()=>grens(true),()=>{reken(true);H.puls(PAD.aloha,"data",()=>H.knoop("aloha"))},()=>{grens(false);sauna(true)}]}];
   let ring=null,gr=null,tag=null,i=0;const VOLG=[0,2,0,2,1];// the GOPACS call is rare in reality: one round in five
   function reken(aan){if(aan&&!ring)ring=H.el("circle",{class:"vp-sl-reken",r:36,cx:0,cy:0});if(!aan&&ring){ring.remove();ring=null}}
   function grens(aan){const[x,y]=H.xy("aloha");if(aan&&!gr)gr=H.el("circle",{class:"vp-sl-grensring",r:22,cx:x,cy:y});if(!aan&&gr){gr.remove();gr=null}}
   function sauna(aan){const[x,y]=H.xy("aloha");if(aan&&!tag){tag=H.el("g",{class:"vp-sl-tag",transform:`translate(${x},${y+40})`});tag.innerHTML='<rect x="-46" y="-15" width="92" height="28" rx="14"/><text y="5" text-anchor="middle">sauna uit</text>'}if(!aan&&tag){tag.remove();tag=null}}
   H.paneel.innerHTML=`<p class="vp-sl-kop"><b>De slimme laag</b><span class="vp-sl-wat"></span></p><ol class="vp-sl-stap"><li></li><li></li><li></li></ol><p class="vp-sl-status"></p><p class="vp-sl-noot">Schets, geen meting.</p>`;
   const li=[...H.paneel.querySelectorAll("li")];
   function vul(s){H.paneel.querySelector(".vp-sl-wat").textContent=s.wat;li.forEach((l,j)=>{l.textContent=s.stappen[j];l.classList.remove("aan")});H.paneel.querySelector(".vp-sl-status").textContent=s.status}
   function ronde(){const s=S[VOLG[i]];i=(i+1)%VOLG.length;vul(s);H.batterij(.55);
    H.na(.1,()=>H.paneel.classList.add("op"));H.na(.6,()=>H.svg.classList.add("vp-zakt"));
    [1.1,3.4,5.7].forEach((t,j)=>H.na(t,()=>{li[j].classList.add("aan");s.fx[j]()}));
    H.na(9.6,()=>{H.svg.classList.remove("vp-zakt","vp-sl-stedinaf");reken(false);grens(false);sauna(false)});
    H.na(10.4,()=>H.paneel.classList.remove("op"));H.na(12.6,ronde)}
   return{begin:()=>H.na(2,ronde),stil(){vul(S[0]);li.forEach(l=>l.classList.add("aan"));H.paneel.classList.add("op")}}},
  // 2, de zenuwbanen: the fibre as a nervous system; measurements go up, limits and tariffs go down; a small dial is a setpoint
  "2"(H){const doelen=["bat","aloha"],wijzer={},hoek={};
   H.paneel.innerHTML=`<p class="vp-sl-kop"><b>Het zenuwstelsel</b><span class="vp-sl-wat">Glasvezel</span></p>
    <p class="vp-sl-tekst">Meetwaarden gaan naar het station, grenzen gaan terug. Het wijzertje is een setpoint: de batterij krijgt het van het station, ${esc(H.netNaam("aloha"))} zet het zelf.</p>
    <p class="vp-sl-status">Glasvezel sinds 2021, sturing sinds 2024, gelaagd sinds de zomer van 2026.</p><p class="vp-sl-noot">Schets, geen meting.</p>`;
   Object.entries({bat:PAD.bat,aloha:PAD.aloha,pop:PAD.pop}).forEach(([k,d])=>H.el("path",{d,class:"vp-sl-zenuw"},H.svg.querySelector(".vp-stroomlaag")));
   const plek={bat:[-52,-84],aloha:[-150,-452]};
   doelen.forEach(k=>{const[x,y]=plek[k],g=H.el("g",{class:"vp-sl-meter",transform:`translate(${x},${y})`});
    g.innerHTML='<circle r="13"/><line x1="0" y1="0" x2="0" y2="-9"/>';wijzer[k]=g.querySelector("line");hoek[k]=0;draai(k,-40+Math.random()*80)});
   function draai(k,a){hoek[k]=a;wijzer[k].style.transform=`rotate(${a}deg)`}
   let n=0,t=0,pt=4;
   function rit(){const k=doelen[n%doelen.length];n++;
    H.puls(om(PAD[k]),"data",()=>{H.knoop("cs");
     H.puls(PAD[k],"grens",()=>{H.knoop(k);if(k==="bat"){const a=-70+Math.random()*140;draai(k,a);H.batterij(.5+a/200)}
      else{draai(k,hoek[k]+(Math.random()<.5?-30:30));H.na(.7,()=>draai(k,-50+Math.random()*100))}})})}
   return{begin:()=>{H.paneel.classList.add("op");H.na(1.2,rit)},tik(dt){t+=dt;pt-=dt;if(t>=2.1){t=0;rit()}if(pt<=0){pt=7;H.puls(om(PAD.pop),"data",()=>H.knoop("cs"))}},stil(){H.paneel.classList.add("op")}}},
  // 3, de dag van de batterij: sample prices for one day; the plan made the day before charges when cheap and delivers when dear
  "3"(H){const P=[[0,.46],[2,.36],[4,.34],[6,.52],[8,.78],[10,.5],[12,.3],[14,.26],[16,.46],[18,.86],[20,.8],[22,.56],[24,.46]];
   const laden=[[2,5],[11,15]],leveren=[[7,9],[17.5,21]],W=248,Hh=64,x=u=>u/24*W,y=p=>Hh-p*Hh;
   const lijn="M"+P.map(([u,p])=>`${x(u).toFixed(1)},${y(p).toFixed(1)}`).join(" L");
   const blok=(b,c)=>b.map(([a,z])=>`<rect class="${c}" x="${x(a)}" y="${Hh+4}" width="${x(z)-x(a)}" height="9" rx="2"/>`).join("");
   H.paneel.innerHTML=`<p class="vp-sl-kop"><b>Dag van de batterij</b><span class="vp-sl-wat num">00:00</span></p>
    <svg class="vp-sl-dag" viewBox="-2 -4 ${W+4} ${Hh+34}" aria-hidden="true"><path class="vp-sl-prijs" d="${lijn}"/>${blok(laden,"vp-sl-laad")}${blok(leveren,"vp-sl-lever")}<text class="vp-sl-bt" x="${x(13)}" y="${Hh-1}" text-anchor="middle">laden</text><text class="vp-sl-bt" x="${x(19.25)}" y="${Hh+24}" text-anchor="middle" dy="-${Hh-2}">leveren</text>
     ${[0,6,12,18,24].map(u=>`<text x="${x(u)}" y="${Hh+28}" text-anchor="${u?u===24?"end":"middle":"start"}">${u}</text>`).join("")}<line class="vp-sl-nu" x1="0" y1="-4" x2="0" y2="${Hh+13}"/></svg>
    <p class="vp-sl-status">Laden als het goedkoop is, leveren als het duur is: sinds mei 2024 een dag vooruit gepland.</p><p class="vp-sl-noot">Voorbeeldprijzen, geen gemeten dagprofiel.</p>`;
   const nuL=H.paneel.querySelector(".vp-sl-nu"),klok=H.paneel.querySelector(".vp-sl-wat");
   let u=6,t=0;const in_=(b,u)=>b.some(([a,z])=>u>=a&&u<z);
   function zet(u){nuL.setAttribute("transform",`translate(${x(u)},0)`);const h=Math.floor(u),m=Math.floor((u-h)*60/15)*15;klok.textContent=`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`}
   return{begin(){H.paneel.classList.add("op");zet(u)},
    tik(dt){u=(u+dt*24/22)%24;zet(u);t+=dt;if(t<.55)return;t=0;
     if(in_(laden,u)){H.puls(PAD.bat,"stroom",()=>{H.knoop("bat");H.batterij(H_niveau(+.09))})}
     else if(in_(leveren,u)){H.puls(om(PAD.bat),"stroom",()=>{H.knoop("cs");H.batterij(H_niveau(-.09))})}},
    stil(){u=19;zet(u);H.paneel.classList.add("op")}};
   function H_niveau(d){H._n=Math.max(.08,Math.min(1,(H._n==null?.5:H._n)+d));return H._n}}};
 return{start,stop:()=>nu&&nu.stop(),speel:()=>nu&&nu.speel(),weg:()=>{if(nu)nu.weg();nu=null}}})();
// the pavilions on the map carry their names only in Alles of the review build (KB.netnamen); Publiek and the open build name their role (decision A, 30-11)
const NETROL={hito:"Paviljoen",shore:"Paviljoen",aloha:"Paviljoen",stadion:"Evenemententerrein"};
const netNaam=k=>(modus==="alles"&&KB.netnamen&&KB.netnamen[k])||NETROL[k];
let netStil=false;
// wide screens: the map fills the hero behind the text; narrow screens: the map sits under the text, cropped to the network
function netPas(){const held=$(".vp-held");if(!held)return;const svg=held.querySelector(".vp-net"),raam=svg.querySelector(".vp-raam"),voet=held.querySelector(".vp-kaartvoet"),cs=svg.querySelector('[data-knoop="cs"]');
 const rb=$("#revbalk");held.style.setProperty("--vp-rv",(rb?rb.offsetHeight:0)+"px");
 if(innerWidth<=1000){svg.setAttribute("viewBox",innerWidth<=600?"-560 -650 1060 1060":"-560 -660 1100 1120");svg.setAttribute("preserveAspectRatio","xMidYMid meet");raam.setAttribute("transform","");voet.style.left="";return}
 const sl=held.querySelector(".vp-slim");
 svg.setAttribute("viewBox","0 0 1600 900");svg.setAttribute("preserveAspectRatio","xMaxYMid slice");// narrower than 16:9 crops the empty left, never the labels on the right
 raam.setAttribute("transform","translate(1280,470) scale(.66)");
 {const tr=held.querySelector(".tekst").getBoundingClientRect(),sr=svg.getBoundingClientRect(),sc=Math.max(sr.width/1600,sr.height/900);let links=Infinity,rechts=-Infinity;
  const dk=$("#rdock"),dr=dk&&dk.getBoundingClientRect();let ruimte=Infinity;
  svg.querySelectorAll(".vp-labels .vp-lbl,.vp-labels .vp-sub,.vp-plaats").forEach(e=>{const b=e.getBoundingClientRect();if(!b.width||b.left>sr.right)return;rechts=Math.max(rechts,b.right);
   if(dr&&dr.width&&b.bottom>dr.top-6&&b.top<dr.bottom&&b.right<dr.left+4)ruimte=Math.min(ruimte,dr.left-8-b.right);
   if(e.classList.contains("vp-lbl")&&b.bottom>tr.top&&b.top<tr.bottom)links=Math.min(links,b.left)});
  // never push a label under the comment counter or off the right edge
  const dx=Math.min(tr.right+14-links,sr.right-10-rechts,ruimte);if(dx>0)raam.setAttribute("transform",`translate(${(1280+dx/sc).toFixed(1)},470) scale(.66)`)}
 // the legend centred under the compactstation, inside the screen, clear of the text column and of the comment counter at the bottom right
 const r=cs.getBoundingClientRect(),h=held.getBoundingClientRect(),t=held.querySelector(".tekst").getBoundingClientRect(),w=voet.offsetWidth/2,d=$("#rdock"),rechts=d?d.offsetWidth+36:16;
 voet.style.left=Math.min(Math.max(r.left+r.width/2-h.left,t.right-h.left+16+w),h.width-rechts-w)+"px";
 if(sl){const p=svg.querySelector('[data-knoop="pop"]').getBoundingClientRect(),l=p.right-h.left+18,b=Math.min(290,h.width-l-16);
  sl.classList.toggle("smal",b<240);Object.assign(sl.style,b>=190?{left:l+"px",top:p.bottom-h.top+40+"px",width:b+"px"}:{left:h.width-276+"px",top:"16px",width:"260px"});
  // no room above the solar panels: lift it, but never over the PoP label
  const z=svg.querySelector('[data-knoop="zon1"]').getBoundingClientRect(),boven=z.top-h.top-14-sl.offsetHeight;
  if(boven<parseFloat(sl.style.top))sl.style.top=Math.max(p.bottom-h.top+8,boven)+"px"}}
function netStart(){const held=$(".vp-held");if(!held)return;netPas();
 // with a smart-layer proposal chosen (review mode), the sunny peak rests so the layer carries the story; "nu" is unchanged
 const a=vpAnimatie(), k=$("[data-netstop]"), c=NetPuls.start(held.querySelector(".vp-net"),{data:{elke:1.7,begin:.6,segment:20,ritten:["k-data","k-haven","k-pav-terug","k-stad"]},
  piek:a==="nu"?{elke:16,begin:6,golven:3,tussen:.6,duur:6.5,naar:"cs",uit:"k-terug",plus:true}:null});
 SlimLaag.start(held,a);
 if(!c){if(k)k.hidden=true;return}
 if(netStil){c.stop();SlimLaag.stop()}if(k)k.textContent=netStil?"Beweging hervatten":"Beweging stoppen"}
// the project photos as examples from the storylines, under the storylines (memo 2026-12-01_1455_mac M3): each photo with the topic
// in its colour and the storyline its moment belongs to; a click opens that storyline
function verhaalFotos(){const ms=introMomenten();if(!ms.length)return"";
 const famVan=sid=>KB.families.find(f=>f.sporen.includes(sid));
 return`<div class="vp-vb"><h3>Uit de verhaallijnen</h3><p>Een paar momenten uit het project, met de verhaallijn waar ze bij horen.</p><div class="vp-fotos" role="group" aria-label="Momenten uit de verhaallijnen">${ms.map(({e,src,kort:kt})=>{const f=(e.fotos||[]).find(x=>x.src===src)||{};
  const sid=(e.sporen||[]).find(id=>SP[id]&&!SP[id].reis&&spIn(id)), s=sid&&SP[sid], fa=sid&&famVan(sid);
  const bij=`<span class="vp-ft" role="img" aria-label="${esc(f.bij||e.titel)}" ${bg(src)}></span><figcaption>${s?`<span class="vp-cat" style="--k:${fa?fa.kleur:s.kleur}"><svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 1 23 21H1Z" fill="currentColor"/></svg>${esc(fa?fa.titel:"")}</span><span class="vp-sp">${esc(s.titel)}</span>`:""}<span class="vp-wat"><small class="num">${esc(String(e.datum).slice(0,4))}</small>${esc(kt&&!e.pv?kt:e.titel)}</span></figcaption>`;
  return`<figure class="vp-foto">${s?`<a href="#/thema/${esc(sid)}">${bij}</a>`:bij}</figure>`}).join("")}</div></div>`}
// round 6 of the front page: three variants of the left column and, after memo 2026-12-01_1457_mac, variants of the animation.
// The switch in the header was removed (Desk R90, 1-12): the page shows A and the current animation; in the review mode
// ?vp=B&anim=1 in the address still opens one variant, for a later choice.
const VP_ANIMATIES=[["nu","zoals nu"],["1","1, de reeks"],["2","2, zenuwbanen"],["3","3, dag van de batterij"]];
function vpLees(){const q=new URLSearchParams(location.search);return{links:(q.get("vp")||"").toUpperCase(),anim:q.get("anim")}}
const vpVariant=()=>RV&&["A","B","C"].includes(vpLees().links)?vpLees().links:"A";
const vpAnimatie=()=>RV&&VP_ANIMATIES.some(a=>a[0]===vpLees().anim)?vpLees().anim:"nu";
function netSvg(){return` <svg class="vp-net" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
 <g class="vp-raam" transform="translate(1280,470) scale(.66)">
 <g class="vp-kaart vp-kaart--vol"><path class="vp-zand" d="M-649,190 L-585,-11 L-507,-259 L-440,-463 L-410,-608 L-308,-1100 L-130,-1100 L-103,-912 L-48,-526 L-4,-97 L-7,31 L-55,42 L-285,255 L-351,356 L-577,244 Z"/><path class="vp-land" d="M-130,-1100 L300,-1100 L329,-602 L415,267 L330,560 L229,490 L150,436 L60,215 L-351,356 L-285,255 L-55,42 L-7,31 L-4,-97 L-48,-526 L-103,-912 Z"/><path class="vp-pier" d="M-351,356 L-577,244 L-696,184 L-792,181"/><path class="vp-weg" d="M-118,-1100 L-88,-912 L-32,-526 L14,-97 L22,30 L80,190 L176,330"/><text class="vp-plaats" x="-600" y="-330" text-anchor="middle">Noordzee</text><text class="vp-plaats" x="-330" y="-120" text-anchor="middle">Strand</text><text class="vp-plaats" x="-300" y="440" text-anchor="middle">Buitenhaven</text><text class="vp-plaats" x="375" y="-330" text-anchor="middle">Eerste Haven</text><text class="vp-plaats" x="-95" y="300" text-anchor="middle">Noordelijk Havenhoofd</text><g class="vp-noord" transform="translate(-560,-470)"><g transform="rotate(-50)"><path d="M0,-26 L9,6 L0,0 L-9,6 Z"/></g><text x="0" y="40" text-anchor="middle">N</text></g></g>
 <path class="vp-stedin-band" d="M190,-80 L104,-30 L0,0"/><g class="vp-gepland-lijnen">
<path class="vp-plan-kabel" d="M-71,-484 L-200,-522 L-212,-568 L-104,-570 Z"/>
<path class="vp-plan-kabel" d="M-151,224 L-452,324"/>
</g><g class="vp-kabels">
<path class="vp-kabel" d="M190,-80 L104,-30 L0,0" data-kabel="k-stedin" data-naar="cs" data-van="stedin" data-bron="3.4,0.2"/>
<path class="vp-kabel" d="M92,-150 L62,-48 L0,0" data-kabel="k-zon1" data-naar="cs" data-van="zon1" data-bron="5.1,1.6" data-piek="1"/>
<path class="vp-kabel" d="M-78,-52 L0,0" data-kabel="k-bat-uit" data-naar="cs" data-van="bat" data-bron="7.3,3.0"/>
<path class="vp-kabel" d="M-71,-484 L0,-23 L0,0" data-kabel="k-kiosk" data-naar="cs" data-van="kiosk" data-bron="6.2,2.4" data-piek="1"/>
<path class="vp-kabel" d="M0,0 L-19,-29 L-124,-462 L-71,-484" data-kabel="k-pav" data-langs="hito shore aloha" data-dan="k-pav-terug"/>
<path class="vp-kabel" d="M0,0 L-189,68 L-151,224 L4,12" data-kabel="k-stad" data-langs="stadion volley sap" data-dan="k-data"/>
<path class="vp-kabel" d="M0,0 L162,386 L269,289 L270,61 L0,0" data-kabel="k-haven" data-langs="bc" data-dan="k-data"/>
<path class="vp-kabel vp-dubbel" d="M0,0 L-78,-52" data-kabel="k-bat-in" data-naar="bat"/>
<path class="vp-kabel vp-data" d="M0,0 L10,-30 L60,-97 L118,-430 L118,-592" data-kabel="k-data" data-naar="pop"/>
<path class="vp-kabel vp-dubbel" d="M-71,-484 L-124,-462 L-19,-29 L0,0" data-kabel="k-pav-terug" data-dan="k-data"/>
<path class="vp-kabel vp-dubbel" d="M0,0 L104,-30 L190,-80" data-kabel="k-terug" data-naar="stedin"/>
<path class="vp-kabel vp-dubbel" d="M-189,68 L0,0" data-kabel="k-p-stadion" data-naar="cs" data-van="stadion" data-piek="1"/>
<path class="vp-kabel vp-dubbel" d="M162,386 L0,0" data-kabel="k-p-bc" data-naar="cs" data-van="bc" data-piek="1"/>
<path class="vp-kabel vp-dubbel" d="M-152,-275 L-79,-275 L-19,-29 L0,0" data-kabel="k-p-hito" data-naar="cs" data-van="hito" data-piek="1"/>
<path class="vp-kabel vp-dubbel" d="M-166,-326 L-91,-326 L-19,-29 L0,0" data-kabel="k-p-shore" data-naar="cs" data-van="shore" data-piek="1"/>
<path class="vp-kabel vp-dubbel" d="M-188,-420 L-114,-420 L-19,-29 L0,0" data-kabel="k-p-aloha" data-naar="cs" data-van="aloha" data-piek="1"/>
</g><g class="vp-stubs">
<path class="vp-stub" data-stub="hito" d="M-79,-275 L-152,-275"/>
<path class="vp-stub" data-stub="shore" d="M-91,-326 L-166,-326"/>
<path class="vp-stub" data-stub="aloha" d="M-114,-420 L-188,-420"/>
<path class="vp-stub" data-stub="volley" d="M-177,120 L-236,128"/>
</g><text class="vp-datatekst" x="82" y="-300" text-anchor="end">glasvezel</text>
<g class="vp-stroomlaag"></g><g class="vp-knopen">
<g class="vp-knoop vp-k-station" data-knoop="cs" data-xy="0,0" data-verdeel="k-haven k-pav k-stad k-bat-in k-haven k-stad k-pav"><g transform="translate(0,0)"><rect class="vp-vorm vp-st" x="-21" y="-21" width="42" height="42" rx="10"/><path class="vp-bliksem" d="M3,-13 L-7,2 L0,2 L-3,13 L8,-3 L1,-3 Z"/></g></g>
<g class="vp-knoop vp-k-stedin" data-knoop="stedin" data-xy="190,-80"><g transform="translate(190,-80)"><g class="vp-vorm vp-trafo"><circle cx="-6" cy="0" r="10"/><circle cx="6" cy="0" r="10"/></g></g></g>
<g class="vp-knoop vp-k-zon vp-opwek" data-knoop="zon1" data-xy="92,-150"><g transform="translate(92,-150)"><g class="vp-stralen"><line x1="13.9" y1="5.7" x2="20.3" y2="8.4"/><line x1="5.7" y1="13.9" x2="8.4" y2="20.3"/><line x1="-5.7" y1="13.9" x2="-8.4" y2="20.3"/><line x1="-13.9" y1="5.7" x2="-20.3" y2="8.4"/><line x1="-13.9" y1="-5.7" x2="-20.3" y2="-8.4"/><line x1="-5.7" y1="-13.9" x2="-8.4" y2="-20.3"/><line x1="5.7" y1="-13.9" x2="8.4" y2="-20.3"/><line x1="13.9" y1="-5.7" x2="20.3" y2="-8.4"/></g><circle class="vp-vorm vp-zon" r="11"/></g></g>
<g class="vp-knoop vp-k-bat" data-knoop="bat" data-xy="-78,-52"><g transform="translate(-78,-52)"><g class="vp-vorm vp-accu"><rect x="-16" y="-10" width="32" height="20" rx="4"/><rect class="vp-lading" x="-12" y="-6" width="15" height="12" rx="2"/><rect x="16" y="-4" width="4" height="8" rx="1"/></g></g></g>
<g class="vp-knoop vp-k-zon vp-opwek" data-knoop="kiosk" data-xy="-71,-484"><g transform="translate(-71,-484)"><g class="vp-stralen"><line x1="13.9" y1="5.7" x2="20.3" y2="8.4"/><line x1="5.7" y1="13.9" x2="8.4" y2="20.3"/><line x1="-5.7" y1="13.9" x2="-8.4" y2="20.3"/><line x1="-13.9" y1="5.7" x2="-20.3" y2="8.4"/><line x1="-13.9" y1="-5.7" x2="-20.3" y2="-8.4"/><line x1="-5.7" y1="-13.9" x2="-8.4" y2="-20.3"/><line x1="5.7" y1="-13.9" x2="8.4" y2="-20.3"/><line x1="13.9" y1="-5.7" x2="20.3" y2="-8.4"/></g><circle class="vp-vorm vp-zon" r="11"/></g></g>
<g class="vp-knoop vp-k-af vp-opwek" data-knoop="hito" data-xy="-152,-275" data-tap="-79,-275"><g transform="translate(-152,-275)"><g class="vp-stralen"><line x1="12.9" y1="5.4" x2="19.4" y2="8.0"/><line x1="5.4" y1="12.9" x2="8.0" y2="19.4"/><line x1="-5.4" y1="12.9" x2="-8.0" y2="19.4"/><line x1="-12.9" y1="5.4" x2="-19.4" y2="8.0"/><line x1="-12.9" y1="-5.4" x2="-19.4" y2="-8.0"/><line x1="-5.4" y1="-12.9" x2="-8.0" y2="-19.4"/><line x1="5.4" y1="-12.9" x2="8.0" y2="-19.4"/><line x1="12.9" y1="-5.4" x2="19.4" y2="-8.0"/></g><circle class="vp-vorm vp-af" r="9.5"/></g></g>
<g class="vp-knoop vp-k-af vp-opwek" data-knoop="shore" data-xy="-166,-326" data-tap="-91,-326"><g transform="translate(-166,-326)"><g class="vp-stralen"><line x1="12.9" y1="5.4" x2="19.4" y2="8.0"/><line x1="5.4" y1="12.9" x2="8.0" y2="19.4"/><line x1="-5.4" y1="12.9" x2="-8.0" y2="19.4"/><line x1="-12.9" y1="5.4" x2="-19.4" y2="8.0"/><line x1="-12.9" y1="-5.4" x2="-19.4" y2="-8.0"/><line x1="-5.4" y1="-12.9" x2="-8.0" y2="-19.4"/><line x1="5.4" y1="-12.9" x2="8.0" y2="-19.4"/><line x1="12.9" y1="-5.4" x2="19.4" y2="-8.0"/></g><circle class="vp-vorm vp-af" r="9.5"/></g></g>
<g class="vp-knoop vp-k-af vp-opwek" data-knoop="aloha" data-xy="-188,-420" data-tap="-114,-420"><g transform="translate(-188,-420)"><g class="vp-stralen"><line x1="12.9" y1="5.4" x2="19.4" y2="8.0"/><line x1="5.4" y1="12.9" x2="8.0" y2="19.4"/><line x1="-5.4" y1="12.9" x2="-8.0" y2="19.4"/><line x1="-12.9" y1="5.4" x2="-19.4" y2="8.0"/><line x1="-12.9" y1="-5.4" x2="-19.4" y2="-8.0"/><line x1="-5.4" y1="-12.9" x2="-8.0" y2="-19.4"/><line x1="5.4" y1="-12.9" x2="8.0" y2="-19.4"/><line x1="12.9" y1="-5.4" x2="19.4" y2="-8.0"/></g><circle class="vp-vorm vp-af" r="9.5"/></g></g>
<g class="vp-knoop vp-k-af vp-opwek" data-knoop="stadion" data-xy="-189,68"><g transform="translate(-189,68)"><g class="vp-stralen"><line x1="12.9" y1="5.4" x2="19.4" y2="8.0"/><line x1="5.4" y1="12.9" x2="8.0" y2="19.4"/><line x1="-5.4" y1="12.9" x2="-8.0" y2="19.4"/><line x1="-12.9" y1="5.4" x2="-19.4" y2="8.0"/><line x1="-12.9" y1="-5.4" x2="-19.4" y2="-8.0"/><line x1="-5.4" y1="-12.9" x2="-8.0" y2="-19.4"/><line x1="5.4" y1="-12.9" x2="8.0" y2="-19.4"/><line x1="12.9" y1="-5.4" x2="19.4" y2="-8.0"/></g><circle class="vp-vorm vp-af" r="9.5"/></g></g>
<g class="vp-knoop vp-k-af" data-knoop="volley" data-xy="-236,128" data-tap="-177,120"><g transform="translate(-236,128)"><circle class="vp-vorm vp-af" r="9.5"/></g></g>
<g class="vp-knoop vp-k-af" data-knoop="sap" data-xy="-151,224"><g transform="translate(-151,224)"><circle class="vp-vorm vp-af" r="9.5"/></g></g>
<g class="vp-knoop vp-k-af vp-opwek" data-knoop="bc" data-xy="162,386"><g transform="translate(162,386)"><g class="vp-stralen"><line x1="12.9" y1="5.4" x2="19.4" y2="8.0"/><line x1="5.4" y1="12.9" x2="8.0" y2="19.4"/><line x1="-5.4" y1="12.9" x2="-8.0" y2="19.4"/><line x1="-12.9" y1="5.4" x2="-19.4" y2="8.0"/><line x1="-12.9" y1="-5.4" x2="-19.4" y2="-8.0"/><line x1="-5.4" y1="-12.9" x2="-8.0" y2="-19.4"/><line x1="5.4" y1="-12.9" x2="8.0" y2="-19.4"/><line x1="12.9" y1="-5.4" x2="19.4" y2="-8.0"/></g><circle class="vp-vorm vp-af" r="9.5"/></g></g>
<g class="vp-knoop vp-k-pop" data-knoop="pop" data-xy="118,-592"><g transform="translate(118,-592)"><g class="vp-vorm vp-server"><rect x="-17" y="-19" width="34" height="38" rx="5"/><line x1="-9" y1="-8" x2="9" y2="-8"/><line x1="-9" y1="0" x2="9" y2="0"/><line x1="-9" y1="8" x2="9" y2="8"/></g></g></g>
<g class="vp-knoop vp-k-plan vp-gepland" data-knoop="wal" data-xy="269,289"><g transform="translate(269,289)"><circle class="vp-vorm vp-plan" r="9.5"/></g></g>
<g class="vp-knoop vp-k-plan vp-gepland" data-knoop="pav4" data-xy="-200,-522"><g transform="translate(-200,-522)"><circle class="vp-vorm vp-plan" r="9.5"/></g></g>
<g class="vp-knoop vp-k-plan vp-gepland" data-knoop="pav5" data-xy="-212,-568"><g transform="translate(-212,-568)"><circle class="vp-vorm vp-plan" r="9.5"/></g></g>
<g class="vp-knoop vp-k-planzon vp-opwek vp-gepland" data-knoop="zonhh" data-xy="-470,330"><g transform="translate(-470,330)"><g class="vp-stralen"><line x1="13.9" y1="5.7" x2="20.3" y2="8.4"/><line x1="5.7" y1="13.9" x2="8.4" y2="20.3"/><line x1="-5.7" y1="13.9" x2="-8.4" y2="20.3"/><line x1="-13.9" y1="5.7" x2="-20.3" y2="8.4"/><line x1="-13.9" y1="-5.7" x2="-20.3" y2="-8.4"/><line x1="-5.7" y1="-13.9" x2="-8.4" y2="-20.3"/><line x1="5.7" y1="-13.9" x2="8.4" y2="-20.3"/><line x1="13.9" y1="-5.7" x2="20.3" y2="-8.4"/></g><circle class="vp-vorm vp-plan" r="11"/></g></g>
</g><g class="vp-labels">
<text class="vp-lbl vp-hoofd" x="22" y="1" text-anchor="start"><tspan class="vp-lang">Compactstation</tspan><tspan class="vp-kort">Station</tspan></text><text class="vp-sub" x="22" y="22" text-anchor="start">Strandweg 10</text>
<text class="vp-lbl" x="212" y="-79" text-anchor="start">Stedin</text><text class="vp-sub" x="212" y="-58" text-anchor="start">middenspanning</text>
<text class="vp-lbl" x="114" y="-149" text-anchor="start"><tspan class="vp-lang">Zonnepanelen</tspan><tspan class="vp-kort">Zon</tspan></text><text class="vp-sub" x="114" y="-128" text-anchor="start">fietsenstalling</text>
<text class="vp-lbl" x="-100" y="-51" text-anchor="end">Batterij</text><text class="vp-sub" x="-100" y="-30" text-anchor="end">425 kWh</text>
<text class="vp-lbl" x="-49" y="-483" text-anchor="start">Kiosk</text><text class="vp-sub" x="-49" y="-462" text-anchor="start">circulaire panelen</text>
<text class="vp-lbl" x="-174" y="-268" text-anchor="end">${esc(netNaam("hito"))}</text>
<text class="vp-lbl" x="-188" y="-319" text-anchor="end">${esc(netNaam("shore"))}</text>
<text class="vp-lbl" x="-210" y="-413" text-anchor="end">${esc(netNaam("aloha"))}</text>
<text class="vp-lbl" x="-211" y="75" text-anchor="end">${esc(netNaam("stadion"))}</text>
<text class="vp-lbl" x="-258" y="135" text-anchor="end"><tspan class="vp-lang">Beachvolleybalschool</tspan><tspan class="vp-kort">Volleybalschool</tspan></text>
<text class="vp-lbl" x="-173" y="231" text-anchor="end"><tspan class="vp-lang">Evenementenstroompunten</tspan><tspan class="vp-kort">Stroompunten</tspan></text>
<text class="vp-lbl" x="184" y="387" text-anchor="start"><tspan class="vp-lang">Havenbediencentrale</tspan><tspan class="vp-kort">Bediencentrale</tspan></text><text class="vp-sub" x="184" y="408" text-anchor="start">met vier laadpunten</text>
<text class="vp-lbl" x="140" y="-591" text-anchor="start"><tspan class="vp-lang">Edge Data Center</tspan><tspan class="vp-kort">Datacenter</tspan></text><text class="vp-sub" x="140" y="-570" text-anchor="start">PoP, plek schematisch</text>
<text class="vp-lbl vp-gepland" x="291" y="290" text-anchor="start">Walstroom</text><text class="vp-sub" x="291" y="311" text-anchor="start">gepland</text>
<text class="vp-lbl vp-gepland" x="-234" y="-567" text-anchor="end"><tspan class="vp-lang">Meer paviljoens</tspan><tspan class="vp-kort">Paviljoens</tspan></text><text class="vp-sub" x="-234" y="-546" text-anchor="end">gepland</text>
<text class="vp-lbl vp-gepland" x="-448" y="331" text-anchor="start">Zonnepark</text><text class="vp-sub" x="-448" y="352" text-anchor="start">havenhoofd, gepland</text>
<g class="vp-piekbord"><rect width="240" height="62" rx="12"/><text x="14" y="26">Wij leveren nu terug</text><text x="14" y="51">aan het net</text></g></g>
 </g></svg>`}
function intro(){const n=KB.lessen.filter(l=>inF("les",l)).length, t=KB.tools.filter(x=>toolZichtbaar(x)&&inF("tool",x)).length, m=KB.gebeurtenissen.filter(e=>zichtbaar(e)&&inF("moment",e)).length, w=KB.whitepapers.filter(x=>modus==="alles"||x.zichtbaar).length, nS=KB.sporen.filter(x=>!x.reis).length;
 const A=KB.leeragenda||{}, nD=(A.leerdoelen||[]).length, nV=(A.vragen||[]).length;
 // memo 2026-12-01_1452_mac: whitepapers, leeragenda, toolbox, lessen, tijdlijn; the number under the name, not in it
 const ing=[["#/whitepapers","rapport","Whitepapers","Wat het project leerde, per lezer uitgewerkt",plural(w,"whitepaper","whitepapers")],
  ["#/leeragenda","agenda","Onderzoeksvragen","Wat het project wilde weten, met het antwoord",`${plural(nD,"leerdoel","leerdoelen")}, ${plural(nV,"vraag","vragen")}`],
  ["#/toolbox","toolbox","Toolbox","Contracten, sjablonen en rekenmodellen",plural(t,"tool","tools")],
  ["#/lessen","lessen","Lessen","Wat een volgende gemeente meeneemt",plural(n,"les","lessen")],
  [BLAD?tl([]):"#onderwerpen","tijdlijn","Tijdlijn","Van de eerste plannen in 2014 tot het net van nu",`${plural(m,"moment","momenten")} op de tijdlijn`]];
 return`<section class="intro vp-held" aria-label="Het Slim Strandnet op de kaart">${netSvg()}<div class="wrap"><div class="tekst vp-kol vp${vpVariant()}">
  <p class="vp-oog">Scheveningen · 2014 tot 2026</p>
  <h1 class="vp-titel"><span>Slim Strandnet</span> <em>Kennisbank</em></h1>
  <p class="vp-inleiding">Hoe bouw je samen een eigen stroomnet op het strand? Hier staat hoe het Slim Strandnet in Scheveningen er kwam, met wat werkte en wat misging. Begin bij de whitepapers, de onderzoeksvragen, de toolbox, de lessen of de tijdlijn.</p>
  <nav class="vp-ing" aria-label="Wat er in de kennisbank staat">${ing.map(([h,i,naam,regel,tal])=>`<a href="${h}"${h==="#onderwerpen"?' data-scroll="onderwerpen"':""}><span class="vp-ic" aria-hidden="true">${LIJN[i]}</span><span class="vp-in-naam">${naam}</span><span class="vp-in-regel">${regel}</span><span class="vp-in-tal num">${tal}</span></a>`).join("")}</nav>
  <a class="vp-naar" href="#onderwerpen" data-scroll="onderwerpen">${nS} verhaallijnen in vijf onderwerpen <span class="pijl">↓</span></a>
  <button type="button" class="vp-stop" data-netstop>Beweging stoppen</button>
 </div></div>${vpAnimatie()!=="nu"?`<div class="vp-slim" aria-hidden="true"></div>`:""}
 <div class="vp-kaartvoet">
 <ul class="vp-legenda" aria-label="Legenda van de kaart">
  <li><svg viewBox="0 0 34 14" aria-hidden="true"><path d="M3,7 H31" class="vp-l-kabel"/><path d="M12,7 H22" class="vp-l-geel"/></svg>stroom</li>
  <li><svg viewBox="0 0 34 14" aria-hidden="true"><path d="M3,7 H31" class="vp-l-data"/><path d="M14,7 H20" class="vp-l-blauw"/></svg>data over glasvezel</li>
  <li><svg viewBox="0 0 34 22" aria-hidden="true"><g transform="translate(17,11)"><line x1="6.5" y1="2.7" x2="9.7" y2="4.0" class="vp-l-straal"/><line x1="2.7" y1="6.5" x2="4.0" y2="9.7" class="vp-l-straal"/><line x1="-2.7" y1="6.5" x2="-4.0" y2="9.7" class="vp-l-straal"/><line x1="-6.5" y1="2.7" x2="-9.7" y2="4.0" class="vp-l-straal"/><line x1="-6.5" y1="-2.7" x2="-9.7" y2="-4.0" class="vp-l-straal"/><line x1="-2.7" y1="-6.5" x2="-4.0" y2="-9.7" class="vp-l-straal"/><line x1="2.7" y1="-6.5" x2="4.0" y2="-9.7" class="vp-l-straal"/><line x1="6.5" y1="-2.7" x2="9.7" y2="-4.0" class="vp-l-straal"/><circle r="5" class="vp-l-zon"/></g></svg>opwek</li>
  <li><svg viewBox="0 0 34 14" aria-hidden="true"><path d="M3,7 H31" class="vp-l-plan"/></svg>gepland</li>
 </ul>
 <p class="vp-kaartnoot">Posities bij benadering, niet op schaal. De pulsen zijn geen meting.</p>
 </div></section>`}
function themaRij(s){const nL=lesVan(s.id).length, nM=momVan(s.id).length;
 if(s.reis)return`<a class="trij" href="#/thema/${s.id}" style="--k:${s.kleur}">${s.beeld?`<span class="bl" ${bg(s.beeld)}></span>`:`<span class="bl" style="display:flex;align-items:center;justify-content:center;gap:4px;background:var(--zand)">${(KB.personen||[]).slice(0,3).map(p=>avatar(p,s.kleur,34)).join("")}</span>`}<span><h4>${ic(s.id,24)}${esc(s.titel)}</h4><p>${esc(s.wat)}</p></span><span class="tel num">mensen <b>${(KB.personen||[]).length}</b></span></a>`;
 return`<a class="trij" href="#/thema/${s.id}" style="--k:${s.kleur}"><span class="bl" ${bg(s.beeld)}></span><span><h4>${ic(s.id,24)}${esc(s.titel)}</h4><p>${esc(s.wat||eerste(s.kern))}</p></span><span class="tel num">lessen <b>${nL}</b><br>momenten ${nM}</span></a>`}
function paneelHtml(){const f=famOpen&&FAM[famOpen];if(!f)return"";
 return`<div class="paneel" id="paneelvak" style="--k:${f.kleur}"><div class="links">${ic("fam-"+f.id,44)}<h3>${esc(f.titel)}</h3><p>${esc(f.zin)}</p><a class="knop wit" href="${tl(f.sporen.filter(x=>!SP[x].reis))}">Tijdlijn van dit onderwerp <span class="pijl">→</span></a></div><div class="rijen">${f.sporen.filter(spIn).map(id=>themaRij(SP[id])).join("")}</div></div>`}
function home(){setNav("");
 let gezien=false;try{gezien=sessionStorage.getItem("kb-intro")==="1"}catch(e){}
 document.body.classList.toggle("stil",gezien);
 try{sessionStorage.setItem("kb-intro","1")}catch(e){}
 const nM=KB.gebeurtenissen.filter(zichtbaar).length, nT=KB.tools.filter(toolZichtbaar).length, nW=KB.whitepapers.filter(w=>modus==="alles"||w.zichtbaar).length;
 // on the demo the four entrances sit in the hero's dashboard (memo 28-11); the sheet keeps them as cards
 main.innerHTML=(BLAD?jouwIntro():intro())+`<div class="wrap">
 ${BLAD?`<section class="sectie" id="lezen" style="scroll-margin-top:var(--kop)"><div class="skop"><div><div class="lijn"></div><h2>Lees het op jouw manier</h2></div></div>
 <div class="ingangen"${BLAD?' style="grid-template-columns:repeat(3,minmax(0,1fr))"':""}>
  <a class="ingang" href="${BLAD?tl([]):"#onderwerpen"}"${BLAD?"":' data-scroll="onderwerpen"'}>${lijn("tijdlijn")}<span class="getal num">${nM}<small>momenten</small></span><b>Tijdlijn</b><span>Kies een verhaallijn, of bekijk alles tegelijk.</span></a>
  <a class="ingang" href="#/lessen">${lijn("lessen")}<span class="getal num">${KB.lessen.length}<small>lessen</small></span><b>Lessen</b><span>Wat een volgende gemeente hiervan meeneemt.</span></a>
  <a class="ingang" href="#/toolbox">${lijn("toolbox")}<span class="getal num">${nT}<small>tools</small></span><b>Toolbox</b><span>Contracten, sjablonen en rekenmodellen om te hergebruiken.</span></a>
  ${BLAD?"":`<a class="ingang" href="#/whitepapers">${lijn("rapport")}<span class="getal num">${nW}<small>${nW===1?"rapport":"rapporten"}</small></span><b>Rapportages</b><span>Wat het project leerde, per lezer uitgewerkt.</span></a>`}
 </div></section>`:""}
 <section class="sectie" id="onderwerpen" style="scroll-margin-top:var(--kop)"><div class="skop"><div><div class="lijn"></div><h2>De verhaallijnen</h2><p>Vijftien verhaallijnen in vijf onderwerpen, en onder Mens en wijk de reizen van de mensen die we spraken. Kies een onderwerp om de verhaallijnen eronder te zien.</p></div></div>
 <div class="fams">${KB.families.filter(x=>x.sporen.some(spIn)).map(x=>`<button class="fam${famOpen===x.id?" aan":""}" data-fam="${x.id}" style="--k:${x.kleur}" aria-expanded="${famOpen===x.id}">${bol("fam-"+x.id,x.kleur,52,28)}<b>${esc(x.titel)}</b><small>${esc(x.zin)}</small><span class="tel">${plural(x.sporen.filter(y=>!SP[y].reis&&spIn(y)).length,"thema","thema's")}${x.sporen.some(y=>SP[y].reis&&spIn(y))?" en de reizen":""} →</span></button>`).join("")}</div>
 <div id="paneel">${paneelHtml()}</div>
 <div class="tlknoppen"><a class="knop" href="${tl([])}">Bekijk de hele tijdlijn of filter je eigen <span class="pijl">→</span></a>${BLAD?"":`<a class="knop licht" href="tijdlijn.html#download">${lijn("download")} Download de tijdlijn</a>`}</div>${BLAD?"":verhaalFotos()}</section>
 ${BLAD?`<section class="sectie" style="max-width:820px"><div class="skop"><div><div class="lijn"></div><h2>Iets over het geheel?</h2><p>Over de kennisbank als geheel, of iets wat nergens anders past.</p></div></div>${opm("algemeen","","Je algemene opmerking")}</section>`
 :""}</div>`;
 requestAnimationFrame(netStart)}
function openFam(id){famOpen=famOpen===id?null:id;
 document.querySelectorAll(".fam").forEach(b=>{const a=b.dataset.fam===famOpen;b.classList.toggle("aan",a);b.setAttribute("aria-expanded",a)});
 const p=$("#paneel");if(!p)return;p.innerHTML=paneelHtml();
 if(famOpen){const v=$("#paneelvak");if(v)v.scrollIntoView({behavior:"smooth",block:"nearest"})}}
// in the review mode cover and title open the page where you comment (memo 2026-12-02_0026: commenting there was not found); the pdf stays under Inkijkexemplaar
function wpKaart(w){const om=w.omslag?`style="background-image:url('${esc(w.omslag)}')"`:"", lees=RV&&w.tekst?`#/whitepaper/${esc(w.id)}`:"";
 return`<article class="wpk${w.zichtbaar?"":" dicht"}">${lees?`<a class="knop wpzet" href="${lees}">Zet opmerkingen <span class="pijl">→</span></a>`:""}${lees?`<a class="omslag" href="${lees}" aria-label="Lees ${esc(w.titel)} en zet opmerkingen" ${om}></a>`:w.inkijk?`<a class="omslag" href="${esc(w.inkijk)}" target="_blank" rel="noopener" aria-label="Inkijkexemplaar ${esc(w.titel)}" ${om}></a>`:`<span class="omslag" ${om}></span>`}
 <span class="oog">Whitepaper</span><h3>${lees?`<a href="${lees}">${esc(w.titel)}</a>`:esc(w.titel)}</h3><p>${esc(w.voor)}</p>
 <span class="wpacties">${w.zichtbaar?`<span class="badge aanvraag">Verschijnt ${esc(w.status.replace(/^verschijnt /,""))}</span>`:`<span class="badge intern">intern</span>`}${w.inkijk?`<a class="badge inkijk" href="${esc(w.inkijk)}" target="_blank" rel="noopener">Inkijkexemplaar</a>`:""}</span></article>`}
// the text of an edition with comments on selected text, the way the Regen Studio blog reviews work: select, "+ opmerking", a field
// with the quote above it; the quote is marked in the text and listed beside it. Stored as whitepaper:<id>.<n> with the quote (citaat)
// and the block it sits in (blok), so the mark comes back after a reload
const WPK=id=>Object.keys(R.o).filter(k=>k.startsWith("whitepaper:"+id+".")&&(R.o[k].opm||"").trim()).sort((a,b)=>(R.o[a].blok-R.o[b].blok)||(+a.split(".").pop()-+b.split(".").pop()));
function whitepaperLees(id){setNav("whitepapers");const w=KB.whitepapers.find(x=>x.id===id&&(modus==="alles"||x.zichtbaar));if(!RV||!w||!w.tekst){niet();return}
 main.innerHTML=`<div class="wrap"><div class="pagkop" style="padding-bottom:0"><a href="#/whitepapers">← Whitepapers</a><h1>${esc(w.titel)}</h1><p>${esc(w.voor)}</p></div>
 <div class="wplees"><div class="wptekst" id="wptekst" data-wp="${esc(id)}"><p class="wpuitleg">Selecteer een stuk tekst en kies "+ opmerking". Je opmerking komt bij het citaat in je rapport. De tekst komt uit het <a href="${esc(w.inkijk)}" target="_blank" rel="noopener">inkijkexemplaar</a>; de opmaak en de figuren staan in de pdf.</p>
 ${w.tekst.map(([s,x],i)=>s==="h"?`<h3 data-blok="${i}">${esc(x)}</h3>`:`<p data-blok="${i}">${esc(x)}</p>`).join("")}</div>
 <aside class="wprail" aria-label="Je opmerkingen bij deze whitepaper"><h4>Je opmerkingen <span class="num" id="wptel"></span></h4><div id="wplijst"></div></aside></div></div>`;
 WPK(id).forEach(k=>wpMarkeer(k));wpLijst(id)}
function wpLijst(id){const l=$("#wplijst"), ks=WPK(id);if(!l)return;$("#wptel").textContent=ks.length||"";
 l.innerHTML=ks.length?ks.map(k=>`<div class="wpcard" data-wpk="${esc(k)}"><blockquote>${esc(R.o[k].citaat)}</blockquote><p>${esc(R.o[k].opm)}</p><div class="knoppen"><button type="button" data-wpnaar="${esc(k)}">Toon in de tekst</button><button type="button" data-wpbewerk="${esc(k)}">Bewerk</button><button type="button" data-wpweg="${esc(k)}">Verwijder</button></div></div>`).join("")
  :`<p class="leeg">Nog geen opmerkingen. Selecteer een stuk tekst om er een te zetten.</p>`}
// wrap the quote in its block in a mark; a quote that no longer matches the text keeps its comment, only the mark is missing
function wpMarkeer(k){const o=R.o[k], el=document.querySelector(`#wptekst [data-blok="${o.blok}"]`);if(!el)return;
 const tn=[], wk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n, s="";while((n=wk.nextNode())){tn.push([n,s.length]);s+=n.nodeValue}
 const i=s.indexOf(o.citaat);if(i<0)return;const plek=x=>{for(let j=tn.length-1;j>=0;j--)if(tn[j][1]<=x)return[tn[j][0],x-tn[j][1]]};
 const r=document.createRange(), a=plek(i), b=plek(i+o.citaat.length);r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]);
 const m=document.createElement("mark");m.className="wpmark";m.dataset.wpk=k;m.title="Opmerking";m.appendChild(r.extractContents());r.insertNode(m)}
// wpSel: the live selection, for the button; wpNieuw: the quote the open window was made for (focusing the field clears the selection)
let wpSel=null, wpNieuw=null;
// the selection inside one block of the text: its quote and block; on a phone the selection grows by handles, so selectionchange
// a selection that runs on into the next block is cut at the end of the block it starts in: one quote, one block
function wpSelectie(){const s=getSelection();if(!s||s.isCollapsed||!s.rangeCount)return null;
 const r=s.getRangeAt(0), blok=x=>{x=x.nodeType===1?x:x.parentNode;return x&&x.closest&&x.closest("#wptekst [data-blok]")}, a=blok(r.startContainer);if(!a)return null;
 const rr=r.cloneRange();if(blok(r.endContainer)!==a)rr.setEnd(a,a.childNodes.length);
 const citaat=rr.toString().replace(/\s+/g," ").trim();return citaat?{citaat,blok:+a.dataset.blok,rect:r.getBoundingClientRect()}:null}
function wpPop(){let p=$("#wppop");wpSel=$("#wptekst")?wpSelectie():null;
 if(!wpSel){if(p)p.remove();return}
 if(!p){p=document.createElement("button");p.type="button";p.id="wppop";p.className="wppop";p.textContent="+ opmerking";document.body.appendChild(p)}
 p.style.top=(scrollY+wpSel.rect.top-44)+"px";p.style.left=Math.max(8,Math.min(innerWidth-140,scrollX+wpSel.rect.left+wpSel.rect.width/2-60))+"px"}
let wpSelKlok=null;
document.addEventListener("selectionchange",()=>{if(!RV||!$("#wptekst"))return;clearTimeout(wpSelKlok);wpSelKlok=setTimeout(wpPop,120)});
// the field with the quote above it; a new comment or one to edit
function wpVenster(k,sel){const o=k?R.o[k]:{citaat:sel.citaat};
 lvTerug=document.activeElement;
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak wpvak" role="dialog" aria-modal="true" aria-labelledby="wpvkop"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <h2 id="wpvkop" style="font-size:26px;margin:6px 0 4px">${k?"Bewerk je opmerking":"Jouw opmerking bij deze tekst"}</h2><blockquote>${esc(o.citaat)}</blockquote>
 <div class="opm"><textarea id="wpvtekst" maxlength="2000" aria-label="Jouw opmerking" placeholder="Wat klopt er niet, wat mist er, of hoe zou jij het zeggen?">${esc(o.opm||"")}</textarea><small>Je opmerking wordt bewaard in deze browser en komt met het citaat in je rapport.</small></div>
 <div class="knoppen" style="margin-top:14px;padding-bottom:20px"><button type="button" class="knop" data-wpbewaar="${esc(k||"")}">Bewaar</button><button type="button" class="knop licht" data-sluit>Annuleer</button></div></div></div></div>`;
 wpNieuw=sel||null;$("#wpvtekst").focus()}
function wpBewaar(k){const tekst=$("#wpvtekst").value.trim(), id=$("#wptekst").dataset.wp;
 if(!k&&(!tekst||!wpNieuw)){sluitLade();return}
 if(k){if(tekst)R.o[k]={...R.o[k],opm:tekst};else delete R.o[k]}
 else{const nr=1+Math.max(0,...Object.keys(R.o).filter(x=>x.startsWith("whitepaper:"+id+".")).map(x=>+x.split(".").pop()));
  k="whitepaper:"+id+"."+nr;R.o[k]={opm:tekst,citaat:wpNieuw.citaat.slice(0,600),blok:wpNieuw.blok};wpNieuw=null;getSelection().removeAllRanges()}
 rBewaar();lvTerug=null;sluitLade();const y=scrollY;whitepaperLees(id);scrollTo(0,y);rTel()}
document.addEventListener("pointerdown",ev=>{if(ev.target.closest&&ev.target.closest("#wppop"))ev.preventDefault()});
document.addEventListener("click",ev=>{if(!RV)return;const t=ev.target.closest("#wppop,[data-wpbewaar],[data-wpnaar],[data-wpbewerk],[data-wpweg],mark.wpmark");if(!t)return;
 if(t.id==="wppop"){const s=wpSel;t.remove();if(s)wpVenster(null,s);return}
 if(t.hasAttribute("data-wpbewaar")){wpBewaar(t.dataset.wpbewaar);return}
 const k=t.dataset.wpnaar||t.dataset.wpbewerk||t.dataset.wpweg||t.dataset.wpk;
 if(t.matches("mark.wpmark")||t.hasAttribute("data-wpnaar")){document.querySelectorAll(".wpmark.aan,.wpcard.aan").forEach(x=>x.classList.remove("aan"));
  const m=document.querySelector(`mark.wpmark[data-wpk="${CSS.escape(k)}"]`), c=document.querySelector(`.wpcard[data-wpk="${CSS.escape(k)}"]`);
  if(m){m.classList.add("aan");if(t.hasAttribute("data-wpnaar"))m.scrollIntoView({block:"center",behavior:"smooth"})}if(c){c.classList.add("aan");if(t.matches("mark"))c.scrollIntoView({block:"nearest"})}return}
 if(t.hasAttribute("data-wpbewerk")){wpVenster(k);return}
 if(t.hasAttribute("data-wpweg")){const id=$("#wptekst").dataset.wp;delete R.o[k];rBewaar();const y=scrollY;whitepaperLees(id);scrollTo(0,y);rTel();return}});
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key==="Enter"&&e.target.id==="wpvtekst"){const b=$("[data-wpbewaar]");if(b)wpBewaar(b.dataset.wpbewaar)}});

/* ================= thema ================= */
let diaKlok=null;
function startDia(){clearInterval(diaKlok);const d=$(".dia");if(!d)return;const imgs=[...d.querySelectorAll("img")], st=[...d.querySelectorAll(".stippen button")];if(imgs.length<2)return;
 let i=0;const tel=d.querySelector(".teller"), toon=j=>{imgs[i].classList.remove("aan");st[i]&&st[i].classList.remove("aan");i=j;imgs[i].classList.remove("aan");void imgs[i].offsetWidth;imgs[i].classList.add("aan");st[i]&&st[i].classList.add("aan");if(tel)tel.textContent=`${i+1} / ${imgs.length}`};
 st.forEach((b,j)=>b.onclick=()=>{toon(j);clearInterval(diaKlok);if(!RM)diaKlok=setInterval(()=>toon((i+1)%imgs.length),5500)});
 if(!RM)diaKlok=setInterval(()=>toon((i+1)%imgs.length),5500)}
/* ================= reizen van mensen ================= */
// the avatar is a small triangle in the storyline's colour with the initials; a portrait (p.foto, none yet) would replace the fill
function avatar(p,kleur,px){return`<span class="avatar" style="--a:${px}px" aria-hidden="true"><svg viewBox="0 0 40 36"><path d="M20 2 L38 34 L2 34 Z" fill="${kleur}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg><b>${esc(p.initialen)}</b></span>`}
function mensTegel(p,k,aan){const n=p.momenten.map(id=>EV[id]).filter(zichtbaar).length;
 return`<button class="mens${aan?" aan":""}" data-mens="${esc(p.act)}" style="--k:${k}">${avatar(p,k,40)}<span><b>${esc(p.naam)}</b><small>${esc(p.rol)}</small><i class="num">${plural(n,"moment","momenten")}</i></span></button>`}
function kiesMens(huidig){const s=SP[REIS];
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak reisvak" role="dialog" aria-modal="true" aria-label="Wiens reis wil je zien?" style="--k:${s.kleur}"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <span class="oog">Reizen van mensen</span><h2>Wiens reis wil je zien?</h2><p style="color:var(--ink-soft)">Iedereen die we spraken, met zijn of haar rol in het project.</p>
 <div class="mensen">${KB.personen.map(p=>mensTegel(p,s.kleur,p.act===huidig)).join("")}</div></div></div></div>`;
 const b=$("#lade .mens.aan")||$("#lade .mens");if(b)b.focus()}
const REIS="VL-REIS";
function reis(p){/* on a sheet, "Reis" is the reader's home; a theme page lights nothing under the IEDEREEN strip */setNav(BLAD?(p.get("wie")===BLAD.ik?"jouw-tijdlijn":"-"):"");const s=SP[REIS], f=FAM[s.familie], wie=PERS[p.get("wie")]||null;
 // on a sheet the reader's own journey is the sheet's moment list, which also holds the moments his interview added to (BLAD.gesprek)
 const mom=wie?(BLAD&&wie.act===BLAD.ik?BLAD.momenten:wie.momenten).map(id=>EV[id]).filter(Boolean).filter(zichtbaar).filter(e=>inF("moment",e)).sort(opDatum):[], ls=wie?wie.lessen.map(id=>LES[id]).filter(l=>l&&inF("les",l)):[];
 const jaren=[...new Set(mom.map(e=>String(e.datum||"").slice(0,4)))];
 const foto=!wie&&s.beeld;
 main.innerHTML=`<section class="held" style="--k:${s.kleur}"><div class="wrap"${foto?"":` style="grid-template-columns:minmax(0,1fr)"`}><div>
  <div class="pad"><a href="#/" data-fam-go="${f.id}">${esc(f.titel)}</a><span>›</span><span>${esc(s.titel)}</span></div>
  <div class="titel">${wie?avatar(wie,s.kleur,72):bol(REIS,s.kleur,68,36)}<h1>${wie?`De reis van ${esc(wie.naam)}`:esc(s.titel)}</h1></div>
  <p class="wat">${wie?`${wie.rol?esc(wie.rol.charAt(0).toUpperCase()+wie.rol.slice(1))+". ":""}${plural(mom.length,"moment","momenten")} en ${plural(ls.length,"les","lessen")} uit het archief.`:esc(s.wat)}</p>
  <button class="kies" data-kies>${wie?avatar(wie,s.kleur,34):""}<span><small>Wiens reis wil je zien?</small><b>${wie?esc(wie.naam):"Kies een persoon"}</b></span><span class="pijlneer">▾</span></button></div>${foto?`<div class="dia" role="img" aria-label="${esc(s.titel)}"><img src="${esc(s.beeld)}" alt="" class="aan"></div>`:""}</div></section>
 <div class="wrap" style="--k:${s.kleur}">
 ${wie?`<section class="sectie"><div class="skop"><div><div class="lijn"></div><h2>Momenten met ${esc(wie.naam)} erbij${BLAD&&wie.act===BLAD.ik&&MIJN.g.size?", en uit ons gesprek":""}</h2><p>Op volgorde van tijd. ${BLAD?"Klik een moment om het te lezen en er een opmerking bij te zetten.":"Klik een moment om het op de tijdlijn te openen."}</p></div></div>
  ${jaren.map(j=>`<div class="jaar">${esc(j||"Zonder datum")}</div><div class="vbgrid">${mom.filter(e=>String(e.datum||"").slice(0,4)===j).map(e=>vbKaart(e,s.kleur,(e.sporen||[])[0])).join("")}</div>`).join("")||`<p class="leeg">In deze weergave staan geen momenten van ${esc(wie.naam)}.</p>`}</section>
  ${ls.length?`<section class="sectie"><div class="skop"><div><div class="lijn"></div><h2>Lessen uit die momenten</h2></div></div>${ls.map(l=>lesH(l,(l.sporen||[])[0])).join("")}</section>`:""}`
 :`<section class="sectie"><div class="skop"><div><div class="lijn"></div><h2>Wiens reis wil je zien?</h2><p>Iedereen die we spraken. Kies een persoon voor zijn of haar momenten en lessen.</p></div></div><div class="mensen">${KB.personen.map(x=>mensTegel(x,s.kleur,false)).join("")}</div></section>`}
 </div>`}
const ICO={vraag:LIJN.vraag,klaar:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/></svg>',toolbox:LIJN.toolbox};
const icS=id=>`<span class="ic">${ICO[id]}</span>`;
function thema(id,p){setNav(BLAD?"-":"");if(id===REIS&&SP[REIS])return reis(p);const s=SP[id];if(!s)return niet();const f=FAM[s.familie];
 const alleL=lesVan(id), eigenL=lesEigen(id);
 const tools=(s.gebruikt||[]).filter(x=>TOOL[x]&&toolZichtbaar(TOOL[x]));
 const mom=momVan(id), nKern=mom.filter(e=>e.kern).length, niveau=nKern>=4?"kern":"alle";
 // the slideshow runs through every photo of the storyline: its pictures, then the photos of its key moments, then of the other moments (memo 28-11)
 const fotos=[...new Set([s.beeld,...(s.beelden||[]),...mom.filter(e=>e.kern).flatMap(e=>(e.fotos||[]).map(x=>x.src)),...mom.filter(e=>!e.kern).flatMap(e=>(e.fotos||[]).map(x=>x.src))].filter(Boolean))].slice(0,16);
 const punten=(s.punten||[]).length?`<ol class="punten">${s.punten.map((p,i)=>`<li><i>${i+1}</i><span><b>${esc(p.kop)}</b><span>${esc(p.tekst)}</span></span></li>`).join("")}</ol>`:`<p>${esc(s.opgeleverd)}</p>`;
 // what the lessons are about: the storyline's clusters (KB.clusters, from the clustering of 28-11); without them only the count
 const cl=((KB.clusters||{})[id]||[]).map(c=>({...c,n:c.lessen.filter(x=>LES[x]).length})).filter(c=>c.n);
 const jaren=mom.map(e=>+String(e.datum||"").slice(0,4)).filter(Boolean), j0=Math.min(...jaren), j1=Math.max(...jaren);
 const maxJ=Math.max(1,...Array.from({length:jaren.length?j1-j0+1:0},(_,i)=>mom.filter(e=>+String(e.datum||"").slice(0,4)===j0+i).length));
 const strook=jaren.length?Array.from({length:j1-j0+1},(_,i)=>{const j=j0+i, ms=mom.filter(e=>+String(e.datum||"").slice(0,4)===j);
   const nk=ms.filter(e=>e.kern).length;return`<div title="${j}: ${plural(ms.length,"moment","momenten")}, ${nk} kern"><b class="num">${ms.length||""}</b><span class="staaf" style="--h:${Math.round(68*ms.length/maxJ)}px;--kh:${ms.length?Math.round(100*nk/ms.length):0}%"><i></i></span><small>${j===j0||j===j1||j%2===0?j:"·"}</small></div>`}).join(""):"";
 main.innerHTML=`<section class="held" style="--k:${s.kleur}"><div class="wrap"><div>
  <div class="pad"><a href="#/" data-fam-go="${f.id}">${esc(f.titel)}</a><span>›</span><span>${esc(s.titel)}</span></div>
  <div class="titel">${bol(id,s.kleur,68,36)}<h1>${esc(s.titel)}</h1></div>
  <p class="wat">${esc(s.wat||eerste(s.kern))}</p></div>
  ${fotos.length?`<div class="dia" role="img" aria-label="Foto's bij ${esc(s.titel)}">${fotos.map((src,i)=>`<img src="${esc(src)}" alt="" class="${i===0?"aan":""}" ${i?'loading="lazy"':""}>`).join("")}${fotos.length>1?`<span class="teller num">1 / ${fotos.length}</span><div class="stippen">${fotos.map((_,i)=>`<button class="${i===0?"aan":""}" aria-label="Foto ${i+1}"></button>`).join("")}</div>`:""}</div>`:""}
 </div></section>
 <div class="wrap" style="--k:${s.kleur}">
 <div class="drieslag">
  <div class="slag"><div class="kopje">${icS("vraag")}De vraag</div><p class="vraag">${esc(s.vraag)}</p></div>
  <div class="slag"><div class="kopje">${icS("klaar")}Wat het opleverde</div>${punten}</div>
  <div class="slag"><div class="kopje">${icS("toolbox")}Wat we gebruikten</div>
   ${tools.length?`<div class="gereed">${tools.slice(0,4).map(t=>`<a href="#/toolbox?tool=${encodeURIComponent(t)}">${icS("toolbox")}${esc(TOOL[t].titel)}</a>`).join("")}</div>`:`<p>${esc(s.gebruikt_tekst)}</p>`}</div>
 </div>
 ${opmBlok("verhaallijn",id)}
 <section class="sectie"><div class="lesvak">${RM?"":[[70,10,0],[95,26,1.5],[72,88,3],[96,74,4.5],[66,52,2]].map(([x,y,d])=>`<i class="zweef" style="left:${x}%;top:${y}%;animation-delay:${d}s" aria-hidden="true"></i>`).join("")}
  <div><div class="skop" style="margin:0"><div><div class="lijn"></div><h2>Wat we leerden</h2></div></div>
  <p>${cl.length?`De ${plural(eigenL.length,"les","lessen")} uit dit thema gaan over ${cl.length===1?"één onderwerp":plural(cl.length,"onderwerp","onderwerpen")}:`:`${plural(eigenL.length,"les","lessen")} uit dit thema${alleL.length>eigenL.length?`, en ${alleL.length-eigenL.length} uit andere thema's die het ook raken`:""}. Elke les wijst naar de momenten waar ze uit komt.`}</p>
  ${cl.length?`<div class="clusters">${cl.map(c=>`<span title="${esc(c.samenvatting||"")}"><i></i>${esc(c.label)} <em class="num">${c.n}</em></span>`).join("")}</div>`:""}</div>
  <a class="allesknop" href="#/lessen?thema=${id}"><b>Alle lessen</b><small class="num">${eigenL.length} uit dit thema${alleL.length>eigenL.length?`,<br>${alleL.length-eigenL.length} uit thema's die het raken`:""}</small><span>Bekijk ze →</span></a></div></section>
 ${BLAD?bladThemaMomenten(id,s,mom):`<section class="sectie"><div class="skop"><div><div class="lijn"></div><h2>Sleutelmomenten op de tijdlijn</h2><p>${jaren.length?`Het verhaal van dit thema in ${plural(mom.length,"moment","momenten")}, van ${j0} tot ${j1}. `:""}${niveau==="kern"?`De tijdlijn hieronder toont de ${nKern} kernmomenten; de rest zie je via "Filter aanpassen" of op volle grootte.`:"De tijdlijn hieronder toont ze allemaal."} Klik een moment voor foto's en lessen.</p></div><a class="knop" href="${tl([id],"",niveau==="kern"?"&niveau=kern":"")}">Open de tijdlijn op volle grootte <span class="pijl">→</span></a></div>
  ${strook?`<div class="jaarstrook" aria-hidden="true">${strook}</div><div class="legenda"><span><i class="k"></i>kernmoment</span><span><i></i>ander moment</span></div>`:""}
  <div class="tlvak"><iframe loading="lazy" title="Tijdlijn van ${esc(s.titel)}" src="${tlBestand([id],"","&ingebed=1&niveau="+niveau+(RV?"&review=1":""))}"></iframe></div></section>
 <section class="sectie"><div class="skop"><div><div class="lijn"></div><h2>Combineer met een ander thema</h2><p>Zet de tijdlijn van dit thema naast die van een ander.</p></div></div>
  <div class="combi">${ORDE.filter(x=>x!==id).map(x=>`<a href="${tl([id,x])}" style="--k:${SP[x].kleur}">${bol(x,SP[x].kleur,30,17)}${esc(SP[x].titel)}</a>`).join("")}</div></section>`}
 </div>`;
 startDia()}

/* ================= lessen ================= */
// every lesson as a calm table row in the whole knowledge base: storyline line, its number, the title (not bold), its own theme;
// rows of one height (an interviewee's sheet, memo 29-11 21:37; brought to the demo with the review mode, memo 30-11 17:06)
const lesNr=l=>String(+(l.id.match(/^L-(\d+)/)||[0,0])[1]);
function lesH(l,sid){const eig=(l.sporen||[]).find(x=>SP[x]), s=SP[eig]||{kleur:"#243644",titel:""};
 return`<button class="jles" id="l-${esc(l.id)}" data-item="les:${esc(l.id)}" data-les="${esc(l.id)}" data-sid="${esc(sid||eig||"")}" aria-haspopup="dialog" style="--k:${s.kleur}"><span class="spoor" aria-hidden="true"></span><span class="nr">${lesNr(l)}</span><span class="t">${esc(l.titel)}${BLAD&&OP.les[l.id]?`<span class="optag">opmerking</span>`:""}</span><span class="th">${esc(s.titel)}</span></button>`}
function toonLes(id,sid){const l=LES[id];if(!l)return;sid=SP[sid]?sid:((l.sporen||[]).find(x=>SP[x]));const s=SP[sid], k=s.kleur;
 // the order of the rows on the page; the petals of the lessons flower count only when no rows are shown
 const alle=[...document.querySelectorAll("#main [data-les]")], rijen=alle.filter(e=>e.tagName!=="line"), lijst=(rijen.length?rijen:alle).map(b=>b.dataset.les), i=lijst.indexOf(id);
 const vb=(l.gebeurtenissen||[]).map(g=>EV[g]).filter(zichtbaar), ook=(l.sporen||[]).filter(x=>x!==sid&&SP[x]);
 const naar=(j,t)=>`<button type="button" data-les="${j>=0&&j<lijst.length?esc(lijst[j]):""}" data-sid="${sid}" ${j<0||j>=lijst.length?"disabled":""}>${t}</button>`;
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak lespop" data-item="les:${esc(id)}" role="dialog" aria-modal="true" aria-label="${esc(l.titel)}" style="--k:${k}"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <a class="lthema" href="#/thema/${sid}">${ic(sid,18)}${esc(s.titel)}</a><h2>${esc(l.titel)}</h2><p class="tekst">${esc(l.tekst)}</p>
 ${vb.length?`<div class="oog" style="margin-top:24px">Voorbeelden uit het project</div><div class="vbgrid">${vb.map(e=>vbKaart(e,k,sid)).join("")}</div>`:""}
 ${toolLinks(TOOLS_BIJ.l[id])}
 ${ook.length?`<div class="ook">Ook bij ${ook.map(x=>`<a href="#/lessen?thema=${x}" style="--k:${SP[x].kleur}">${ic(x,16)}${esc(SP[x].titel)}</a>`).join(" · ")}</div>`:""}
 ${opm("les",id,"Jouw opmerking bij deze les","Klopt ze, is ze te stellig, of mist er iets?")}${revBlok("les",id)}</div>
 ${i>=0?`<div class="lvoet">${naar(i-1,"← Vorige")}<span class="tel num">${i+1} van ${lijst.length}</span>${naar(i+1,"Volgende →")}</div>`:""}</div></div>`;
 const{seg,p}=parse();p.set("les",id);history.replaceState(null,"","#/"+seg.join("/")+"?"+p.toString());
 const b=$("#lade .sluit");if(b)b.focus({preventScroll:true})}
const opDatum=(a,b)=>String(a.datum).localeCompare(String(b.datum));
// the flower: a lesson's home is the storyline of its cluster (the clustering of 28-11 may move a lesson), else its first storyline
function bloemData(LS){const fam=KB.families.map(f=>({...f,sporen:f.sporen.filter(x=>SP[x]&&!SP[x].reis&&spIn(x))})).filter(f=>f.sporen.length);
 const thuis={},clus=[];
 fam.forEach(f=>f.sporen.forEach(sid=>{((KB.clusters||{})[sid]||[]).forEach(c=>{const ls=c.lessen.filter(x=>LES[x]&&!thuis[x]&&LS.includes(LES[x]));ls.forEach(x=>thuis[x]=c.id);if(ls.length)clus.push({id:c.id,label:c.label,zin:c.samenvatting||"",sid,lessen:ls})})}));
 fam.forEach(f=>f.sporen.forEach(sid=>{const los=LS.filter(l=>!thuis[l.id]&&(l.sporen||[]).find(x=>SP[x])===sid).map(l=>l.id);if(los.length){const id=sid+"-overig";los.forEach(x=>thuis[x]=id);clus.push({id,label:"Overige lessen",zin:"",sid,lessen:los})}}));
 clus.forEach(c=>c.lessen.sort((a,b)=>opDatum(LES[a],LES[b])));
 return{fam:fam.map(f=>({...f,sporen:f.sporen.filter(sid=>clus.some(c=>c.sid===sid))})).filter(f=>f.sporen.length),clus,CL:Object.fromEntries(clus.map(c=>[c.id,c]))}}
function lesBloem(LS){return`<div class="bloemveld" id="bloemveld"><svg class="bhals" id="bhals" aria-hidden="true"></svg><div class="bloem" id="bloem"><svg viewBox="-500 -500 1000 1000" role="group" aria-label="Lesbloem: ringen van familie, verhaallijn en cluster, met een blaadje per les"><g id="bringen"></g><g id="bbladen"></g></svg><div class="bloemmidden" aria-hidden="true"><b class="num">${LS.length}</b><span>Klik een ring: dat deel stroomt uit de bloem over het scherm.</span></div></div><section class="stroom" id="stroom" aria-live="polite" hidden></section></div><div class="bkies" id="bkies" role="group" aria-label="Kies een verhaallijn"></div>`}
let bloemPas=null;addEventListener("resize",()=>{if(bloemPas&&document.contains($("#stroom")))bloemPas()});
function bloemStart(LS,kies){const B=bloemData(LS), svg=$("#bloem svg");if(!svg)return;const NS="http://www.w3.org/2000/svg", smal=matchMedia("(max-width:600px)").matches;
 const el=(n,a,ouder)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);ouder.appendChild(e);return e};
 const GSP=2.2,GCL=.7, volg=B.clus.flatMap(c=>c.lessen), stap=Math.PI*2/(volg.length+B.fam.reduce((n,f)=>n+f.sporen.length,0)*GSP+B.clus.length*GCL);
 const HOEK={},SPH={},CLH={},FMH={};let u=0;
 B.fam.forEach(f=>{const f0=u;f.sporen.forEach(sid=>{const s0=u;B.clus.filter(c=>c.sid===sid).forEach(c=>{const c0=u;c.lessen.forEach(id=>{HOEK[id]=(u+.5)*stap;u+=1});CLH[c.id]=[c0*stap,u*stap];u+=GCL});SPH[sid]=[s0*stap,(u-GCL)*stap];u+=GSP});FMH[f.id]=[f0*stap,(u-GSP-GCL)*stap]});
 const pt=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r];
 const boog=(a0,a1,r0,r1)=>{const[x0,y0]=pt(a0,r1),[x1,y1]=pt(a1,r1),[x2,y2]=pt(a1,r0),[x3,y3]=pt(a0,r0),g=a1-a0>Math.PI?1:0;return`M${x0},${y0} A${r1},${r1} 0 ${g} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${g} 0 ${x3},${y3}Z`};
 if(smal)svg.setAttribute("viewBox","-385 -385 770 770");
 const gR=$("#bringen"),gB=$("#bbladen");
 B.fam.forEach(f=>{const[a0,a1]=FMH[f.id],mid=(a0+a1)/2,onder=mid>Math.PI/2&&mid<Math.PI*1.5;el("path",{class:"bseg","data-bl":"fam:"+f.id,d:boog(a0,a1,138,172),fill:f.kleur},gR).appendChild(document.createElementNS(NS,"title")).textContent=f.titel;
  const[sx,sy]=pt(onder?a1:a0,155),[ex,ey]=pt(onder?a0:a1,155);el("path",{id:"fb-"+f.id,d:`M${sx},${sy} A155,155 0 ${a1-a0>Math.PI?1:0} ${onder?0:1} ${ex},${ey}`,fill:"none"},gR);
  const tp=el("textPath",{href:"#fb-"+f.id,startOffset:"50%","text-anchor":"middle"},el("text",{class:"famtekst",dy:4},gR));tp.textContent=(a1-a0)*155>f.titel.length*(smal?12:9)?f.titel:f.titel.split(" ")[0]});
 Object.entries(SPH).forEach(([sid,[a0,a1]])=>{el("path",{class:"bseg","data-bl":"spoor:"+sid,d:boog(a0,a1,176,214),fill:SP[sid].kleur},gR).appendChild(document.createElementNS(NS,"title")).textContent=SP[sid].titel;
  if((a1-a0)*195>20){const[x,y]=pt((a0+a1)/2,195);const g=el("g",{class:"segic",transform:`translate(${(x-10).toFixed(1)},${(y-10).toFixed(1)}) scale(.84)`},gR);g.innerHTML=(window.KB_ICONEN&&KB_ICONEN[sid]||"").replace("<svg",'<svg width="24" height="24"')}});
 const clKleur=c=>`color-mix(in srgb,${SP[c.sid].kleur} 50%,#fff)`;
 B.clus.forEach(c=>{const[a0,a1]=CLH[c.id];el("path",{class:"bseg","data-bl":"cl:"+c.id,d:boog(a0,a1,218,240),fill:clKleur(c)},gR).appendChild(document.createElementNS(NS,"title")).textContent=c.label});
 const lengte=l=>14+((l.sporen||[]).filter(x=>SP[x]).length-1)*(smal?13:24), red=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const BL=volg.map((id,i)=>{const l=LES[id],c=B.clus.find(x=>x.lessen.includes(id)),sid=c.sid,[x,y]=pt(HOEK[id],248);
  const ln=el("line",{class:"blad","data-les":id,"data-sid":sid,x1:x.toFixed(1),y1:y.toFixed(1),x2:x.toFixed(1),y2:y.toFixed(1),stroke:SP[sid].kleur,"stroke-width":Math.max(3,stap*248*.62).toFixed(2)},gB);
  ln.appendChild(document.createElementNS(NS,"title")).textContent=l.titel;return{ln,a:HOEK[id],sid,cl:c.id,cur:red?lengte(l):0,v:0,doel:lengte(l),wacht:red?0:200+i*4}});
 const BLI=Object.fromEntries(BL.map(b=>[b.ln.dataset.les,b]));
 const t0=performance.now();
 (function frame(t){let rust=true;BL.forEach(b=>{if(t-t0<b.wacht){rust=false;return}if(!red){b.v+=(b.doel-b.cur)*.09;b.v*=.78;b.cur+=b.v}else b.cur=b.doel;if(Math.abs(b.doel-b.cur)>.2||Math.abs(b.v)>.2)rust=false;const[x,y]=pt(b.a,248+Math.max(0,b.cur));b.ln.setAttribute("x2",x.toFixed(1));b.ln.setAttribute("y2",y.toFixed(1))});if(!rust&&document.contains(svg))requestAnimationFrame(frame)})(t0);
 const veld=$("#bloemveld"), stroom=$("#stroom"), hals=$("#bhals"), bloem=$("#bloem"), kiesrij=$("#bkies");
 kiesrij.innerHTML=B.fam.flatMap(f=>f.sporen).map(sid=>`<button type="button" data-bloem="spoor:${sid}" style="--k:${SP[sid].kleur}"><i></i>${esc(SP[sid].titel)}</button>`).join("");
 const famVan=sid=>B.fam.find(f=>f.sporen.includes(sid)), nL=sid=>B.clus.filter(c=>c.sid===sid).reduce((n,c)=>n+c.lessen.length,0);
 const hoort=(b,soort,id)=>soort==="spoor"?b.sid===id:soort==="cl"?b.cl===id:B.fam.find(f=>f.id===id).sporen.includes(b.sid);
 // the band that flows out of the chosen arc: a family shows its storylines side by side (as wide as in the ring) with their
 // clusters; a storyline its clusters with their lessons; a cluster its lessons. Every shape carries data-vorm: the arc it comes from
 function stroomHtml(soort,id){const sid=soort==="fam"?null:soort==="spoor"?id:B.CL[id].sid, f=soort==="fam"?B.fam.find(x=>x.id===id):famVan(sid), c=soort==="cl"?B.CL[id]:null;
  const titel=c?c.label:sid?SP[sid].titel:f.titel, zin=c?c.zin:sid?SP[sid].wat:f.zin;
  const balken=(sid?`<button type="button" class="sbalk" data-bloem="fam:${f.id}" style="--k:${f.kleur}" title="Terug naar ${esc(f.titel)}">${esc(f.titel)}</button>`:"")+(c?`<button type="button" class="sbalk" data-bloem="spoor:${sid}" style="--k:${SP[sid].kleur}" title="Terug naar ${esc(SP[sid].titel)}">${esc(SP[sid].titel)}</button>`:"");
  const inh=!sid?`<div class="sinhoud kols">${f.sporen.map(s=>`<div class="skol" style="--k:${SP[s].kleur};--n:${nL(s)}"><button type="button" class="skolkop" data-bloem="spoor:${s}" data-vorm="spoor:${s}">${ic(s,20)}<b>${esc(SP[s].titel)}</b><i class="num">${plural(nL(s),"les","lessen")}</i></button>${B.clus.filter(x=>x.sid===s).map(x=>`<button type="button" class="skl" data-bloem="cl:${esc(x.id)}" data-vorm="cl:${esc(x.id)}" style="--n:${x.lessen.length}"><span>${esc(x.label)}</span><i class="num">${x.lessen.length}</i></button>`).join("")}</div>`).join("")}</div>`
   :`<div class="sinhoud rijen">${B.clus.filter(x=>c?x.id===c.id:x.sid===sid).map(x=>`<div class="sband" style="--k:${SP[x.sid].kleur}"><button type="button" class="sbl" data-bloem="cl:${esc(x.id)}" data-vorm="cl:${esc(x.id)}"${c?" disabled":""}><span>${esc(x.label)}</span><i class="num">${plural(x.lessen.length,"les","lessen")}</i></button><div class="slessen">${x.lessen.map(l=>`<button type="button" class="brpunt" data-item="les:${esc(l)}" data-les="${esc(l)}" data-sid="${esc(x.sid)}" data-vorm="les:${esc(l)}"><b>${esc(LES[l].titel)}</b><i class="num">les ${lesNr(LES[l])}</i></button>`).join("")}</div></div>`).join("")}</div>`;
  return{k:sid?SP[sid].kleur:f.kleur,html:`<div class="skop">${sid?bol(sid,SP[sid].kleur,34,19):ic("fam-"+f.id,28)}<h2>${esc(titel)}</h2><button type="button" class="knop licht" data-bloem="">← Terug naar de bloem</button>${zin?`<p class="brzin">${esc(zin)}</p>`:""}</div><div class="sgrid">${balken}${inh}</div>`}}
 // the arc a shape comes from, in the ring's own units
 const vormVan=v=>{const[s,i]=v.split(/:(.*)/s);
  if(s==="fam")return FMH[i]&&{a0:FMH[i][0],a1:FMH[i][1],r0:138,r1:172,k:B.fam.find(f=>f.id===i).kleur};
  if(s==="spoor")return SPH[i]&&{a0:SPH[i][0],a1:SPH[i][1],r0:176,r1:214,k:SP[i].kleur};
  if(s==="cl")return CLH[i]&&{a0:CLH[i][0],a1:CLH[i][1],r0:218,r1:240,k:clKleur(B.CL[i])};
  const b=BLI[i];return b&&{a0:b.a-stap*.45,a1:b.a+stap*.45,r0:248,r1:248+Math.max(8,b.cur),k:SP[b.sid].kleur}};
 const N=18, scherm=(m,a,r)=>{const[x,y]=pt(a,r);return[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]};
 const boogPt=(v,m)=>{const p=[];for(let i=0;i<=N;i++)p.push(scherm(m,v.a0+(v.a1-v.a0)*i/N,v.r1));for(let i=N;i>=0;i--)p.push(scherm(m,v.a0+(v.a1-v.a0)*i/N,v.r0));return p};
 // the block a shape lands in, its points in the same order: along the arc becomes along the block (across for the side-by-side
 // storylines, down for the stacked clusters and lessons), outward becomes downward or to the right; turned if the arc runs the other way
 const blokPt=(d,dir,van)=>{const om=dir==="x"?van[0][0]>van[N][0]:van[0][1]>van[N][1], p=[], at=t=>om?1-t:t;
  for(let i=0;i<=N;i++)p.push(dir==="x"?[d.left+d.width*at(i/N),d.bottom]:[d.right,d.top+d.height*at(i/N)]);
  for(let i=N;i>=0;i--)p.push(dir==="x"?[d.left+d.width*at(i/N),d.top]:[d.left,d.top+d.height*at(i/N)]);return p};
 // every shape bends from its arc to its block: drawn on a layer over the page, then the real block takes its place
 function vorm(paren,vertr,klaar){if(red||!paren.length){if(klaar)klaar();return}
  const o=document.createElementNS(NS,"svg");o.setAttribute("class","bvorm");o.setAttribute("aria-hidden","true");document.body.appendChild(o);
  const ps=paren.map((p,i)=>{const e=document.createElementNS(NS,"path");e.setAttribute("fill",p.k);e.style.opacity=0;o.appendChild(e);return{...p,e,w:vertr+Math.min(i,36)*13}});
  const t0=performance.now(),D=760,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  (function f(t){let af=true;ps.forEach(p=>{let x=(t-t0-p.w)/D;if(x<1)af=false;p.e.style.opacity=x<0?0:1;x=Math.max(0,Math.min(1,x));const s=ease(x);
   p.e.setAttribute("d","M"+p.van.map((q,j)=>{const r=p.naar[j];return(q[0]+(r[0]-q[0])*s).toFixed(1)+","+(q[1]+(r[1]-q[1])*s).toFixed(1)}).join("L")+"Z")});
   if(!af&&document.contains(veld))requestAnimationFrame(f);else{o.remove();if(klaar)klaar()}})(t0)}
 const anim=(e,kf,duur,vertr)=>red||!e.animate?null:e.animate(kf,{duration:duur,delay:vertr,easing:"cubic-bezier(.2,.7,.2,1)",fill:"backwards"});
 // the bars that stay on top of the page (header and review bar)
 // where they end once stuck, whatever the scroll: on a phone the header scrolls away and only the review bar sticks
 const onderBalk=()=>Math.max(0,...["header.kop","#revbalk"].map(q=>{const e=$(q);if(!e)return 0;const cs=getComputedStyle(e);return cs.position==="sticky"||cs.position==="fixed"?(parseFloat(cs.top)||0)+e.offsetHeight:0}));
 const zichtbaar=(e,bak)=>{const d=e.getBoundingClientRect(),c=bak.getBoundingClientRect();return d.width>0&&d.bottom>c.top&&d.top<c.bottom&&d.top<innerHeight&&d.bottom>0};
 let huidig="";
 // the band fills the screen to the bottom; the neck joins the chosen arc in the ring to the top of the band
 function pas(){if(!huidig)return;const top=stroom.getBoundingClientRect().top;stroom.style.setProperty("--sh",Math.max(smal?380:420,innerHeight-Math.max(top,onderBalk())-14)+"px");
  const v=vormVan(huidig), m=svg.getScreenCTM(), vb=veld.getBoundingClientRect(), s=stroom.getBoundingClientRect();if(!v||!m){hals.innerHTML="";return}
  let[p,q]=[scherm(m,v.a0,v.r1),scherm(m,v.a1,v.r1)].map(([x,y])=>[x-vb.left,y-vb.top]).sort((a,b)=>a[0]-b[0]);const st=s.top-vb.top, l=s.left-vb.left, r=s.right-vb.left, ym=(Math.max(p[1],q[1])+st)/2;
  hals.innerHTML=`<path fill="${v.k}" d="M${p[0]},${p[1]} C${p[0]},${ym} ${l},${ym} ${l},${st} L${r},${st} C${r},${ym} ${q[0]},${ym} ${q[0]},${q[1]} Z"/>`}
 bloemPas=pas;
 function toon(sel,animeer){const[soort,id]=sel?sel.split(/:(.*)/s):[];
  svg.querySelectorAll(".bseg").forEach(e=>{const[s2,i2]=e.dataset.bl.split(/:(.*)/s);let aan=!sel;
   if(soort==="fam")aan=s2==="fam"?i2===id:s2==="spoor"?B.fam.find(f=>f.id===id).sporen.includes(i2):B.fam.find(f=>f.id===id).sporen.includes(B.CL[i2].sid);
   if(soort==="spoor")aan=s2==="fam"?B.fam.find(f=>f.id===i2).sporen.includes(id):s2==="spoor"?i2===id:B.CL[i2].sid===id;
   if(soort==="cl")aan=s2==="fam"?B.fam.find(f=>f.id===i2).sporen.includes(B.CL[id].sid):s2==="spoor"?i2===B.CL[id].sid:i2===id;
   // a cluster arc is only a few pixels in the small ring, so its storyline is outlined with it
   e.classList.toggle("uit",!aan);e.classList.toggle("gekozen",e.dataset.bl===sel||(soort==="cl"&&e.dataset.bl==="spoor:"+B.CL[id].sid))});
  BL.forEach(b=>b.ln.classList.toggle("uit",!!sel&&!hoort(b,soort,id)));
  const wasOpen=veld.classList.contains("open"), bv=bloem.getBoundingClientRect(), sy0=scrollY;
  // the field starts right under the sticky bars, so the search row above it is fully under them, never half
  const naarBoven=()=>{const top=veld.getBoundingClientRect().top+scrollY-onderBalk()+12;if(Math.abs(scrollY-top)>4)scrollTo({top,behavior:"instant"})};
  if(!sel){
   // back to the flower: the band closes and the ring grows back to the full flower (bending every block back crossed the
   // middle of the flower with dark shapes, review 2 december)
   huidig="";veld.classList.remove("open");stroom.hidden=true;stroom.innerHTML="";hals.innerHTML="";if(!animeer)return;
   naarBoven();const na=bloem.getBoundingClientRect(), dy=scrollY-sy0;
   if(na.width&&wasOpen)anim(bloem,[{transform:`translate(${bv.left-na.left}px,${bv.top-dy-na.top}px) scale(${bv.width/na.width})`},{transform:"none"}],650,0);return}
  huidig=sel;const s=stroomHtml(soort,id);stroom.innerHTML=s.html;stroom.style.setProperty("--k",s.k);stroom.hidden=false;veld.classList.add("open");
  // a full screen of band first, so the page is long enough to scroll to the same place at every level (no jump on a phone)
  stroom.style.setProperty("--sh",innerHeight+"px");
  if(animeer)naarBoven();
  pas();
  if(!animeer||red)return;
  // measure where every arc sits in the small flower before the flower starts moving, then: the flower folds in, the band
  // flows down out of the chosen arc, and each storyline, cluster and lesson bends out of its own arc into its place
  const m=svg.getScreenCTM(), dy=scrollY-sy0;
  const paren=[...stroom.querySelectorAll("[data-vorm]")].filter(e=>zichtbaar(e,e.closest(".sinhoud"))).map(e=>{const v=vormVan(e.dataset.vorm);if(!v)return null;const van=boogPt(v,m);return{k:v.k,van,naar:blokPt(e.getBoundingClientRect(),e.closest(".kols")&&!smal?"x":"y",van)}}).filter(Boolean);
  const na=bloem.getBoundingClientRect();
  if(!wasOpen&&na.width)anim(bloem,[{transform:`translate(${bv.left-na.left}px,${bv.top-dy-na.top}px) scale(${bv.width/na.width})`},{transform:"none"}],550,0);
  const w=wasOpen?0:420;
  anim(stroom,[{clipPath:"inset(0 0 100% 0 round 4px)"},{clipPath:"inset(0 0 0 0 round 4px)"}],650,w);
  anim(hals,[{opacity:0},{opacity:1}],400,w);
  stroom.classList.add("komt");vorm(paren,w+150,()=>stroom.classList.remove("komt"))}
 svg.addEventListener("click",e=>{const g=e.target.closest(".bseg");if(g)toon(huidig===g.dataset.bl?"":g.dataset.bl,true)});
 const kiesKlik=e=>{const b=e.target.closest("[data-bloem]");if(b){e.stopPropagation();toon(b.dataset.bloem,true)}};
 stroom.addEventListener("click",kiesKlik);kiesrij.addEventListener("click",kiesKlik);
 toon(kies&&kies.split(/:(.*)/s)[1]&&svg.querySelector(`[data-bl="${CSS.escape(kies)}"]`)?kies:"",false)}
function lessen(p){setNav("lessen");const LS=KB.lessen.filter(l=>inF("les",l)), qq=(p.get("q")||"").trim(), q=qq.toLowerCase(), th=SP[p.get("thema")]?p.get("thema"):null, focus=p.get("les");
 const zoekveld=`<input class="zoekveld" id="lzoek" placeholder="Zoek in alle lessen" value="${esc(qq)}">`;
 let inhoud;
 if(th){const s=SP[th], ls=lesVan(th).filter(l=>inF("les",l)&&(!q||(l.titel+" "+l.tekst).toLowerCase().includes(q))).sort(opDatum), eig=ls.filter(l=>l.sporen[0]===th), ook=ls.filter(l=>l.sporen[0]!==th), nx=ORDE[(ORDE.indexOf(th)+1)%ORDE.length];
  const nav=KB.families.map(f=>`<h5 style="--k:${f.kleur}">${ic("fam-"+f.id,14)}${esc(f.titel)}</h5>${f.sporen.filter(x=>!SP[x].reis).map(sid=>`<a href="#/lessen?thema=${sid}" class="${th===sid?"aan":""}" style="--k:${SP[sid].kleur}">${ic(sid,18)}<span>${esc(SP[sid].titel)}</span><i class="num">${lesEigen(sid).length}</i></a>`).join("")}`).join("");
  inhoud=`<div class="tweekol"><aside class="inhoud"><a href="#/lessen?weergave=thema"><b>← Alle thema's</b></a>${nav}</aside><div>
  <section class="lsectie" id="s-${th}" style="--k:${s.kleur}"><div class="lkop">${bol(th,s.kleur,56,30)}<div><h2>${esc(s.titel)}</h2><p>${esc(s.wat||eerste(s.kern))} <a href="#/thema/${th}">Naar het thema →</a></p></div></div>
  ${eig.length?`<div class="jlessen">${eig.map(l=>lesH(l,th)).join("")}</div>`:`<p class="leeg">Geen lessen gevonden.</p>`}
  ${ook.length?`<div class="oog" style="margin:34px 0 6px">Raken ook dit thema</div><div class="jlessen">${ook.map(l=>lesH(l,th)).join("")}</div>`:""}</section>
  <div class="volgende"><a class="knop licht" href="#/lessen?thema=${nx}">Volgende thema: ${esc(SP[nx].titel)} <span class="pijl">→</span></a></div></div></div>`;
 }else if(q){const hits=LS.filter(l=>(l.titel+" "+l.tekst).toLowerCase().includes(q));
  const per=ORDE.map(sid=>[sid,hits.filter(l=>(l.sporen||[])[0]===sid).sort(opDatum)]).filter(([,ls])=>ls.length);
  inhoud=`<p class="oog" style="margin-bottom:18px">${plural(hits.length,"les","lessen")} met "${esc(qq)}"</p>${per.map(([sid,ls])=>{const s=SP[sid];return`<section class="lsectie" style="--k:${s.kleur}"><div class="lkop">${bol(sid,s.kleur,48,26)}<div><h2>${esc(s.titel)}</h2></div></div><div class="jlessen">${ls.map(l=>lesH(l,sid)).join("")}</div></section>`}).join("")||`<p class="leeg">Geen lessen gevonden.</p>`}`;
 }else if(!p.get("weergave")){
  inhoud=lesBloem(LS);
 }else if(p.get("weergave")==="lijst"){
  // every lesson as one quick-click list, title plus theme (memo 28-11 17:02); the theme cards stay one click away
  const rij=ORDE.flatMap(sid=>LS.filter(l=>(l.sporen||[])[0]===sid).sort(opDatum)).concat(LS.filter(l=>!ORDE.includes((l.sporen||[])[0])));
  inhoud=`<section class="lsectie lijst jlessen" style="max-width:980px">${rij.map(l=>lesH(l,(l.sporen||[]).find(x=>SP[x]))).join("")}</section>`;
 }else{
  inhoud=KB.families.filter(f=>f.sporen.some(x=>!SP[x].reis&&spIn(x))).map(f=>`<div class="fkop" style="--k:${f.kleur}">${ic("fam-"+f.id,16)}${esc(f.titel)}</div><div class="lgrid">${f.sporen.filter(x=>!SP[x].reis&&spIn(x)).map(sid=>{const s=SP[sid], ls=lesEigen(sid), top=(s.toplessen||[]).filter(x=>LES[x]).slice(0,3).map(x=>LES[x]);
   return`<a class="lkaart" href="#/lessen?thema=${sid}" style="--k:${s.kleur}"><span class="kop">${bol(sid,s.kleur,44,24)}<span><h3>${esc(s.titel)}</h3><span class="tel num">${plural(ls.length,"les","lessen")}</span></span></span><ul>${(top.length?top:ls.slice(0,3)).map(l=>`<li>${esc(l.titel)}</li>`).join("")}</ul><span class="meer">Lees de lessen →</span></a>`}).join("")}</div>`).join("");
 }
 main.innerHTML=`<div class="wrap"><div class="pagkop"><h1>Lessen${th?`: ${esc(SP[th].titel)}`:""}</h1><p>${th?`${plural(lesEigen(th).length,"les","lessen")} uit dit thema, op volgorde van tijd, en daarna ${lesVan(th).length-lesEigen(th).length} die het ook raken. Klik een les voor de voorbeelden waar ze uit komt.`:`${FS?`${plural(LS.length,"les","lessen")} in je filter`:`${KB.lessen.length} lessen uit vijftien thema's`}. Klik een les om haar te lezen, of zoek door alle lessen heen.`}</p><div class="lzoekrij">${zoekveld}${!th&&!q?`<span class="seg" role="group" aria-label="Weergave"><a href="#/lessen" class="${!p.get("weergave")?"aan":""}">Als bloem</a><a href="#/lessen?weergave=lijst" class="${p.get("weergave")==="lijst"?"aan":""}">Als lijst</a><a href="#/lessen?weergave=thema" class="${p.get("weergave")==="thema"?"aan":""}">Per thema</a></span>`:""}</div></div>${inhoud}</div>`;
 const z=$("#lzoek");if(z)z.oninput=()=>{clearTimeout(z.t);z.t=setTimeout(()=>{const n=new URLSearchParams(p);z.value?n.set("q",z.value):n.delete("q");n.delete("les");history.replaceState(null,"","#/lessen?"+n.toString());lessen(n);const m=$("#lzoek");m.focus();m.setSelectionRange(m.value.length,m.value.length)},250)};
 if(!th&&!q&&!p.get("weergave"))bloemStart(LS,p.get("bloem")||"");
 if(focus){const el=document.getElementById("l-"+focus);if(el)el.scrollIntoView({block:"center"});toonLes(focus,th||(LES[focus]&&(LES[focus].sporen||[])[0]))}}

/* ================= toolbox ================= */
const ST={beschikbaar:["ok","Beschikbaar","Vrij te gebruiken. In de online kennisbank staat hier de download; tot die tijd stuurt het projectteam het bestand op verzoek."],"op-aanvraag":["aanvraag","Op aanvraag","Vraag het projectteam om een versie zonder namen of vertrouwelijke delen."],intern:["intern","Intern","Alleen binnen de gemeente en de netbeheerder."]};
// every tool its own picture (memo 29-11 22:23): a template its first page, any other tool a photo of one of its moments, not one used
// before on the same page, else one of its theme's pictures
let fotoGebruikt=new Set();
const fotosVan=es=>es.filter(zichtbaar).flatMap(e=>(e.fotos||[]).map(f=>f.src));
function toolFoto(t,th){const eigen=[...fotosVan((t.momenten||[]).map(g=>EV[g])),...th.flatMap(x=>SP[x].beelden||[SP[x].beeld]).filter(Boolean)];
 const vrij=xs=>xs.find(x=>!fotoGebruikt.has(x));
 const f=vrij(eigen)||vrij(th.flatMap(x=>fotosVan(momVan(x))))||vrij(fotosVan(KB.gebeurtenissen))||eigen[0];if(f)fotoGebruikt.add(f);return f}
// what kind of tool it is, read from its title; the first rule that fits wins (Desk 1-12, R222)
const SOORT_IC=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TSOORT=[
 ["rekenmodel","Rekenmodel",/berekening|kostenmodel|rekensjabloon|begroting|tariefmodel|multicriteria|gelijktijdigheid/i,'<rect x="5" y="2.5" width="14" height="19" rx="2"/><rect x="8" y="5.5" width="8" height="3.5" rx=".6"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>'],
 ["overeenkomst","Overeenkomst",/overeenkomst|contract|akte|bruikleen|afsprakenmatrix/i,'<path d="M6 2.5h8l4 4v15H6z"/><path d="M14 2.5v4h4M9 10h6M9 13h6"/><path d="M8.5 18.5c1-1.6 1.8-1.6 2.3 0s1.4 1.5 2.2-.1c.5-1 1.2-1 2.2.1"/>'],
 ["werkwijze","Werkwijze",/werkvorm|agendaplaat|^het innovatieproces$|handleiding|werkwijze|procedure|symptoomboom|vier vragen|uitbetalen/i,'<circle cx="5" cy="18" r="2"/><circle cx="12" cy="11" r="2"/><circle cx="19" cy="5" r="2"/><path d="M6.6 16.6l3.8-4.2M13.6 9.6l3.8-3.4"/>'],
 ["sjabloon","Sjabloon",/sjabloon|formulier|templateset|vragenlijst|apparatenkaarten|energierapport|dossier|impactmeting/i,'<rect x="4.5" y="2.5" width="15" height="19" rx="2"/><path d="M7.5 7.5l1.2 1.2 2.1-2.4M13 8h4M7.5 13.5l1.2 1.2 2.1-2.4M13 14h4M8 19h8"/>'],
 ["eisen","Eisen en principes",/eisen|specificatie|standaard|principes|rechten|use-case/i,'<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/><path d="M3 8h0M3 12h0M3 16h0" stroke-width="2.4"/>'],
 ["analyse","Analyse of toets",/analyse|audit|toets|scan|rijpheid/i,'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3L21 21M7.5 12.5v-2M10.5 12.5v-4.5M13.5 12.5V10"/>'],
 ["kaart","Kaart of schema",/schema|kaart|atlas|overzicht|model voor/i,'<circle cx="5" cy="6" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M7.2 6h9.6M6.1 8l4.8 8M17.9 8l-4.8 8"/>'],
 ["onderbouwing","Strategie of onderbouwing",/strategie|verantwoording/i,'<path d="M4 20V10l8-6 8 6v10z"/><path d="M9 20v-6h6v6"/>']];
const toolSoort=t=>TSOORT.find(x=>x[2].test(t.titel))||TSOORT[TSOORT.length-1];
// group colours and icons, from the toolbox lab (website/labs/toolbox/tb.js)
const CATSTIJL={"innovatieproces":["#006636",'<path d="M3 19h4v-4h4v-4h4V7h4"/><path d="M16 3h4v4"/>'],
 "contracten-en-afspraken":["#005F8A",'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h3.5"/>'],
 "inkopen-en-eisen":["#A8102F",'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10l1.5 1.5 3-3M8.5 16l1.5 1.5 3-3"/>'],
 "juridisch-en-bestuurlijk":["#93093F",'<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>'],
 "geld-en-verrekening":["#8F5500",'<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>'],
 "techniek-en-data":["#2F6F94",'<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>'],
 "sociaal-en-impact":["#B06A00",'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15.5 14.5c3 0 5.5 2 5.5 5"/>']};
const catStijl=id=>CATSTIJL[id]||["#243644",""];
function toolStuk(t){const s=toolSoort(t);
 return`<button class="stuk" data-tool="${esc(t.id)}" style="--k:${catStijl(t.categorie)[0]}"><span class="soort">${SOORT_IC(s[3])}${esc(s[1])}</span><b>${esc(t.titel)}${BLAD&&OP.tool[t.id]?`<span class="optag">opmerking</span>`:""}</b><span class="stvoet">${esc((ST[t.status]||ST.intern)[1])}</span></button>`}
// which drawers are open: the first by default, every drawer with a hit while searching or filtering
let laOpen=null;
function toolLa(c,ts,open){const k=catStijl(c.id), tel=s=>ts.filter(t=>t.status===s).length;
 const st=Object.keys(ST).map(s=>[tel(s),ST[s][1].toLowerCase()]).filter(([n])=>n).map(([n,w])=>`${n} ${w}`).join(" · ");
 return`<section class="la${open?" open":""}" id="c-${c.id}" style="--k:${k[0]}"><button class="lafront" data-la="${c.id}" aria-expanded="${open}" aria-controls="w-${c.id}">
  <span class="glyph">${SOORT_IC(k[1])}</span><span class="etiket"><b>${esc(c.titel)}</b><small>${esc(c.uitleg||"")}</small></span><span class="latel">${plural(ts.length,"tool","tools")}${st?` · ${st}`:""}</span><span class="lagreep" aria-hidden="true"></span></button>
  <div class="wand" id="w-${c.id}"><div class="haken">${ts.map(toolStuk).join("")}</div></div></section>`}
function toolKaart(t){const th=(t.verhaallijnen||[]).filter(x=>SP[x]), k=th[0]?SP[th[0]].kleur:"var(--navy)", f=t.duim?null:toolFoto(t,th);
 return`<button class="vel" data-item="tool:${esc(t.id)}" data-tool="${esc(t.id)}" style="--k:${k}">${t.duim?`<span class="papier"><img src="${esc(t.duim)}" alt="" loading="lazy"></span>`:f?`<span class="papier foto"><img src="${esc(f)}" alt="" loading="lazy"><span class="vic">${th[0]?bol(th[0],k,40,22):""}</span></span>`:`<span class="papier leeg">${th[0]?bol(th[0],k,48,26):""}<small>${esc((ST[t.status]||ST.intern)[1])}</small></span>`}<h3>${esc(t.titel)}${BLAD&&OP.tool[t.id]?`<span class="optag">opmerking</span>`:""}</h3></button>`}  // a sheet of paper with the template's first page, title under it; the drawer carries the rest (memos 28-11 17:02, 29-11 21:37 and 22:23)
function toolbox(p){setNav("toolbox");fotoGebruikt=new Set();const q=(p.get("q")||"").toLowerCase(), wie=p.get("wie")||"";
 const past=t=>toolZichtbaar(t)&&inF("tool",t)&&(!wie||t.voor_wie===wie||t.voor_wie==="iedereen")&&(!q||(t.titel+" "+t.wat).toLowerCase().includes(q));
 const secties=KB.categorieen.map(c=>[c,KB.tools.filter(t=>t.categorie===c.id&&past(t))]).filter(([,ts])=>ts.length);
 const kaart=toolKaart;if(!laOpen)laOpen=new Set();
 const seg=["","gemeente","netbeheerder","coöperatie"].map(w=>`<button data-wie="${w}" class="${wie===w?"aan":""}">${w||"alle rollen"}</button>`).join("");
 const uit=KB.tools.filter(t=>t.pagina&&past(t));
 main.innerHTML=`<div class="wrap"><div class="pagkop"><h1>Toolbox</h1><p>Wat het project maakte en gebruikte: contracten, eisen, rekenmodellen en werkvormen, in zeven groepen. Klik een tool voor de uitleg, hoe je eraan komt, en de momenten waar hij een rol speelde.</p></div></div>
 <div class="tbfilter"><div class="wrap"><input class="zoekveld" id="tzoek" placeholder="Zoek een tool" value="${esc(p.get("q")||"")}"><span class="seg">${seg}</span><nav class="cats">${secties.map(([c])=>`<a href="#c-${c.id}" data-scroll="c-${c.id}" data-la-op="${c.id}">${esc(c.titel)}</a>`).join("")}</nav></div></div>
 <div class="wrap">${secties.length?`<section class="tbtop"><div class="ckop"><div><h2>Alle tools, per groep</h2><p>Zeven laden. Trek er een open; elk stuk laat met zijn icoon zien wat voor tool het is.</p></div><span class="tel">${plural(secties.reduce((n,[,ts])=>n+ts.length,0),"tool","tools")}</span></div>
 <div class="soortlegenda">${TSOORT.filter(x=>secties.some(([,ts])=>ts.some(t=>toolSoort(t)===x))).map(x=>`<span>${SOORT_IC(x[3])}${esc(x[1])}</span>`).join("")}</div>
 <div class="kast">${secties.map(([c,ts],i)=>toolLa(c,ts,q||wie?true:laOpen.size?laOpen.has(c.id):i===0)).join("")}</div></section>`:`<p class="leeg">Geen tools gevonden.</p>`}${uit.length?`<section class="tbtop"><div class="ckop"><div><h2>Uitgewerkt en klaar om te gebruiken</h2><p>Sjablonen die je meteen kunt openen, afdrukken of downloaden.</p></div><span class="tel">${plural(uit.length,"sjabloon","sjablonen")}</span></div><div class="tools plank">${uit.map(kaart).join("")}</div></section>`:""}</div>`;
 const z=$("#tzoek");z.oninput=()=>{clearTimeout(z.t);z.t=setTimeout(()=>{const n=new URLSearchParams(p);z.value?n.set("q",z.value):n.delete("q");n.delete("tool");history.replaceState(null,"","#/toolbox?"+n.toString());toolbox(n);const m=$("#tzoek");m.focus();m.setSelectionRange(m.value.length,m.value.length)},200)};
 if(p.get("tool"))toonTool(p.get("tool"))}
// Word to fill in, pdf to read or print (memo 29-11 21:37: no more .md); the sheet carries the pdf only for the reader's own tools
const sjabloonKnoppen=t=>`${t.docx?`<button class="knop licht" data-bestand="${esc(t.id)}" data-soort="docx">${lijn("download")} Download Word</button>`:""}${t.sjabloon_pdf?`<button class="knop licht" data-bestand="${esc(t.id)}" data-soort="pdf">${lijn("download")} Download pdf</button>`:""}`;
// the template large over the page instead of a small box to scroll in (memo 29-11 21:37)
function bekijkTool(id){const t=TOOL[id];if(!t||!t.voorbeeld)return;
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak bekijk" role="dialog" aria-modal="true" aria-label="${esc(t.titel)}"><div class="bkop"><button class="knop licht" data-tool="${esc(id)}">← Terug naar de tool</button><span class="knoppen">${sjabloonKnoppen(t)}</span><button class="sluit" data-sluit aria-label="Sluiten">×</button></div><article class="sjabloonvol">${t.voorbeeld}</article></div></div>`;
 const b=$("#lade .sluit");if(b)b.focus({preventScroll:true})}
function toonTool(id){const t=TOOL[id];if(!t)return;const st=ST[t.status]||ST.intern, th=(t.verhaallijnen||[]).filter(x=>SP[x]);
 const mom=(t.momenten||[]).map(g=>EV[g]).filter(zichtbaar), k=th[0]?SP[th[0]].kleur:"#243644";
 $("#lade").innerHTML=`<div class="lade" data-sluit><div class="vak${t.pagina?" breed":""}" data-item="tool:${esc(id)}" role="dialog" aria-modal="true" aria-label="${esc(t.titel)}"><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <span class="oog">${esc((CAT[t.categorie]||{}).titel||"")}</span><h2>${esc(t.titel)}</h2><p style="font-size:17px">${esc(t.wat)}</p>${revBlok("tool",id)}
 ${BLAD?opm("tool",id,"Jouw opmerking bij deze tool","Klopt de beschrijving, en mag hij gedeeld worden?"):""}
 ${t.pdf?`<div class="blok"><h4>Het document</h4><div class="knoppen"><button class="knop" data-pdf="${esc(id)}" data-pdfdoe="open">Open de pdf <span class="pijl">→</span></button><button class="knop licht" data-pdf="${esc(id)}" data-pdfdoe="dl">${lijn("download")} Download (.pdf${t.pdf_mb?", "+String(t.pdf_mb).replace(".",",")+" MB":""})</button></div></div>`:""}
 ${t.pagina?`<div class="blok"><h4>Het sjabloon</h4><div class="knoppen"><button class="knop" data-bekijk="${esc(id)}">Bekijk de tool <span class="pijl">→</span></button>${sjabloonKnoppen(t)}</div>${opmBlok("sjabloon",id)}</div>`
 :t.pdf?"":`<div class="blok"><h4>Hoe kom je eraan</h4><div class="status"><span class="badge ${st[0]}">${st[1]}</span><p>${t.status_reden&&t.status!=="beschikbaar"?esc(t.status_reden.charAt(0).toUpperCase()+t.status_reden.slice(1))+". ":""}${st[2]}</p></div></div>`}
 <div class="blok"><h4>Voor wie</h4><p>${esc(t.voor_wie||"iedereen")}</p></div>
 ${th.length?`<div class="blok"><h4>Thema's</h4><div class="combi">${th.map(x=>`<a href="#/thema/${x}" style="--k:${SP[x].kleur}">${bol(x,SP[x].kleur,30,17)}${esc(SP[x].titel)}</a>`).join("")}</div></div>`:""}
 ${mom.length?`<div class="blok"><h4>Waar hij een rol speelde</h4>${mom.map(e=>vbKaart(e,k,(e.sporen||[])[0]||th[0])).join("")}</div>`:""}
 ${(t.lessen||[]).filter(x=>LES[x]).length?`<div class="blok"><h4>Lessen die hij helpt uitvoeren</h4>${t.lessen.map(x=>LES[x]).filter(Boolean).map(l=>lesH(l,(l.sporen||[])[0])).join("")}</div>`:""}
 </div></div>`;const b=$("#lade .sluit");if(b)b.focus()}
function sluitLade(){if(!$("#lade").innerHTML)return;$("#lade").innerHTML="";if(lvTerug&&document.contains(lvTerug))lvTerug.focus({preventScroll:true});lvTerug=null;const{seg,p}=parse();if(p.get("tool")||p.get("les")||p.get("vraag")){p.delete("tool");p.delete("les");p.delete("vraag");history.replaceState(null,"","#/"+seg.join("/")+"?"+p.toString())}}

/* ================= whitepapers, zoeken ================= */
function whitepapers(){setNav("whitepapers");const ws=KB.whitepapers.filter(w=>modus==="alles"||w.zichtbaar);
 main.innerHTML=`<div class="wrap"><div class="pagkop"><h1>Whitepapers</h1><p>Wat het project leerde, per lezer uitgewerkt. Klik een omslag voor het inkijkexemplaar.</p></div><div class="wps">${ws.map(wpKaart).join("")}</div>${modus==="alles"?"":`<p class="leeg">De whitepapers zijn voorlopig alleen voor de projectkring.</p>`}</div>`}
function zoek(p){setNav(BLAD?"-":"");const q=(p.get("q")||"").trim().toLowerCase();if(!q){location.hash="#/";return}
 const has=s=>String(s||"").toLowerCase().includes(q);
 const th=KB.sporen.filter(s=>spIn(s.id)&&(has(s.titel)||has(s.wat)||has(s.kern))), ls=KB.lessen.filter(l=>inF("les",l)&&(has(l.titel)||has(l.tekst))),
  ev=KB.gebeurtenissen.filter(e=>zichtbaar(e)&&inF("moment",e)&&(has(e.titel)||has(e.samenvatting))), ts=KB.tools.filter(t=>toolZichtbaar(t)&&inF("tool",t)&&(has(t.titel)||has(t.wat)));
 // the Leeragenda as one group: its questions and the worked-out questions under it (Desk R90, 1-12)
 const la=[...((KB.leeragenda||{}).vragen||[]).filter(v=>has(v.vraag)||has((v.antwoord||[]).join(" "))).map(v=>({href:`#/leeragenda?vraag=${encodeURIComponent(v.id)}`,doel:v.doel,t:v.vraag})),
  ...(KB.leervragen||[]).filter(v=>inF("lv",v)&&(has(v.vraag)||has((v.zinnen||[]).map(z=>z.t).join(" ")))).map(v=>({href:`#/leervragen?lv=${encodeURIComponent(v.id)}`,doel:v.doel,t:v.vraag}))];
 const blok=(t,n,inh)=>n?`<section class="sectie" style="padding-top:36px"><div class="skop"><div><div class="lijn"></div><h2>${t}</h2></div></div>${inh}</section>`:"";
 main.innerHTML=`<div class="wrap"><div class="pagkop"><h1>Zoeken: ${esc(p.get("q"))}</h1><p class="num">${plural(th.length,"thema","thema's")} · ${plural(ls.length,"les","lessen")} · ${plural(ev.length,"moment","momenten")} · ${plural(ts.length,"tool","tools")} · ${plural(la.length,"onderzoeksvraag","onderzoeksvragen")}</p></div>
 ${blok("Thema's",th.length,`<div class="paneel" style="grid-template-columns:minmax(0,1fr)"><div class="rijen">${th.map(themaRij).join("")}</div></div>`)}
 ${blok("Lessen",ls.length,`<div class="zres">${ls.slice(0,30).map(l=>`<a href="#/lessen?thema=${(l.sporen||[])[0]||""}&les=${encodeURIComponent(l.id)}"><small>${esc((SP[(l.sporen||[])[0]]||{}).titel||"")}</small><b>${esc(l.titel)}</b></a>`).join("")}</div>`)}
 ${blok("Momenten",ev.length,`<div class="zres">${ev.slice(0,30).map(e=>`<a href="${tl(e.sporen||[],e.id)}"><small class="num">${esc(datum(e))}</small><b>${esc(e.titel)}</b></a>`).join("")}</div>`)}
 ${blok("Tools",ts.length,`<div class="zres">${ts.map(t=>`<a href="#/toolbox?tool=${encodeURIComponent(t.id)}"><small>${esc((CAT[t.categorie]||{}).titel||"")}</small><b>${esc(t.titel)}</b></a>`).join("")}</div>`)}
 ${blok("Onderzoeksvragen",la.length,`<div class="zres">${la.slice(0,30).map(v=>`<a href="${v.href}"><small>${esc(v.doel||"")}</small><b>${esc(v.t)}</b></a>`).join("")}</div>`)}</div>`}
/* ================= leeragenda: the wheel per learning goal (c8, approved by Yvo on 1-12) ================= */
// KB.leeragenda.vragen holds every question of the agenda with its verdict and our answer (maak-site.py, from the inputs of
// labs/leeragenda/maak-c7.py). Choose a goal in the wheel (on a phone in the row of buttons): under it are all its questions, each opening our
// answer. Publiek shows the public wording (ap: no internal sentences, organisations by their role); Alles marks the sentences that rest
// on internal documents of the municipality. ?leerdoel=<titel> chooses a goal, ?vraag=<id> opens a question (the FAQ's links).
const OO8={
 "beantwoord":{k:"beantwoord",woord:"Beantwoord",kleur:"#2E7D59",v:'<svg viewBox="0 0 14 14"><rect x="1.5" y="1.5" width="11" height="11" rx="1.5" fill="currentColor"/></svg>'},
 "deels":{k:"deels",woord:"Deels",kleur:"#B07A2E",v:'<svg viewBox="0 0 14 14"><rect x="2" y="2" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2 3.5A1.5 1.5 0 0 1 3.5 2H7v10H3.5A1.5 1.5 0 0 1 2 10.5z" fill="currentColor"/></svg>'},
 "geleerd door te falen":{k:"falen",woord:"Geleerd door te falen",kleur:"#B4566F",v:'<svg viewBox="0 0 14 14"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'},
 "niet":{k:"niet",woord:"Niet aangeraakt",kleur:"#8A8175",v:'<svg viewBox="0 0 14 14"><rect x="2" y="2" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'}};
const VOLG8=Object.keys(OO8), oo8=v=>OO8[v.oordeel]||OO8.niet;
const vorm8=(o,px)=>`<span class="ic" style="width:${px||13}px;height:${px||13}px;color:${(OO8[o]||OO8.niet).kleur}" aria-hidden="true">${(OO8[o]||OO8.niet).v}</span>`;
const label8=o=>`<span class="ovl" style="display:inline-flex;align-items:center;gap:6px;font:600 13px Inter,sans-serif;white-space:nowrap">${vorm8(o)}${esc((OO8[o]||OO8.niet).woord)}</span>`;
const LA=Object.fromEntries(((KB.leeragenda||{}).vragen||[]).map(v=>[v.id,v]));
const laIcoon=d=>`img/leerdoelen/${d.titel.toLowerCase()}.png`;
const LA_BREUK={"Energierechtvaardigheid":["Energie-","rechtvaardigheid"]};
const LA_MND=["jan","feb","mrt","apr","mei","jun","jul","aug","sep","okt","nov","dec"];
const laDat=d=>{if(!d)return"datum onbekend";const [j,m,g]=String(d).split("-");return g?`${+g} ${LA_MND[+m-1]} ${j}`:m?`${LA_MND[+m-1]} ${j}`:j};
const LA_EASE="cubic-bezier(.22,1,.36,1)", laStil=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const LC=300,LR1=76,LR2=192,LR3=200,LR4=262;
const laPt=(r,a)=>[LC+r*Math.sin(a),LC-r*Math.cos(a)];
function laBoog(r1,r2,a1,a2){const g=a2-a1>Math.PI?1:0,[x1,y1]=laPt(r2,a1),[x2,y2]=laPt(r2,a2),[x3,y3]=laPt(r1,a2),[x4,y4]=laPt(r1,a1);
 return`M${x1.toFixed(1)} ${y1.toFixed(1)}A${r2} ${r2} 0 ${g} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}L${x3.toFixed(1)} ${y3.toFixed(1)}A${r1} ${r1} 0 ${g} 0 ${x4.toFixed(1)} ${y4.toFixed(1)}Z`}
const LA_VUL={beantwoord:'fill="#2E7D59" stroke="#2E7D59" stroke-width="1"',deels:'fill="url(#p8-deels)" stroke="#C08A3E" stroke-width=".8"',falen:'fill="url(#p8-falen)" stroke="#C47188" stroke-width="1"',niet:'fill="#fff" stroke="#C9C0B3" stroke-width="1" stroke-dasharray="3 2"'};
// the page's state survives a redraw (Publiek or Alles, a filter, a comment): the chosen goal by its title
const L8={doelen:[],alle:[],midden:[],span:[],stap:0,keuze:-1,hoek:0,herk:"",titel:"",open:null};
function leeragenda(p){setNav("leeragenda");const A=KB.leeragenda;if(!A||!A.vragen){niet();return}
 // with a filter: the questions whose moments or lessons are in it
 const ALLE=A.vragen.filter(v=>!FS||v.momenten.some(g=>EV[g]&&inF("moment",EV[g]))||v.lessen.some(x=>LES[x]&&inF("les",LES[x])));
 L8.alle=ALLE;L8.doelen=A.leerdoelen.map(d=>Object.assign({},d,{vragen:ALLE.filter(v=>v.doel===d.titel).sort((a,b)=>VOLG8.indexOf(a.oordeel)-VOLG8.indexOf(b.oordeel)||(b.jaar21-a.jaar21)||a.id.localeCompare(b.id))})).filter(d=>d.vragen.length);
 const n21=ALLE.filter(v=>v.groep==="2021").length, nst=ALLE.filter(v=>v.groep==="start").length, nlt=ALLE.filter(v=>v.groep==="later").length, nd=L8.doelen.length;
 const slot=`Bron: leeragenda van het Slim Strandnet. Bij de start: ${n21} vragen uit de werkconferentie van 2021 en ${nst} vragen die voor de exploratiestrategie zijn opgehaald. Later toegevoegd: ${nlt} vragen, elk met het moment waarop ze opkwamen; een paar stonden al in stukken van vóór de start.${ALLE.some(v=>v.voorlopig)?" Een oordeel met 'voorstel' is nog niet nagelopen.":""}`;
 main.innerHTML=`<div class="la8"><div class="band"><div class="wrap"><div class="pagkop"><span class="oog">Kennisbank · Onderzoeksvragen</span><h1>${["Geen","Eén","Twee","Drie","Vier","Vijf","Zes"][nd]||nd} ${nd===1?"leerdoel":"leerdoelen"}, ${ALLE.length} vragen</h1>
 <p>De leeragenda van 2021 en de vragen die later opkwamen, elk met het antwoord dat het project vond. Kies een leerdoel in het wiel; eronder staan al zijn vragen, en elke vraag opent het antwoord met de lessen waaruit het bestaat.</p></div></div></div>
 <div class="wrap">${ALLE.length?`<div class="wiel" id="wiel"></div><div class="kiesrij" id="kiesrij" role="group" aria-label="Kies een leerdoel"></div>
 <p class="sleutel">${VOLG8.map(o=>`<span>${vorm8(o,12)}${esc(OO8[o].woord)}</span>`).join("")}</p><p class="wenk" id="wenk">Kies een leerdoel in het wiel.</p><section class="vak8" id="vak8" hidden></section>`:`<p class="leeg">Geen vragen met dit filter.</p>`}
 <p class="slot">${esc(slot)}</p>${lvSectie()}<div style="height:40px"></div></div></div>`;
 if(!ALLE.length)return;
 laTeken();
 // the goal chosen before the redraw, or the one the address names, comes back without turning the wheel again
 const vr=LA[p.get("vraag")], wil=vr&&ALLE.includes(vr)?vr.doel:p.get("leerdoel")||L8.titel, i=L8.doelen.findIndex(d=>d.titel===wil), herk=L8.herk;
 if(i>-1){const w=$(".la8");w.style.setProperty("--draai","0s");laKies(i);if(wil===L8.titel){L8.herk=herk;laVak(false)}requestAnimationFrame(()=>requestAnimationFrame(()=>w.style.removeProperty("--draai")))}
 if(vr&&ALLE.includes(vr))laVraag(vr.id)}
/* the wheel: the goals inside with icon and name, the questions in the outer ring (image only, not to be clicked one by one) */
function laTeken(){const gap=.035, D=L8.doelen;L8.stap=(2*Math.PI-gap*D.length)/L8.alle.length;L8.keuze=-1;L8.hoek=0;const stap=L8.stap;let a=gap/2,s="";
 // does the name fit upright under the icon? For a narrow goal (Dialoog, Buitenruimte) the name runs along the radius, beside the icon
 const binnenOk=d=>d.vragen.length*stap*((LR1+LR2)/2)>=96;
 D.forEach((d,i)=>{const a1=a,a2=a+stap*d.vragen.length,m=(a1+a2)/2;L8.midden[i]=m;L8.span[i]=[a1,a2];
  const binnen=binnenOk(d),ico=binnen?40:28,regels=LA_BREUK[d.titel]||[d.titel];
  const rc=binnen?(LR1+LR2)/2+6:LR2-22,[ix,iy]=laPt(rc,m);
  const hoog=binnen?ico+4+regels.length*14:ico, y0=iy-hoog/2;
  let rechtop=`<image href="${laIcoon(d)}" x="${(ix-ico/2).toFixed(1)}" y="${y0.toFixed(1)}" width="${ico}" height="${(ico*1.045).toFixed(1)}"/>`;
  if(binnen)rechtop+=regels.map((r,j)=>`<text class="naam" x="${ix.toFixed(1)}" y="${(y0+ico+16+j*14).toFixed(1)}" text-anchor="middle">${esc(r)}</text>`).join("");
  let g=`<g class="doel" data-doel="${i}" data-lakies="${i}" style="--ux:${Math.sin(m).toFixed(3)};--uy:${(-Math.cos(m)).toFixed(3)}">
   <path class="vlak" d="${laBoog(LR1,LR4,a1,a2)}"/>
   <path class="sector" d="${laBoog(LR1,LR2,a1,a2)}" tabindex="0" role="button" aria-label="${esc(d.titel)}, ${d.vragen.length} vragen"/>
   <g class="rechtop" style="transform-origin:${ix.toFixed(1)}px ${iy.toFixed(1)}px">${rechtop}</g>`;
  d.vragen.forEach((v,j)=>{const b1=a+stap*j+.004,b2=a+stap*(j+1)-.004;g+=`<path class="v" d="${laBoog(LR3,LR4,b1,b2)}" ${LA_VUL[oo8(v).k]} aria-hidden="true"/>`});
  if(!binnen){const rm=(LR1+6+LR2-36)/2,[nx,ny]=laPt(rm,m),hk=(m*180/Math.PI-90).toFixed(1);
   g+=`<g class="radiaal" data-rad="${i}" style="transform-origin:${nx.toFixed(1)}px ${ny.toFixed(1)}px"><text class="naam smal" x="${nx.toFixed(1)}" y="${(ny+4).toFixed(1)}" text-anchor="middle" transform="rotate(${hk} ${nx.toFixed(1)} ${ny.toFixed(1)})">${esc(d.titel)}</text></g>`}
  s+=g+"</g>";a=a2+gap});
 const w=$("#wiel");
 w.innerHTML=`<svg viewBox="-40 -40 680 680" role="group" aria-label="Wiel: ${esc(String(D.length))} leerdoelen binnen, ${L8.alle.length} vragen in de buitenring">
 <defs><pattern id="p8-deels" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#EDD3A8"/><rect width="3" height="6" fill="#D2A260"/></pattern>
 <pattern id="p8-falen" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><path d="M1.5 1.5l5 5M6.5 1.5l-5 5" stroke="#C47188" stroke-width="1.3" stroke-linecap="round"/></pattern>
 <filter id="zacht" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#0C5D74" flood-opacity=".12"/></filter></defs>
 <g class="draai" id="draai">${s}<path id="randsel" d=""/></g><circle cx="${LC}" cy="${LC}" r="${LR1-8}" fill="#fff" filter="url(#zacht)"/><g class="mid" id="mid"></g></svg>`;
 w.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches(".sector")){e.preventDefault();laKies(+e.target.closest(".doel").dataset.doel)}});
 // a mouse click on the wheel draws no focus frame round it; with the keyboard there is one outline in the shape of the field
 w.addEventListener("mousedown",e=>{if(e.target.closest(".doel"))e.preventDefault()});
 $("#kiesrij").innerHTML=D.map((d,i)=>`<button type="button" data-lakies="${i}" aria-pressed="false"><img src="${laIcoon(d)}" alt="" width="24" height="25">${esc(d.titel)}</button>`).join("");
 laNamen(0);laMidden()}
// a name along the radius is never upside down: after turning it flips round its own middle when needed
function laNamen(h){document.querySelectorAll(".la8 .radiaal").forEach(g=>{const i=+g.dataset.rad;let s=(L8.midden[i]*180/Math.PI-90+h)%360;s=(s+540)%360-180;
 g.style.transform=(s>90||s<-90)?"rotate(180deg)":""})}
// the middle: the total, or the chosen goal with icon and name
function laMidden(){const m=$("#mid"),d=L8.doelen[L8.keuze];
 if(!d){m.innerHTML=`<text class="g1" x="${LC}" y="${LC+8}" text-anchor="middle">${L8.alle.length}</text><text class="g2" x="${LC}" y="${LC+30}" text-anchor="middle">vragen</text>`}
 else{const r=LA_BREUK[d.titel]||[d.titel],y0=LC+12;
  m.innerHTML=`<image href="${laIcoon(d)}" x="${LC-21}" y="${LC-56}" width="42" height="44"/>`+r.map((x,j)=>`<text class="t1" x="${LC}" y="${y0+j*19}" text-anchor="middle" style="${r.length>1?"font-size:14.5px":""}">${esc(x)}</text>`).join("")+
  `<text class="g2" x="${LC}" y="${y0+r.length*19+6}" text-anchor="middle">${d.vragen.length} vragen</text>`}
 if(!laStil())m.animate([{opacity:0},{opacity:1}],{duration:320,easing:LA_EASE})}
// choosing: per goal only; the goal turns to the bottom, the page stays where it is
function laKies(i){L8.keuze=L8.keuze===i?-1:i;L8.titel=L8.keuze<0?"":L8.doelen[L8.keuze].titel;
 const wil=L8.keuze<0?0:180-L8.midden[L8.keuze]*180/Math.PI;L8.hoek=L8.hoek+((wil-L8.hoek)%360+540)%360-180;
 $("#draai").style.transform=`rotate(${L8.hoek}deg)`;
 document.querySelectorAll(".la8 .rechtop").forEach(g=>g.style.transform=`rotate(${-L8.hoek}deg)`);
 laNamen(L8.hoek);
 document.querySelectorAll(".la8 .doel").forEach(g=>{const aan=+g.dataset.doel===L8.keuze;g.classList.toggle("aan",aan);g.style.transform=aan?"translate(calc(var(--ux) * 7px),calc(var(--uy) * 7px))":""});
 const rs=$("#randsel");rs.classList.toggle("aan",L8.keuze>-1);
 if(L8.keuze>-1){const [a1,a2]=L8.span[L8.keuze],m=L8.midden[L8.keuze];rs.setAttribute("d",laBoog(LR1-1,LR4+2,a1-.004,a2+.004));rs.style.transform=`translate(${(Math.sin(m)*7).toFixed(1)}px,${(-Math.cos(m)*7).toFixed(1)}px)`}
 document.querySelectorAll(".la8 .kiesrij button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.lakies===L8.keuze));
 $("#wiel").classList.toggle("keuze",L8.keuze>-1);
 L8.herk="";laMidden();laVak(true)}
const laZichtbaar=vs=>vs.filter(v=>!L8.herk||v.groep===L8.herk||(L8.herk==="begin"&&v.groep!=="later"));
// a question added later may already stand in a paper from before the start (the system specification of June 2020)
const laHerkomst=v=>v.groep==="2021"?`Vraag ${v.nr} uit 2021`:v.groep==="start"?"Bij de start":String(v.datum)<"2021-09-20"?`Later toegevoegd · al opgeschreven ${/^\d{4}-\d\d-\d\d/.test(v.datum)?"op":"in"} ${laDat(v.datum)}`:`Later toegevoegd · opgekomen ${laDat(v.datum)}`;
// the box under the wheel: every question of the chosen goal, by verdict
function laVak(nieuw){const el=$("#vak8"),d=L8.doelen[L8.keuze];
 $("#wenk").hidden=!!d;el.hidden=!d;if(!d)return;
 const vs=laZichtbaar(d.vragen),nb=d.vragen.filter(v=>v.groep!=="later").length;
 el.innerHTML=`<div class="vkop"><img src="${laIcoon(d)}" alt="" width="54" height="56"><div><h2>${esc(d.titel)}</h2><p>${esc(d.leerdoel)}</p></div><button type="button" class="sluitv" data-ladicht aria-label="Sluit dit leerdoel">×</button></div>
 <div class="herk" role="group" aria-label="Welke vragen">${[["","Alle "+d.vragen.length],["begin","Bij de start · "+nb],["later","Later toegevoegd · "+(d.vragen.length-nb)]].map(([k,t])=>`<button type="button" data-laherk="${k}" aria-pressed="${L8.herk===k}"${/· 0$/.test(t)?" disabled":""}>${esc(t)}</button>`).join("")}</div>
 ${VOLG8.filter(o=>vs.some(v=>v.oordeel===o)).map(o=>{const g=vs.filter(v=>v.oordeel===o);
  return`<section class="groep8"><h3>${vorm8(o,13)}${esc(OO8[o].woord)} <b>${g.length}</b></h3><ul class="lijst8">${g.map(v=>`<li><button type="button" class="vr" data-laq="${esc(v.id)}" aria-haspopup="dialog">${vorm8(v.oordeel,14)}<b>${esc(v.vraag)}</b><small>${esc(laHerkomst(v))}${v.voorlopig?" · voorstel":""}</small></button></li>`).join("")}</ul></section>`}).join("")||`<p class="volgt" style="margin-top:16px">Geen vragen met deze keuze.</p>`}`;
 if(RV)markeer();
 if(nieuw&&!laStil())el.animate([{opacity:0,transform:"translateY(-10px)"},{opacity:1,transform:"none"}],{duration:420,easing:LA_EASE})}
// a question without moments of its own gets the moments its lessons rest on; Publiek shows public moments and tools only
function laBij(v){const ls=v.lessen.map(x=>LES[x]).filter(Boolean),eigen=v.momenten.map(x=>EV[x]).filter(Boolean);
 const ms=(eigen.length?eigen:[...new Set(ls.flatMap(l=>l.gebeurtenissen||[]))].map(x=>EV[x]).filter(Boolean)).filter(zichtbaar);
 const lid=new Set(ls.map(l=>l.id)),mid=new Set(ms.map(e=>e.id));
 const ts=KB.tools.filter(t=>toolZichtbaar(t)&&((t.lessen||[]).some(x=>lid.has(x))||(t.momenten||[]).some(x=>mid.has(x))));
 return{ls,ms,ts}}
// one source line: for 2021 the question bank, otherwise how the question came up and where it stands
const laHoofd=s=>{s=String(s||"").trim().replace(/\.+$/,"");return s?s[0].toUpperCase()+s.slice(1)+".":""};
const laMeta=v=>v.groep==="2021"?"Werkconferentie 20 sep 2021 · opgenomen in Exploratie Strategie Slimme Energie 1.0 (feb 2022).":[laDat(v.datum)+" · "+laHoofd(v.herkomst),v.bron?"Bron: "+laHoofd(v.bron):""].filter(Boolean).join(" ");
// the pop-up: the question with our answer; lessons, moments and tools fold open in it; in the review mode a comment field
function laVraag(id){const v=LA[id];if(!v)return;L8.open=v;const {ls,ms,ts}=laBij(v),pub=modus!=="alles",ant=pub&&v.ap?v.ap:v.antwoord;
 const zin=x=>pub?esc(x):v.intern.reduce((t,z)=>t.split(esc(z)).join(`<span class="izin" title="Rust op interne stukken van de gemeente">${esc(z)}</span>`),esc(x));
 const eerst=ant.length?`<p>${zin(ant[0])}</p>`:`<p>Het antwoord op deze vraag rust vooral op interne stukken van de gemeente.</p>`,rest=ant.slice(1).map(x=>`<p>${esc(x)}</p>`).join("");
 const k=(soort,t,n)=>`<button type="button" data-lapop="${soort}" ${n?"":"disabled"} aria-expanded="false" aria-controls="pl8">${n?t:"Geen "+t.toLowerCase()} ${n?`<b>${n}</b>`:""}</button>`;
 lvTerug=document.activeElement;
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak la8pop" data-item="leeragenda:${esc(v.id)}" role="dialog" aria-modal="true" aria-label="${esc(v.vraag)}"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <div class="pop8" data-la="${esc(v.id)}"><span class="oog">${esc(laHerkomst(v))}</span>
 <h2>${esc(v.vraag)}</h2>
 <p class="meta">${esc(laMeta(v))}</p>
 <div class="ordl">${label8(v.oordeel)}${v.voorlopig?`<span class="voorl">voorstel, nog niet nagelopen</span>`:""}</div>
 <div class="tekst">${eerst}${rest?`<div id="rest8" hidden>${rest}</div><button type="button" class="meer8" data-lameer aria-expanded="false" aria-controls="rest8">Lees het hele antwoord</button>`:""}
 ${v.stand==="volgt"?`<p class="volgt">Uitgewerkt antwoord volgt.</p>`:""}</div>
 <div class="knop3">${k("lessen","Lessen",ls.length)}${k("momenten","Momenten",ms.length)}${k("tools","Tools",ts.length)}</div>
 <div id="pl8" aria-live="polite"></div>${opmBlok("la",v.id)}</div></div></div></div>`;
 $("#lade .sluit").focus({preventScroll:true})}
function laLijst(soort,knop){const v=L8.open,{ls,ms,ts}=laBij(v),pl=$("#pl8"),dicht=knop.getAttribute("aria-expanded")==="true";
 document.querySelectorAll(".pop8 .knop3 button").forEach(b=>b.setAttribute("aria-expanded","false"));
 if(dicht){pl.innerHTML="";return}
 knop.setAttribute("aria-expanded","true");
 const items=soort==="lessen"?ls.map(l=>`<li><a href="#/lessen?${new URLSearchParams({thema:(l.sporen||[])[0]||"",les:l.id})}"><b>${esc(l.titel)}</b><span>${esc(eerste(l.tekst))}</span></a></li>`)
  :soort==="momenten"?ms.slice().sort((a,b)=>String(a.datum).localeCompare(String(b.datum))).map(e=>`<li><a href="${tl(e.sporen||[],e.id)}"><small>${esc(datum(e))}${e.publiek?"":`<span class="int">intern</span>`}</small><b>${esc(e.titel)}</b></a></li>`)
  :ts.map(t=>`<li><a href="#/toolbox?tool=${encodeURIComponent(t.id)}"><b>${esc(t.titel)}</b><span>${esc(t.wat||"")}</span></a></li>`);
 pl.innerHTML=`<ul class="l8">${items.join("")}</ul>`}
document.addEventListener("click",e=>{const t=e.target.closest("[data-lakies],[data-laq],[data-laherk],[data-ladicht],[data-lapop],[data-lameer]");if(!t)return;
 if(t.dataset.lakies!==undefined)laKies(+t.dataset.lakies);
 else if(t.dataset.laq)laVraag(t.dataset.laq);
 else if(t.dataset.laherk!==undefined){L8.herk=t.dataset.laherk;laVak(false);$(`[data-laherk="${L8.herk}"]`).focus({preventScroll:true})}
 else if(t.dataset.ladicht!==undefined){const i=L8.keuze;laKies(i);$(`.la8 .doel[data-doel="${i}"] .sector`).focus({preventScroll:true})}
 else if(t.dataset.lapop)laLijst(t.dataset.lapop,t);
 else if(t.dataset.lameer!==undefined){const r=$("#rest8"),o=r.hidden;r.hidden=!o;t.setAttribute("aria-expanded",o);t.textContent=o?"Minder":"Lees het hele antwoord"}});
/* ================= leervragen: the answer so far (KB.leervragen, read by maak-site.py from the answers' working folder) ================= */
// the answer on the page, its lessons and its moments each behind a button that opens a dialog (Yvo, 30-11); in Publiek a sentence marked intern stays out
const LV=Object.fromEntries((KB.leervragen||[]).map(v=>[v.id,v]));
const lvMomenten=v=>v.momenten.map(g=>EV[g]).filter(zichtbaar);
let lvTerug=null;
function lvKaart(v){
 if(!v.klaar)return`<article class="lvk" id="lv-${esc(v.id)}"><span class="lvstatus">In controle</span><h3>${esc(v.vraag)}</h3><p class="lvnoot">Het antwoord wordt nog gecontroleerd.</p></article>`;
 const pub=modus!=="alles", ms=lvMomenten(v);
 const knop=(soort,icoon,tekst)=>`<button class="knop licht" data-lv="${esc(v.id)}" data-lvsoort="${soort}" aria-haspopup="dialog">${lijn(icoon)}<span>${tekst}</span></button>`;
 const knoppen=v.lessen.length||ms.length?`<div class="knoppen lvknop">${v.lessen.length?knop("lessen","lessen","Zie de lessen waar dit uitgelegd is"):""}${ms.length?knop("momenten","tijdlijn","Zie de momenten waar dit uit opgebouwd is"):""}</div>`:"";
 // Publiek: no open questions on the page, they are in the list for the project circle (decision B, 30-11)
 const naarLijst=pub?`<p class="lvlijstlink">De open vragen bij deze vraag staan in de <a href="open-vragen-publiek.html">lijst met open vragen</a>.</p>`:"";
 // Publiek: below 60% public sentences the answer is not shown in pieces (decision B)
 if(pub&&v.publiek_deel<.6)return`<article class="lvk" id="lv-${esc(v.id)}"><h3>${esc(v.vraag)}</h3><div class="lvkern"><p>Het antwoord op deze vraag rust vooral op interne stukken van de gemeente.</p></div>${knoppen}${naarLijst}</article>`;
 const zs=v.zinnen.filter(z=>!pub||!z.intern), tekst=z=>esc(pub&&z.tp||z.t);
 // paragraphs by z.a (maak-site.py); what was not found comes last, under its own heading (decision C)
 const al=[];zs.filter(z=>!z.afw).forEach(z=>(al[z.a]||(al[z.a]=[])).push(tekst(z)));
 const ps=al.filter(Boolean).map(p=>`<p>${p.join(" ")}</p>`), afw=zs.filter(z=>z.afw).map(tekst);
 if(afw.length)ps.push(`<div class="lvafw"><h4>Wat we niet vonden</h4><p>${afw.join(" ")}</p></div>`);
 const deel=pub&&zs.length<v.zinnen.length?`<p class="lvdeel">Een deel van dit antwoord is alleen voor de projectkring.</p>`:"";
 const open=pub?[]:v.open, ontbr=pub?(v.ontbreekt_p||v.ontbreekt):v.ontbreekt;
 return`<article class="lvk" id="lv-${esc(v.id)}"><h3>${esc(v.vraag)}</h3>
 <div class="lvkern">${ps[0]}${ps.length>1?`<div class="lvrest" id="lvr-${esc(v.id)}" hidden>${ps.slice(1).join("")}</div><button class="lvmeer" data-lvmeer="${esc(v.id)}" aria-expanded="false" aria-controls="lvr-${esc(v.id)}">Lees het hele antwoord</button>`:""}</div>${deel}
 ${ontbr?`<p class="lvmist"><b>Wat ontbreekt</b>${esc(ontbr)}</p>`:""}
 ${opmBlok("antwoord",v.id)}
 ${knoppen}
 ${open.length?`<details class="lvopen"><summary>Open vragen <span class="num">${open.length}</span></summary><ul>${open.map(o=>`<li>${esc(o.vraag)}${o.voor?`<small>Voor ${esc(o.voor)}</small>`:""}</li>`).join("")}</ul></details>`:""}${naarLijst}${revBlok("lv",v.id)}</article>`}
// the cards grouped under the six learning goals of the 2021 Leeragenda, in that order (decision G, 30-11); #/leervragen?lv=LV-0xx lands on one card
// one section with the Leeragenda (Desk R90, 1-12): the worked-out questions sit under the wheel, per learning goal
function lvSectie(){if(!KB.leervragen)return"";const vs=KB.leervragen.filter(v=>inF("lv",v)), n=vs.filter(v=>v.klaar).length;if(!vs.length)return"";
 const doelen=(KB.leeragenda&&KB.leeragenda.leerdoelen)||[], volg=[...new Set([...doelen.map(d=>d.titel),...vs.map(v=>v.doel)])].filter(d=>vs.some(v=>v.doel===d));
 return`<section class="lvdeel8" id="uitgewerkt" style="max-width:900px"><div class="pagkop"><h2>De uitgewerkte vragen</h2><p>Een deel van de vragen is verder uitgezocht: het antwoord tot nu toe en wat er nog ontbreekt, per leerdoel. Achter de knoppen staan de lessen waar het antwoord uitgelegd is en de momenten waar het uit opgebouwd is.</p><p class="lvtel num">Beantwoord ${n} · In controle ${vs.length-n}</p></div>
 ${volg.map(d=>{const ld=doelen.find(x=>x.titel===d), g=vs.filter(v=>v.doel===d);
  return`<section class="lvdoel" aria-labelledby="lvd-${esc(d)}"><h3 id="lvd-${esc(d)}">${esc(d)}</h3>${ld?`<p>${esc(ld.leerdoel)}</p>`:""}</section>${g.map(lvKaart).join("")}`}).join("")}</section>`}
// #/leervragen?lv=LV-0xx (older links, search) opens the Leeragenda on that card
function leervragen(p){leeragenda(p);const lv=p&&p.get("lv"), k=lv&&document.getElementById("lv-"+lv);
 if(k)setTimeout(()=>{k.scrollIntoView({block:"start"});k.classList.add("doel-aan");const h=k.querySelector("h3");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}},0)}
function toonLv(id,soort){const v=LV[id];if(!v||!v.klaar)return;const les=soort==="lessen";lvTerug=document.activeElement;
 const items=les?v.lessen.filter(x=>LES[x.id]).map(x=>{const l=LES[x.id], sid=(l.sporen||[]).find(y=>SP[y]);
   return`<li><a href="#/lessen?${new URLSearchParams({...(sid?{thema:sid}:{}),les:l.id})}" style="--k:${sid?SP[sid].kleur:"var(--navy)"}"><b>${esc(modus!=="alles"&&v.titels_p[l.id]||l.titel)}</b>${x.waarom?`<span>${esc(modus!=="alles"&&x.wp||x.waarom)}</span>`:""}</a></li>`})
  :lvMomenten(v).map(e=>{const sid=(e.sporen||[]).find(y=>SP[y]);return`<li><a href="${tl(e.sporen||[],e.id,"&vraag="+encodeURIComponent(v.id))}" style="--k:${sid?SP[sid].kleur:"var(--navy)"}"><small class="num">${esc(datum(e))}</small><b>${esc(modus!=="alles"&&v.titels_p[e.id]||e.titel)}</b></a></li>`});
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak lvpop" role="dialog" aria-modal="true" aria-labelledby="lvkop"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <span class="oog">${les?"Lessen":"Momenten"} <span class="num">${items.length}</span></span><h2 id="lvkop">${les?"De lessen waar dit uitgelegd is":"De momenten waar dit uit opgebouwd is"}</h2><p class="lvvraag">${esc(v.vraag)}</p>
 <ul class="lvlijst">${items.join("")}</ul></div></div></div>`;
 $("#lade .sluit").focus({preventScroll:true})}
function niet(){main.innerHTML=`<div class="wrap"><p class="leeg">Deze pagina bestaat niet. <a href="#/">Naar de kennisbank</a></p></div>`}

/* ================= interviewblad: jouw reis, de stand, opmerkingen en het rapport (alleen met window.KB_BLAD) ================= */
function opm(soort,id,label,hint){if(!BLAD)return"";const v=soort==="algemeen"?OP.algemeen:(OP[soort][id]||"");
 return`<label class="opm${v.trim()?" gevuld":""}"><span>${esc(label)}</span><textarea data-opm="${soort}" data-id="${esc(id||"")}" placeholder="Wat klopt er niet, wat mist er, wat weet jij er meer over?">${esc(v)}</textarea>${hint?`<small>${esc(hint)}</small>`:""}</label>`}
function bewaarOP(){try{localStorage.setItem(BLAD.sleutel,JSON.stringify(OP))}catch(e){opslagKapot=true}}
const ja=(o,id)=>!!(o&&o[id]&&(typeof o[id]!=="string"||o[id].trim()));
// "jouw tijdlijn" is the knowledge base's own timeline, narrowed to the reader's moments; the list in Reizen van mensen stays one click away
const jouwReis=()=>"#/tijdlijn?mijn=1";
const jouwLijst=()=>"#/thema/"+REIS+"?wie="+encodeURIComponent(BLAD.ik);
const alleTools=()=>[...BLAD.tools,...BLAD.nogtemaken.map(x=>x.id)];
function stand(){
 const m=BLAD.momenten.filter(id=>ja(OP.moment,id)), l=BLAD.lessen.filter(id=>ja(OP.les,id)), t=alleTools().filter(id=>ja(OP.tool,id));
 const v=BLAD.vragen.filter(q=>ja(OP.vraag,q.id)), nv=BLAD.verslag?BLAD.verslag.secties.length:0;
 return{m:[m.length,BLAD.momenten.length],l:[l.length,BLAD.lessen.length],t:[t.length,alleTools().length],v:[v.length,BLAD.vragen.length],
  vs:[Object.keys(OP.verslag).filter(id=>+id<nv&&ja(OP.verslag,id)).length,nv]}}
function zetBalk(){const b=$("#bladbalk");if(!b)return;const s=stand(),{seg,p}=parse(),r=(seg[0]==="thema"&&seg[1]===REIS&&p.get("wie")===BLAD.ik)||(seg[0]==="tijdlijn"&&p.get("mijn"))?"reis":(seg[0]||"");
 const it=(href,naam,[n,tot],route)=>`<a class="st${r===route?" aan":""}" href="${href}" title="${n} van ${tot} met een opmerking"><span>${naam}</span><b>${n}/${tot}</b><i style="--p:${tot?Math.round(100*n/tot):0}%"></i></a>`;
 const h=`<div class="wrap"><span class="wie">Jouw reis, ${esc(BLAD.naam)}</span>${BLAD.verslag?it("#/verslag","Verslag",s.vs,"verslag"):""}${it(jouwReis(),"Momenten",s.m,"reis")}${it("#/jouw-lessen","Lessen",s.l,"jouw-lessen")}${it("#/jouw-tools","Tools",s.t,"jouw-tools")}${it("#/vragen","Open vragen",s.v,"vragen")}${opslagKapot?`<span style="font-size:13px;color:var(--zon)">Deze browser bewaart niets: maak je rapport voor je sluit</span>`:""}<button class="rap" data-rapport>Maak je rapport</button></div>`;
 if(b.innerHTML!==h)b.innerHTML=h;zetScope(r,seg)}
function zetScope(r,seg){const z=$("#scope");if(!z)return;const jouw=["","reis","verslag","vragen","jouw-lessen","jouw-tools"].includes(r);
 const st=stand(), nT=KB.tools.filter(toolZichtbaar).length;
 const t=jouw?({"":`Jouw deel, ${esc(BLAD.naam)}: alleen wat over jou gaat`,reis:`Jouw deel: alleen de ${st.m[1]} momenten waar je bij was of die ons gesprek aanvulde`,verslag:"Jouw deel: het verslag van ons gesprek","vragen":`Jouw deel: de ${st.v[1]} vragen die bij jou liggen`,"jouw-lessen":`Jouw deel: alleen de ${st.l[1]} lessen uit jouw momenten`,"jouw-tools":`Jouw deel: alleen de ${st.t[1]} tools bij jouw momenten`})[r]
  :({tijdlijn:"Iedereen: de hele tijdlijn van de kennisbank, alle momenten",lessen:`Iedereen: alle ${KB.lessen.length} lessen van de kennisbank`,toolbox:`Iedereen: de hele toolbox, ${nT} tools`})[r]||"Iedereen: de hele kennisbank, zoals elke lezer hem ziet";
 const k=jouw?"sj":"si";document.body.dataset.scope=jouw?"jouw":"iedereen";
 const h=`<div class="wrap"><b>${jouw?"Jouw deel":"Iedereen"}</b><span>${t.replace(/^[^:]*: /,"")}</span>${jouw?`<a href="${r==="reis"?"#/tijdlijn":r==="jouw-lessen"?"#/lessen":r==="jouw-tools"?"#/toolbox":"#/tijdlijn"}">Naar alles voor iedereen →</a>`:r==="tijdlijn"||r==="lessen"||r==="toolbox"?`<a href="${r==="tijdlijn"?jouwReis():r==="lessen"?"#/jouw-lessen":"#/jouw-tools"}">Alleen jouw deel →</a>`:""}</div>`;
 z.className="scope "+k;if(z.innerHTML!==h)z.innerHTML=h}
function jouwIntro(){const s=stand();
 return`<section class="jouw"><div class="wrap"><div>
 <div class="oog">Interviewblad · Kennisbank Slim Strandnet</div>
 <h1>Welkom, ${esc(BLAD.naam)}. Dit is <em>jouw reis</em> door het strandnet</h1>
 <p class="onder">${BLAD.na?`Je ziet de kennisbank bijgewerkt met ons gesprek van ${esc(BLAD.na)}, met jouw deel erin:`:"Je ziet de kennisbank zoals de stuurgroep hem op 24 november zag, met jouw deel erin:"} ${s.m[1]} momenten waar je bij was${MIJN.g.size?` of die ons gesprek aanvulde`:""}, ${s.l[1]} lessen die daaruit komen, ${s.t[1]} tools en ${s.v[1]} open vragen. Zet een opmerking bij alles wat je opvalt; elk venster en elke pagina heeft er een vak voor. Met <b>Maak je rapport</b> komt alles in één bestand dat je terugstuurt.</p>
 ${BLAD.na?`<span class="wanneer">Bijgewerkt na ons gesprek van ${esc(BLAD.na)}</span>`:BLAD.wanneer?`<span class="wanneer">We spreken elkaar ${esc(BLAD.wanneer)}</span>`:""}
 ${BLAD.verslag?`<div class="volgstap"><a class="knop wit" href="#/verslag">${lijn("rapport")} Hier is het verslag van ons gesprek <span class="pijl">→</span></a><small>Begin hier: wat ik uit ons gesprek haalde, met je open vragen en je tijdlijn erachter.</small></div>`:""}</div>
 <div class="naarjouw">
  <a href="${jouwReis()}">${lijn("tijdlijn")}<b>Naar jouw tijdlijn</b><span>De tijdlijn van de kennisbank met je ${s.m[1]} momenten. Open een moment om er een opmerking bij te zetten.</span></a>
  <a href="#/jouw-lessen">${lijn("lessen")}<b>Naar jouw lessen</b><span>${s.l[1]} lessen uit jouw momenten.</span></a>
  <a href="#/jouw-tools">${lijn("toolbox")}<b>Naar jouw tools</b><span>${s.t[1]} stukken gereedschap waar jij aan werkte.</span></a>
  <a href="#/vragen">${lijn("vraag")}<b>Naar jouw open vragen</b><span>${s.v[1]} vragen die het archief niet beantwoordt.</span></a>
 </div></div></section>`}
function bladThemaMomenten(id,s,mom){const lijst=[...mom.filter(e=>MIJN.m.has(e.id)),...mom.filter(e=>!MIJN.m.has(e.id)&&e.kern)].slice(0,9), mijn=mom.filter(e=>MIJN.m.has(e.id)).length;
 return`<section class="sectie"><div class="skop"><div><div class="lijn"></div><h2>Momenten uit dit thema</h2><p>${mijn?`${plural(mijn,"moment","momenten")} met jou erbij, daarna de kernmomenten.`:"De kernmomenten van dit thema."} Klik een moment om het te lezen en er een opmerking bij te zetten.</p></div><a class="knop" href="${jouwReis()}">Naar jouw tijdlijn <span class="pijl">→</span></a></div>
 <div class="vbgrid">${lijst.map(e=>vbKaart(e,s.kleur,id)).join("")}</div></section>
 <section class="sectie" style="max-width:820px">${opm("thema",id,"Jouw opmerking bij dit thema","Over de vraag, wat het opleverde, of wat er gebruikt werd.")}</section>`}
function jouwLessen(){setNav("jouw-lessen");const ls=BLAD.lessen.map(id=>LES[id]).filter(Boolean);
 const rij=ORDE.flatMap(sid=>ls.filter(l=>(l.sporen||[])[0]===sid).sort(opDatum)).concat(ls.filter(l=>!ORDE.includes((l.sporen||[])[0])));
 main.innerHTML=`<div class="wrap" style="max-width:980px"><div class="pagkop"><h1>Jouw lessen</h1><p>De ${ls.length} lessen die uit jouw momenten komen, met hun nummer in de kennisbank en het thema. Klik een les om haar te lezen en er een opmerking bij te zetten.</p></div>
 <section class="jlessen">${rij.map(l=>lesH(l)).join("")}</section></div>`}
function jouwTools(){setNav("jouw-tools");fotoGebruikt=new Set();const ts=BLAD.tools.map(id=>TOOL[id]).filter(Boolean);
 main.innerHTML=`<div class="wrap"><div class="pagkop"><h1>Jouw tools</h1><p>Gereedschap uit de toolbox dat bij jouw momenten hoort. Klik een tool voor de uitleg en de momenten, en zet er een opmerking bij: klopt de beschrijving, en mag hij gedeeld worden?</p></div>
 <div class="tools plank">${ts.map(toolKaart).join("")}${BLAD.nogtemaken.map(x=>`<div class="vel" style="--k:var(--zon)"><span class="papier leeg"><small>Nog te maken</small></span><h3>${esc(x.titel)}</h3>${opm("tool",x.id,"Jouw opmerking")}</div>`).join("")}</div></div>`}
function vragenPagina(){setNav("vragen");
 main.innerHTML=`<div class="wrap" style="max-width:900px"><div class="pagkop"><h1>Jouw open vragen</h1><p>${plural(BLAD.vragen.length,"vraag","vragen")} uit het archief die bij jou liggen. ${BLAD.na?"Wat in ons gesprek niet of maar half aan bod kwam. Een kort antwoord is genoeg; een vraag overslaan mag ook.":"Een kort antwoord is genoeg, en wat je liever in het gesprek vertelt, mag je ook zo noteren."}</p></div>
 ${BLAD.vragen.map((v,i)=>`<article class="vrkaart" id="v-${esc(v.id)}"><span class="nr">${v.kern?"Kernvraag":"Vraag"} ${i+1}</span><h3>${esc(v.v)}</h3>${v.c?`<p class="ctx">${esc(v.c)}</p>`:""}${opm("vraag",v.id,"Jouw antwoord")}</article>`).join("")}
 <article class="vrkaart" style="border-left-color:var(--navy)"><span class="nr">Huiswerk, als je wilt</span><h3>Anekdotes, getallen en lessen die nog niet in het archief staan</h3>${opm("vraag","huiswerk","Wat wil je kwijt?")}</article></div>`}
function verslagPagina(){setNav("verslag");const v=BLAD.verslag;
 const cel=c=>`<td>${esc(c)}</td>`;
 const blok=b=>b.type==="prose"?`<p class="vtekst">${esc(b.body)}</p>`:b.type==="callout"?`<p class="vcallout">${esc(b.body)}</p>`
  :b.type==="table"?`<div class="vtabel"><table><thead><tr>${b.headers.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map(r=>`<tr>${r.map(cel).join("")}</tr>`).join("")}</tbody></table></div>`
  :b.type==="asks"?b.items.map(q=>`<article class="vrkaart"><span class="nr">${esc(q.label)}</span><h3>${esc(q.title)}</h3><p class="vtekst" style="margin:8px 0 12px">${esc(q.body)}</p><a class="knop licht" href="#/vragen">Antwoord bij jouw open vragen <span class="pijl">→</span></a></article>`).join(""):"";
 main.innerHTML=`<div class="wrap" style="max-width:860px"><div class="pagkop"><div class="oog">Na ons gesprek</div><h1>${esc(v.titel)}</h1><p>${esc(v.onder)}. ${esc(v.doel)} Bij elk deel staat een vak voor je opmerking.</p></div>
 ${v.secties.map((s,i)=>`<section class="vsectie" id="vs-${i}"><h2>${esc(s.heading)}</h2>${s.blocks.map(blok).join("")}${opm("verslag",String(i),"Jouw opmerking bij dit deel")}</section>`).join("")}
 <section class="vsectie"><h2>En dan verder</h2><p class="vtekst">Je open vragen staan op een eigen pagina, met een vak voor elk antwoord. Op je tijdlijn zie je de momenten uit dit gesprek terug, met de aanvullingen erin. Met Maak je rapport komt alles, ook je opmerkingen bij dit verslag, in één bestand dat je mij terugstuurt.</p>
 <div class="knoppen"><a class="knop" href="#/vragen">${lijn("vraag")} Naar jouw open vragen</a><a class="knop licht" href="${jouwReis()}">${lijn("tijdlijn")} Naar jouw tijdlijn</a><button class="knop licht" data-rapport>Maak je rapport</button></div></section></div>`}
function toonMoment(id){const e=EV[id];if(!e)return;const sid=(e.sporen||[]).find(x=>SP[x]), s=SP[sid]||{kleur:"#243644",titel:""}, f=(e.fotos||[])[0];
 const ls=KB.lessen.filter(l=>(l.gebeurtenissen||[]).includes(id));
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak lespop" role="dialog" aria-modal="true" aria-label="${esc(e.titel)}" style="--k:${s.kleur}"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 ${sid?`<a class="lthema" href="#/thema/${sid}">${ic(sid,18)}${esc(s.titel)}</a>`:""}<div class="oog num" style="margin-top:6px">${esc(datum(e))}${MIJN&&MIJN.m.has(id)?jijTag(id):""}</div><h2>${esc(e.titel)}</h2>
 ${f?`<img src="${esc(f.src)}" alt="${esc(f.bij||"")}" style="width:100%;max-height:300px;object-fit:cover;border-radius:12px;margin:6px 0 14px">`:""}<p class="tekst">${esc(e.samenvatting)}</p>
 ${ls.length?`<div class="oog" style="margin-top:20px">Lessen uit dit moment</div>${ls.map(l=>lesH(l,(l.sporen||[])[0])).join("")}`:""}
 ${toolLinks(TOOLS_BIJ.m[id])}
 ${revBlok("moment",id)}
 <p style="margin:18px 0 4px"><a class="knop licht" href="${tl(e.sporen||[],id)}">Bekijk op de tijdlijn <span class="pijl">→</span></a></p>
 ${opm("moment",id,"Jouw opmerking bij dit moment","Klopt het, mist er iets, of weet jij er meer over?")}</div></div></div>`;
 const b=$("#lade .sluit");if(b)b.focus({preventScroll:true})}
let tlKlaar=null;
function laadTl(){if(tlKlaar)return tlKlaar;const f=document.createElement("iframe");f.title="De tijdlijn";
 tlKlaar=new Promise(res=>{f.onload=()=>res(f.contentWindow)});  // no reaching into the frame: the Desk shows a sheet sandboxed, where that fails (memo 28-11 15:52)
 // a sheet carries its timeline inside; the review mode frames the knowledge base's own page, embedded and with the review button
 if(BLAD)f.srcdoc=document.getElementById("tl-bron").textContent.replace(/@@SCRIPT-DICHT@@/g,"</scr"+"ipt").replace(/@@COMMENTAAR@@/g,"<!"+"--");else f.src="tijdlijn.html#ingebed=1&review=1";
 $("#tlblad").appendChild(f);tlHoogte();return tlKlaar}
// the frame ends at the bottom of the screen whatever sits above it: the review bar wraps to three rows on a phone, and a fixed
// guess left the detail's comment button below the fold there
function tlHoogte(){const f=$("#tlblad.aan iframe");if(f)f.style.height=Math.max(360,innerHeight-(f.getBoundingClientRect().top+scrollY))+"px"}
addEventListener("resize",tlHoogte);
// the timeline reads sporen and focus from its own hash (kbAdres in c20.src.html); t= makes every visit a new address, so the same moment opens again
function tijdlijnPagina(p){setNav(BLAD&&p.get("mijn")?"jouw-tijdlijn":"tijdlijn");main.innerHTML="";$("#tlblad").classList.add("aan");document.body.classList.add("optl");
 laadTl().then(w=>{const q=new URLSearchParams({sporen:p.get("sporen")||(FS?[...FS.vls].join(","):""),focus:p.get("focus")||"",ingebed:"1",t:Date.now()});
  ["niveau","vraag"].forEach(k=>{if(p.get(k))q.set(k,p.get(k))});
  // a role that reviews only part of a storyline (verdeling: taken) sees only those moments
  if(RV){q.set("review","1");if(FS&&FS.w&&FS.w.taken)q.set("ids",KB.gebeurtenissen.filter(e=>inF("moment",e)).map(e=>e.id).join(","))}
  if(p.get("mijn")){q.set("ids",BLAD.momenten.join(","));q.set("wie",BLAD.naam)}w.postMessage({kbHash:q.toString()},"*")});
 if(p.get("mijn")&&!$("#tlwissel")){const b=document.createElement("p");b.id="tlwissel";b.className="tlwissel";b.innerHTML=`Liever een lijst? <a href="${jouwLijst()}">Jouw momenten op een rij</a>, met een vak per moment.`;$("#tlblad").prepend(b)}
 else if(!p.get("mijn")&&$("#tlwissel"))$("#tlwissel").remove();tlHoogte()}
// the timeline asks for the comment field of a moment (the button in its detail) or a tool (its tool links); the sheet opens it over the timeline
addEventListener("message",ev=>{const d=ev.data||{};if(BLAD&&typeof d.kbOpmerking==="string"&&EV[d.kbOpmerking])toonMoment(d.kbOpmerking);
 if(typeof d.kbTool==="string"&&TOOL[d.kbTool])toonTool(d.kbTool);
 if(RV&&typeof d.kbOordeel==="string"&&EV[d.kbOordeel])toonMoment(d.kbOordeel)});
let rapTekst="";
function bladRapport(){const r=[], vr=[...BLAD.vragen,{id:"huiswerk",v:"Huiswerk: anekdotes, getallen en lessen"}].filter(v=>ja(OP.vraag,v.id));
 const vs=BLAD.verslag?BLAD.verslag.secties.map((s,i)=>[String(i),s.heading]).filter(([i])=>ja(OP.verslag,i)):[];
 if(vs.length){r.push(`## Verslag van ons gesprek (${vs.length})`,"");vs.forEach(([i,h])=>r.push(`### ${h}`,"",OP.verslag[i].trim(),""))}
 if(vr.length){r.push(`## Open vragen (${vr.length})`,"");vr.forEach(v=>r.push(`### ${v.v}`,"",OP.vraag[v.id].trim(),""))}
 const ms=BLAD.momenten.concat(Object.keys(OP.moment).filter(id=>!MIJN.m.has(id))).filter(id=>ja(OP.moment,id));
 if(ms.length){r.push(`## Momenten (${ms.length})`,"");ms.forEach(id=>{const e=EV[id];r.push(`### ${e?datum(e)+", "+e.titel:id}`,"",OP.moment[id].trim(),"")})}
 const ls=Object.keys(OP.les).filter(id=>ja(OP.les,id));if(ls.length){r.push(`## Lessen (${ls.length})`,"");ls.forEach(id=>r.push(`### ${LES[id]?LES[id].titel:id}`,"",OP.les[id].trim(),""))}
 const naamTool=id=>TOOL[id]?TOOL[id].titel:((BLAD.nogtemaken.find(x=>x.id===id)||{}).titel||id);
 const ts=Object.keys(OP.tool).filter(id=>ja(OP.tool,id));if(ts.length){r.push(`## Tools (${ts.length})`,"");ts.forEach(id=>r.push(`### ${naamTool(id)}`,"",OP.tool[id].trim(),""))}
 const th=Object.keys(OP.thema).filter(id=>ja(OP.thema,id));if(th.length){r.push(`## Thema's (${th.length})`,"");th.forEach(id=>r.push(`### ${SP[id]?SP[id].titel:id}`,"",OP.thema[id].trim(),""))}
 if(OP.algemeen.trim())r.push("## Algemeen","",OP.algemeen.trim(),"");
 return r}
function maakRapport(){
 const d=new Date().toLocaleDateString("nl-NL",{day:"numeric",month:"long",year:"numeric"});
 rapTekst=[`# Je rapport, ${BLAD.naam} (Slim Strandnet)`,"",`Gemaakt op ${d}, op het blad dat Yvo je stuurde.`,"",...bladRapport(),
  "--- gegevens van het kennisbankblad, niet aanpassen ---","","```json",JSON.stringify({blad:BLAD.sleutel,persoon:BLAD.naam,gemaakt:new Date().toISOString(),opmerkingen:OP},null,1),"```",""].join("\n");
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak rapvak" role="dialog" aria-modal="true" aria-label="Je rapport"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <h2 style="font-size:30px;margin:6px 0 8px">Je rapport</h2><p>Alles wat je op dit blad zette: je antwoorden, en je opmerkingen bij momenten, lessen, tools en thema's. Download het en stuur het als bijlage terug aan Yvo, of kopieer de tekst in een mail.</p>
 <textarea readonly aria-label="De tekst van je rapport">${esc(rapTekst)}</textarea>
 <div class="knoppen"><button class="knop" data-rapdl>${lijn("download")} Download</button><button class="knop licht" data-kopieer>Kopieer de tekst</button></div></div></div></div>`;
 const b=$("#lade .sluit");if(b)b.focus()}
// a tool's pdf: a file beside the site, or a data: address inside a sheet; a browser opens neither data: nor a click from a drawer as a tab, so both go through a blob
async function haalBestand(src,naam,mime,doe){
 if(doe==="open"&&!src.startsWith("data:")){window.open(src,"_blank","noopener");return}
 // a file beside the page is fetched first, so it downloads under its own name even in a sandboxed frame; if that fails it opens in a tab
 let blob;try{blob=await (await fetch(src)).blob()}catch(e){window.open(src,"_blank","noopener");return}
 const url=URL.createObjectURL(new Blob([blob],{type:mime}));
 if(doe==="open")window.open(url,"_blank","noopener");else{const a=document.createElement("a");a.href=url;a.download=naam;document.body.appendChild(a);a.click();a.remove()}
 setTimeout(()=>URL.revokeObjectURL(url),60000)}
const bestandNaam=t=>t.titel.replace(/[^\p{L}\p{N} -]+/gu,"").trim();
function toolPdf(id,doe){const t=TOOL[id];if(t&&t.pdf)haalBestand(t.pdf,bestandNaam(t)+".pdf","application/pdf",doe)}
function toolBestand(id,soort){const t=TOOL[id];if(!t)return;
 if(soort==="docx"&&t.docx)haalBestand(t.docx,bestandNaam(t)+".docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document","dl");
 else if(soort==="pdf"&&t.sjabloon_pdf)haalBestand(t.sjabloon_pdf,bestandNaam(t)+".pdf","application/pdf","dl")}
function bewaarBestand(naam,tekst){const url=URL.createObjectURL(new Blob([tekst],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=naam;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}

/* ================= reviewstand (memo 30-11 17:06): the knowledge base itself is the review =================
   Always on in a build with KB.review: the knowledge base is a review service until it is published openly (maak-site.py --openbaar;
   memo 2026-12-01_0946_mac M3 and M5, no role to choose first). Every moment, lesson, tool and answered learning question carries a verdict
   (klopt; aanpassen with text; openbaar or intern; hoort niet in deze verhaallijn; for tools also mag gedeeld worden), #/review lists
   the storylines as tasks in four steps, "Maak je rapport" gives the report of the former review page (ssn-review-rapport, versie 1,
   now also lv:<id>), and #/reviewstand is the management panel. Verdicts stay in this browser (ssn-review-v1, the key of the former
   page, so earlier work carries over). Without KB.review (the open knowledge base, an interview sheet) none of this shows.
   "Kennisbank filteren" (M6) narrows every view to a role's or team's storylines or to storylines of one's own choosing; a moment
   carries a comment field (M7), the way an interviewee's sheet did; MET_OPM names the kinds that carry one, so lessons, tools and learning
   questions can follow (M4). */
const RV=KB.review||null;
const RVL=RV?Object.fromEntries(RV.verhaallijnen.map(v=>[v.id,v])):{};
const WIE=RV?[...RV.verdeling.rollen.map(r=>({...r,soort:"rol"})),...RV.verdeling.teams.map(r=>({...r,soort:"team"}))]:[];
const WIE_ID=Object.fromEntries(WIE.map(w=>[w.id,w]));
const STAP={momenten:{soort:"moment",naam:"Momenten",nr:1},lessen:{soort:"les",naam:"Lessen",nr:2},tools:{soort:"tool",naam:"Tools",nr:3},leervragen:{soort:"lv",naam:"Onderzoeksvragen",nr:4}};
const STAPPEN=Object.keys(STAP), SOORT_STAP={moment:"momenten",les:"lessen",tool:"tools",lv:"leervragen"};
const NIV={"publiek":"Openbaar","gemeente-intern":"Intern"};
const bronVan=s=>({moment:EV,les:LES,tool:TOOL,lv:LV}[s]||{});
// a learning question is public when Publiek would show its answer (60% public sentences, decision B)
const niveauVan=(s,id)=>s==="lv"?((LV[id]||{}).publiek_deel>=.6?"publiek":"gemeente-intern"):RV.niveau[s+":"+id];
const RSL="ssn-review-v1", RIN="ssn-review-rapporten-in";
const R={ik:null,filter:null,verberg:false,o:{}};
let rKapot=false;
if(RV){try{const b=JSON.parse(localStorage.getItem(RSL)||"null");if(b&&typeof b==="object"){if(WIE_ID[b.ik])R.ik=b.ik;R.filter=leesFilter(b.filter);R.verberg=!!b.verberg;if(typeof b.rol==="string")R.rol=b.rol;if(typeof b.acc==="string")R.acc=b.acc;if(typeof b.ervaring==="string")R.ervaring=b.ervaring;if(Number.isFinite(b.gestart))R.gestart=b.gestart;if(Number.isInteger(b.versie))R.versie=window.SSN_VERSIE_WEG?SSN.versie:b.versie;if(b.o&&typeof b.o==="object")R.o=b.o}}catch(e){}}
// the review mode starts on "Alles" (the default above); a reviewer who switches to Publiek in the footer keeps that view
// the filter: a role or team (its storylines, and only its part where verdeling has taken), or one's own storylines; none shows everything
function leesFilter(f){if(!f||typeof f!=="object")return null;if(WIE_ID[f.rol])return{rol:f.rol};
 return Array.isArray(f.vls)?{vls:f.vls.filter(v=>RVL[v])}:null}
let FS=null, fOpen=false;
function zetFS(){const f=R.filter, w=f&&f.rol?WIE_ID[f.rol]:null, vls=(w?w.verhaallijnen:(f&&f.vls)||[]).filter(v=>RVL[v]);FS=vls.length?{w,vls:new Set(vls)}:null}
zetFS();
const spIn=id=>!FS||FS.vls.has(id);
function inF(s,x){if(!FS||!x)return true;const sp=s==="lv"?vlsVan("lv",x.id):s==="tool"?(x.verhaallijnen||[]):(x.sporen||[]);
 return sp.some(v=>{if(!FS.vls.has(v))return false;const d=FS.w&&FS.w.taken&&FS.w.taken[v]&&FS.w.taken[v][SOORT_STAP[s]];return!d||d.includes(x.id)})}
// a review starts at its first verdict: from then it keeps its start time and, online, the version it began on (ssn-poort.js loads that version)
function rBewaar(){if(Object.keys(R.o).some(k=>iets(R.o[k]))){if(!R.gestart)R.gestart=Date.now();if(window.SSN&&SSN.versie&&!R.versie)R.versie=SSN.versie}else{delete R.gestart;delete R.versie}
 try{localStorage.setItem(RSL,JSON.stringify(R))}catch(e){rKapot=true}}
const oordeel=k=>R.o[k]||{};
const iets=o=>!!(o&&(o.s||o.niveau||o.deel||(o.tekst||"").trim()||(o.opm||"").trim()||(o.niet||[]).length));
// a comment without a verdict counts as "aanpassen", the same rule as the reviews sent online
const sVan=o=>o.s||((o.opm||"").trim()?"aanpassen":"");
// done for this reviewer: a verdict here, or online an own comment that the round processed on the item's current state
// (review round of 6 December: what you reviewed is not offered to you again; another reviewer still has it on his list)
const doorMij=k=>{if(!ONLINE()||typeof SSN.doorMij!=="function")return false;const[s,id]=k.split(/:(.*)/s);return SSN.doorMij(ssnSoort(s),id)};
const gedaan=(k,vl)=>{const o=oordeel(k);return!!sVan(o)||(o.niet||[]).includes(vl)||doorMij(k)};
const ikW=()=>R.ik?WIE_ID[R.ik]:null;
// online: the review in this browser belongs to the account that is logged in. Another account on the same browser starts
// empty (the other one's comments are on the server, not lost), and open comments saved from another device come back.
if(RV&&window.SSN&&SSN.account){const acc=SSN.account.naam+"|"+SSN.account.rol;if(R.acc&&R.acc!==acc){R.o={};delete R.versie;delete R.gestart}R.acc=acc;
 (SSN.mijnOpen||[]).forEach(x=>{const k=(x.soort==="leervraag"?"lv":x.soort==="leeragenda"?"la":x.soort)+":"+x.item_id;if(R.o[k])return;const o={};
  if(x.tekst)o.opm=x.tekst;if(x.oordeel==="klopt"||x.oordeel==="aanpassen")o.s=x.oordeel;if(x.citaat)o.citaat=x.citaat;if(Object.keys(o).length)R.o[k]=o});
 // a comment the round processed, still in this browser as it was sent: out of the field, so a new remark starts a new round
 const openK=new Set((SSN.mijnOpen||[]).map(x=>x.soort+":"+x.item_id));
 (SSN.mijnVerwerkt||[]).forEach(x=>{const k=(x.soort==="leervraag"?"lv":x.soort==="leeragenda"?"la":x.soort)+":"+x.item_id;if(!R.o[k]||openK.has(x.soort+":"+x.item_id))return;
  const o=R.o[k], tekst=[(o.opm||"").trim(),o.s==="aanpassen"?(o.tekst||"").trim():""].filter(Boolean).join("\n\n").slice(0,2000)||null;
  if(tekst===(x.tekst||null)&&(o.s||null)===(x.oordeel||null))delete R.o[k]});rBewaar()}
// a role that reviews only part of a storyline gets that part (verdeling: taken); ?heel=1 shows it all
function lijstVan(vl,stap,heel){const w=FS&&FS.w, d=!heel&&w&&w.taken&&w.taken[vl];return(d&&d[stap])||RVL[vl][stap]||[]}
const telStap=(vl,stap,heel)=>{const ids=lijstVan(vl,stap,heel), s=STAP[stap].soort;return[ids.filter(id=>gedaan(s+":"+id,vl)).length,ids.length]};
const vlsVan=(s,id)=>ORDE.filter(v=>RVL[v]&&(RVL[v][SOORT_STAP[s]]||[]).includes(id));
const naamVan=k=>{const[s,id]=k.split(/:(.*)/s);
 if(s==="sjabloon")return TOOL[id]?`Sjabloon: ${TOOL[id].titel}`:id;if(s==="antwoord")return LV[id]?`Antwoord op: ${LV[id].vraag}`:id;if(s==="la")return LA[id]?`Onderzoeksvraag: ${LA[id].vraag}`:id;
 if(s==="verhaallijn")return SP[id]?`Verhaallijn: ${SP[id].titel}`:id;
 if(s==="whitepaper"){const w=KB.whitepapers.find(x=>x.id===id.split(".")[0]);return`Whitepaper ${w?w.titel.toLowerCase():id}, bij "${(R.o[k]||{}).citaat||""}"`}
 const x=bronVan(s)[id];return x?(s==="moment"?`${datum(x)}, ${x.titel}`:s==="lv"?x.vraag:s==="les"?`Les ${lesNr(x)}: ${x.titel}`:x.titel):id+(window.SSN?" (niet in deze versie)":"")};
function opties(waarde,leeg){return`<option value="">${esc(leeg)}</option>`+[["rol","Rollen"],["team","Teams"]].map(([s,t])=>`<optgroup label="${t}">${WIE.filter(w=>w.soort===s).map(w=>`<option value="${esc(w.id)}"${w.id===waarde?" selected":""}>${esc(w.label)}</option>`).join("")}</optgroup>`).join("")}

/* ---------- the bar under the header: always there in the review mode ---------- */
function zetRevBalk(){if(!RV)return;document.body.classList.add("rev");
 let b=$("#revbalk");if(!b){b=document.createElement("div");b.id="revbalk";b.className="revbalk";$("header.kop").after(b);
  // one line for a first-time visitor; under the bar, not in it, so it scrolls away and the sticky bar stays low on a phone
  const u=document.createElement("p");u.className="revuitleg";u.innerHTML=`<span class="wrap">${ONLINE()?"Zet bij elk onderdeel je opmerking; hij wordt meteen opgeslagen.":"Zet bij elk onderdeel je opmerking; rechtsonder verstuur je ze."}</span>`;b.after(u)}
 const waarde=!R.filter?"":R.filter.rol||"eigen";
 b.innerHTML=`<div class="wrap"><b>Reviewstand</b><label>Kennisbank filteren <select data-rfilter>${opties(waarde,"Alles, geen filter")}<option value="eigen"${waarde==="eigen"?" selected":""}>Eigen filter: kies verhaallijnen</option></select></label>${FS?`<span class="filternu">${esc(FS.w?FS.w.label:"Eigen filter")}: ${plural(FS.vls.size,"verhaallijn","verhaallijnen")}<button type="button" data-rfilterwis aria-label="Filter wissen" title="Filter wissen">×</button></span>`:""}<a class="rbk" href="#/review">Je taken</a>${ONLINE()?`<button type="button" class="rbk${SSN.filterAan()?" vol":""}" data-rmens aria-pressed="${SSN.filterAan()}" title="Toon alleen wat nog geen menselijke review heeft">Nog geen menselijke review</button>`:""}${ONLINE()&&SSN.account?`<button type="button" class="rbk${SSN.mijnFilterAan()?" vol":""}" data-rmijn aria-pressed="${SSN.mijnFilterAan()}" title="Toon alleen de momenten die van jou zijn">Jouw momenten <span class="num">${SSN.aantalMijn()}</span></button>`:""}<span class="stand num" id="rtel"></span>${ONLINE()&&SSN.account?`<span class="rwie">${esc(SSN.account.naam)}</span><button type="button" class="rbk" data-ruit>Uitloggen</button>`:""}${ONLINE()?"":'<button type="button" class="rbk vol rapknop" data-rrapport>Maak je rapport</button>'}</div>`;
 let f=$("#fpaneel");if(!fOpen){if(f)f.remove()}else{if(!f){f=document.createElement("div");f.id="fpaneel";f.className="fpaneel";b.after(f)}f.innerHTML=fPaneel()}rTel();tlHoogte()}
// the own filter: the storylines as check boxes per subject; every tick filters the knowledge base at once
function fPaneel(){const kies=new Set(R.filter&&R.filter.vls||[]);
 return`<div class="wrap" role="group" aria-label="Eigen filter"><p>Kies de verhaallijnen die je wilt zien. De hele kennisbank volgt je keuze, ook de tijdlijn, de lessen, de toolbox, de onderzoeksvragen en je taken.</p>
 <div class="fgroepen">${KB.families.map(f=>`<div class="fgroep" style="--k:${f.kleur}"><h5>${esc(f.titel)}</h5>${f.sporen.filter(v=>RVL[v]).map(v=>`<label><input type="checkbox" data-rvl="${esc(v)}"${kies.has(v)?" checked":""}>${esc(SP[v].titel)}</label>`).join("")}</div>`).join("")}</div>
 <div class="knoppen"><button type="button" class="knop" data-rfilterklaar>Klaar</button></div></div>`}
function rTel(){const t=$("#rtel");if(t)t.textContent=plural(Object.keys(R.o).filter(k=>iets(R.o[k])).length,"oordeel","oordelen");rDock()}
// the counter at the bottom right: every comment in the knowledge base, and Versturen
const nOpm=()=>Object.keys(R.o).filter(k=>(R.o[k].opm||"").trim()).length;
function rDock(){if(!RV)return;let d=$("#rdock");if(!d){d=document.createElement("div");d.id="rdock";d.className="rdock";d.setAttribute("role","region");d.setAttribute("aria-label","Je opmerkingen");document.body.appendChild(d)}
 d.innerHTML=ONLINE()?`<span class="num">${plural(nOpm(),"opmerking","opmerkingen")}<span id="rtijd" title="Zo lang loopt je review"></span> · <span id="rsync">${syncTekst()}</span></span>${(SSN.mijnVerwerkt||[]).length?`<button type="button" class="licht" data-rverwerkt>Verwerkt (${SSN.mijnVerwerkt.length})</button>`:""}<button type="button" data-rverstuur>Je opmerkingen</button>`
 :`<span class="num">${plural(nOpm(),"opmerking","opmerkingen")}<span id="rtijd" title="Zo lang loopt je review"></span> ·</span><button type="button" data-rverstuur>Versturen</button>`;rTijd();rVersie()}
// how long the review runs: a quiet note in minutes, no countdown (memo 2026-12-01_1200, decision of the coordinator)
function rTijd(){const t=$("#rtijd");if(t)t.textContent=R.gestart?` · ${Math.max(1,Math.round((Date.now()-R.gestart)/60000))} min`:""}
if(RV)setInterval(rTijd,30000);
// online: a newer version is out; a running review stays on its own version, without one the reader may refresh
function rVersie(){if(!ONLINE()||!(SSN.nieuwste>SSN.versie))return;let b=$(".ssn-banner");if(!b){b=document.createElement("div");b.className="ssn-banner";b.setAttribute("role","status");document.body.appendChild(b)}
 b.innerHTML=R.versie?`Er is een nieuwe versie (${SSN.nieuwste}). Je review loopt door op versie ${R.versie}, waarop je begon.`:`Er is een nieuwe versie (${SSN.nieuwste}). <button type="button" class="ssn-link" data-ververs>Ververs de pagina</button> om hem te zien.`}
document.addEventListener("ssn-nieuwe-versie",rVersie);

/* ---------- a verdict: in every window and on the task lists ---------- */
function knop(veld,w,label,o,extra){return`<button type="button" class="rk${extra||""}${o[veld]===w?" aan":""}" data-zet="${veld}" data-w="${w}" aria-pressed="${o[veld]===w}">${label}</button>`}
// the kinds that carry a comment field beside their verdict (memo 2026-12-01_0946_mac M7, and M4 with Yvo's go of 1 December);
// the template, the answer to a learning question, a Leeragenda question and the storyline take a comment alone (opmBlok), a white paper takes comments on its text
const MET_OPM=new Set(["moment","les","tool","lv"]);
const OPM_LABEL={moment:["Jouw opmerking bij dit moment","Klopt het, mist er iets, of weet jij er meer over?"],
 les:["Jouw opmerking bij deze les","Klopt ze, is ze te stellig, of mist er iets?"],
 tool:["Jouw opmerking bij deze tool","Klopt de beschrijving, en mag hij gedeeld worden?"],
 lv:["Jouw opmerking bij deze leervraag","Is de vraag goed gesteld, of zou je hem anders stellen?"],
 sjabloon:["Jouw opmerking bij het sjabloon","Werkt het, mist er een veld, of zou je het anders opzetten?"],
 antwoord:["Jouw opmerking bij het antwoord","Klopt het antwoord, mist er iets, of trek jij een andere conclusie?"],
 la:["Jouw opmerking bij deze vraag","Klopt het oordeel en het antwoord, mist er iets, of zou je de vraag anders stellen?"],
 verhaallijn:["Jouw opmerking bij deze verhaallijn","Klopt het verhaal, mist er een stap, of hoort er iets anders in?"]};
// the link button (memo 2026-12-04_1639_mac): on moments, lessons, tools and research questions, beside Klopt and Aanpassen.
// It puts a short start in the open comment field; the reviewer writes in words what the item belongs with. No list, no new
// field in the database: the round reads it as text, and a link change always goes to Yvo.
const KOPPEL={moment:"lessen, tools en onderzoeksvragen",les:"momenten, tools en onderzoeksvragen",tool:"momenten, lessen en onderzoeksvragen",lv:"momenten, lessen en tools",la:"momenten, lessen en tools"};
const KOPPEL_START="Hoort ook bij: \nHoort niet bij: ";
const koppelKnop=s=>KOPPEL[s]&&ONLINE()?`<button type="button" class="rk" data-rkoppel title="Zeg bij welke ${KOPPEL[s]} dit hoort, of juist niet">Koppeling aanpassen</button>`:"";
function opmBlok(s,id){if(!RV)return"";return`<section class="revblok opmblok" data-rk="${esc(s+":"+id)}" data-rvls="" aria-label="${esc(OPM_LABEL[s][0])}">${koppelKnop(s)?`<div class="acties">${koppelKnop(s)}</div>`:""}${opmVeld(s,oordeel(s+":"+id),true)}</section>`}
// open in a pop-up; on a task list a button first, as "+ notitie" on an interviewee's sheet, unless there is a comment already
function opmVeld(s,o,open){const[label,hint]=OPM_LABEL[s];
 if(!open&&!(o.opm||"").trim())return`<button type="button" class="rk" data-ropen>+ opmerking</button>`;
 return`<label class="opm${(o.opm||"").trim()?" gevuld":""}"><span>${esc(label)}</span><textarea data-ropm maxlength="2000" placeholder="Wat klopt er niet, wat mist er, wat weet jij er meer over?">${esc(o.opm||"")}</textarea><small>${esc(hint)} ${ONLINE()?"Je opmerking wordt meteen opgeslagen.":"Je opmerking wordt meteen bewaard in deze browser en komt in je rapport."}</small></label>`}
function acties(s,id,vls,open){const o=oordeel(s+":"+id), nu=niveauVan(s,id), uit=vl=>(o.niet||[]).includes(vl);
 const niet=vl=>`<button type="button" class="rk weg${uit(vl)?" aan":""}" data-zet="niet" data-vl="${esc(vl)}" aria-pressed="${uit(vl)}">${vls.length>1?esc(SP[vl]?SP[vl].titel:vl):"Hoort niet in deze verhaallijn"}</button>`;
 return`<div class="acties">${knop("s","klopt","Klopt",o," ok")}${knop("s","aanpassen","Aanpassen",o)}${MET_OPM.has(s)?koppelKnop(s):""}
  <span class="rkgroep"><span>Openbaar of intern:</span>${["publiek","gemeente-intern"].map(n=>knop("niveau",n,NIV[n]+(nu===n?'<span class="nu">nu</span>':""),o)).join("")}</span>
  ${s==="tool"?`<span class="rkgroep"><span>Mag gedeeld worden:</span>${knop("deel","ja","Ja",o)}${knop("deel","nee","Nee",o)}${knop("deel","weet-niet","Weet niet",o)}</span>`:""}
  ${vls.length>1?`<span class="rkgroep"><span>Hoort niet in:</span>${vls.map(niet).join("")}</span>`:vls.map(niet).join("")}</div>
 ${o.s==="aanpassen"?`<label class="opm${(o.tekst||"").trim()?" gevuld":""}"><span>Wat moet er anders?</span><textarea data-rtekst placeholder="Wat klopt er niet, en hoe moet het zijn?">${esc(o.tekst||"")}</textarea></label>`:""}
 ${MET_OPM.has(s)?opmVeld(s,o,open):""}`}
function revBlok(s,id,vls){if(!RV)return"";vls=vls||vlsVan(s,id);
 return`<section class="revblok" data-rk="${esc(s+":"+id)}" data-rvls="${esc(vls.join(","))}" aria-label="Jouw oordeel"><h4>Jouw oordeel</h4>${rStatus(s,id)}${acties(s,id,vls,true)}</section>`}
// online (window.SSN): who reviewed an item already, on its current version or before it changed (from the former ssn-review.js)
const ssnSoort=s=>s==="lv"?"leervraag":s==="la"?"leeragenda":s;
function rStatus(s,id){if(!ONLINE())return"";const x=SSN.status(ssnSoort(s),id);
 const t=x.stand==="mens"?"Gereviewd door "+x.wie.join(", "):x.stand==="opnieuw"?"Opnieuw te reviewen: veranderd in versie "+x.gewijzigd:"Nog geen menselijke review";
 return`<p class="ssn-status ${x.stand}">${esc(t)}${x.claude?' <span class="ssn-claude">gecontroleerd door Claude</span>':""}</p>`}
function tekstBlok(t){t=String(t||"");return t?`<p class="ritekst${t.length>280?" kort":""}">${esc(t)}</p>${t.length>280?'<button type="button" class="meer" data-rmeer>Lees alles</button>':""}`:""}
const lvTekst=v=>(v.zinnen||[]).filter(z=>!z.afw).map(z=>z.t).join(" ");
function rItem(stap,id,vl){const s=STAP[stap].soort, k=s+":"+id, x=bronVan(s)[id], v=SP[vl], klaar=gedaan(k,vl), niv=niveauVan(s,id);if(!x)return"";
 const st=s==="tool"?(ST[x.status]||ST.intern):null;
 const kop=`<div class="rikop">${s==="moment"?`<span class="dat">${esc(datum(x))}</span>`:""}${s==="les"?`<span class="dat num">Les ${lesNr(x)}</span>`:""}<span class="badge${niv==="publiek"?"":" intern"}">${NIV[niv]||""}</span>${x.kern?'<span class="badge kern">kernmoment</span>':""}${s==="moment"&&ONLINE()&&SSN.mijn(id)?'<span class="badge mijn">jouw moment</span>':""}${st?`<span class="badge ${st[0]}">${esc(st[1])}</span>`:""}${klaar?'<span class="badge gedaan">gedaan</span>':""}</div>`;
 const open=s==="moment"?`data-mom="${esc(id)}"`:s==="les"?`data-les="${esc(id)}" data-sid="${esc(vl)}"`:`data-tool="${esc(id)}"`;
 const titel=s==="lv"?`<h3><a href="#/leervragen?lv=${esc(id)}">${esc(x.vraag)}</a></h3>`:`<h3><button type="button" class="ritl" ${open}>${esc(x.titel)}</button></h3>`;
 const tekst=s==="moment"?x.samenvatting:s==="les"?x.tekst:s==="tool"?x.wat:lvTekst(x);
 const meta=s==="les"?`Uit ${plural((x.gebeurtenissen||[]).length,"moment","momenten")}`:s==="tool"?esc((CAT[x.categorie]||{}).titel||""):s==="lv"?esc(x.doel||""):"";
 return`<article class="ri${klaar?" klaar":""}" data-rk="${esc(k)}" data-item="${esc(ssnSoort(s)+":"+id)}" data-rvls="${esc(vl)}" data-rstap="${stap}" style="--k:${v?v.kleur:"#243644"}">${kop}${rStatus(s,id)}${titel}${tekstBlok(tekst)}${meta?`<p class="rimeta">${meta}</p>`:""}${acties(s,id,[vl],false)}</article>`}
// the link button: open the comment field if needed, put the start in once, and the cursor after "Hoort ook bij: "
function koppel(t){const blok=t.closest("[data-rk]"), k=blok.dataset.rk;let ta=blok.querySelector("textarea[data-ropm]");
 if(!ta){const b=blok.querySelector("[data-ropen]");if(b){const d=document.createElement("div");d.innerHTML=opmVeld(k.split(":")[0],oordeel(k),true);b.replaceWith(d.firstElementChild);ta=blok.querySelector("textarea[data-ropm]")}}
 if(!ta)return;if(!/hoort ook bij:/i.test(ta.value))ta.value=(ta.value.trim()?ta.value.replace(/\s+$/,"")+"\n\n":"")+KOPPEL_START;
 const i=ta.value.search(/hoort ook bij: ?/i)+"Hoort ook bij: ".length;ta.focus();ta.setSelectionRange(i,i)}
// a verdict changed: redraw every place that shows it, keep the focus on the same button
function rVervers(k,t){const zelf=t&&{zet:t.dataset.zet,w:t.dataset.w,vl:t.dataset.vl,in:t.closest("#lade")?"#lade":"#main"};
 document.querySelectorAll("[data-rk]").forEach(el=>{if(el.dataset.rk!==k)return;const[s,id]=k.split(/:(.*)/s), vls=el.dataset.rvls.split(",").filter(Boolean);
  const d=document.createElement("div");d.innerHTML=el.classList.contains("ri")?rItem(el.dataset.rstap,id,vls[0]):revBlok(s,id,vls);el.replaceWith(d.firstElementChild)});
 if(zelf){const b=[...document.querySelectorAll(`${zelf.in} [data-rk] [data-zet]`)].find(b=>b.closest("[data-rk]").dataset.rk===k&&b.dataset.zet===zelf.zet&&b.dataset.w===zelf.w&&b.dataset.vl===zelf.vl);
  if(b)b.focus({preventScroll:true});const o=oordeel(k);if(zelf.zet==="s"&&o.s==="aanpassen"&&b){const ta=b.closest("[data-rk]").querySelector("textarea");if(ta)ta.focus()}}
 rStand();rTel();markeer()}
// a dot on every row, card and question that has a verdict: green, or yellow for "aanpassen"
function markeer(){if(!RV)return;document.querySelectorAll(".rv-ok,.rv-aan").forEach(e=>e.classList.remove("rv-ok","rv-aan"));
 const zet=(el,k)=>{const o=oordeel(k);if(iets(o))el.classList.add(sVan(o)==="aanpassen"?"rv-aan":"rv-ok")};
 document.querySelectorAll("#main [data-les]:not(.ritl),#lade .vak [data-les]:not(.lvoet button)").forEach(e=>zet(e,"les:"+e.dataset.les));
 document.querySelectorAll("#main [data-tool]:not(.ritl)").forEach(e=>zet(e,"tool:"+e.dataset.tool));
 document.querySelectorAll("#main [data-mom]:not(.ritl)").forEach(e=>zet(e,"moment:"+e.dataset.mom));
 document.querySelectorAll("#main .lvk").forEach(e=>zet(e,"lv:"+e.id.slice(3)));
 document.querySelectorAll("#main [data-laq]").forEach(e=>zet(e,"la:"+e.dataset.laq));
 if(ONLINE())document.querySelectorAll("#main [data-item]").forEach(e=>{const[s,id]=e.dataset.item.split(/:(.*)/s);e.dataset.rv=SSN.status(s,id).stand;if(s==="moment"&&SSN.mijn(id))e.dataset.mijn="";else delete e.dataset.mijn})}

/* ---------- the tasks: every storyline in four steps ---------- */
function stapRij(vl,stap){const[n,t]=telStap(vl,stap), p=t?Math.round(100*n/t):0, S=STAP[stap];
 if(!t)return`<div class="stap leeg"><i>${S.nr}</i><b>${S.naam}</b><small>geen ${S.naam.toLowerCase()}</small></div>`;
 return`<a class="stap${n===t?" klaar":""}" href="#/review/${vl}/${stap}"><i>${S.nr}</i><b>${S.naam}</b><small>${n} van ${t} gedaan</small><span class="balkje" style="--p:${p}%"></span></a>`}
function rTaak(vl){const v=SP[vl], w=FS&&FS.w, deel=w&&w.deel&&w.deel[vl];
 return`<article class="taak" style="--k:${v.kleur}"><div class="tkop">${bol(vl,v.kleur,46,24)}<div><h3><a href="#/review/${vl}/momenten">${esc(v.titel)}</a></h3></div></div>
 ${deel?`<p class="deel">Voor ${esc(w.label.toLowerCase())}: ${esc(deel)}</p>`:""}${STAPPEN.map(s=>stapRij(vl,s)).join("")}<p class="daarna">Daarna: de whitepapers, uit wat hier klopt.</p></article>`}
function herkomst(){const T=RV.telling;if(!T)return"";const m=T.momenten, l=T.lessen, mw=m.te_reviewen-m.hier, lw=l.te_reviewen-l.hier;
 const tal=n=>["geen","één","twee","drie","vier","vijf"][n]||String(n);
 return`<details class="herkomst"><summary>Waar komt het getal vandaan?</summary>
 <p>De kennisbank telt ${m.register} momenten. ${m.niet_delen} mogen niet gedeeld worden, dus ${m.te_reviewen} zijn te reviewen. Hier staan er ${m.hier}${mw?`: ${tal(mw)} ${mw===1?"moment blijft":"momenten blijven"} bewust buiten deze review`:""}.${T.eerder?` Het getal boven de 500 was van ${esc(T.eerder.datum_tekst)}: toen telde de kennisbank ${T.eerder.momenten} momenten. Op ${esc(T.eerder.samengevoegd_op)} zijn momenten met dezelfde datum en hetzelfde onderwerp samengevoegd.`:""}</p>
 <p>Bij de lessen net zo: ${l.register} in het register, ${l.niet_delen} mogen niet gedeeld worden${lw?`, en ${tal(lw)} ${lw===1?"les valt":"lessen vallen"} weg omdat ${lw===1?"haar enige moment":"hun enige moment"} buiten deze review blijft`:""}. Dat geeft er ${l.hier}.</p></details>`}
function reviewStart(){setNav("");const w=FS&&FS.w, vls=ORDE.filter(v=>RVL[v]&&spIn(v));
 const n=s=>Object.keys(bronVan(s)).filter(id=>vlsVan(s,id).some(v=>vls.includes(v))&&inF(s,bronVan(s)[id])), tel=s=>{const ids=n(s), p=ids.filter(id=>niveauVan(s,id)==="publiek").length;return[ids.length,p,ids.length-p]};
 const stat=(naam,s)=>{const[t,p,i]=tel(s);return`<div><div class="rij"><b>${naam}</b><span>${t}</span></div><small>${p} openbaar, ${i} intern</small></div>`};
 const kop=w?`Jouw verhaallijnen, ${esc(w.label.toLowerCase())}`:FS?"De verhaallijnen in je filter":"Alle verhaallijnen";
 const onder=w?`<p class="grond"><b>${w.status==="voorstel"?"Voorstel":esc(w.status)}</b>${esc(w.uitleg||"")}</p><p class="bereik">${w.tel.m} momenten, ${w.tel.l} lessen en ${w.tel.t} tools in deze verhaallijnen.</p>`
  :FS?"":`<p class="bereik">Alleen jouw deel zien? Kies bovenaan bij Kennisbank filteren je rol of team, of maak een eigen filter.</p>`;
 main.innerHTML=`<section class="jouw"><div class="wrap"><div>
  <div class="oog">Reviewstand · Slim Strandnet</div>
  <h1>Kijk de kennisbank <em>na</em></h1>
  <p class="onder">Per verhaallijn, in vier stappen. Zeg bij elk moment, elke les, elke tool en elke leervraag of het klopt, wat anders moet, of het openbaar of intern is, en of het in deze verhaallijn hoort. Je kunt ook gewoon door de kennisbank lopen: zolang de reviewstand aan staat, staat je oordeel in elk venster.</p>
  <div class="stappenlijn">${STAPPEN.map(s=>`<span><i>${STAP[s].nr}</i>${STAP[s].naam}</span>`).join("")}<span class="na"><i>→</i>Whitepapers</span></div>
 </div><div class="stats">${stat("Momenten","moment")}${stat("Lessen","les")}${stat("Tools","tool")}${stat("Onderzoeksvragen","lv")}${herkomst()}</div></div></section>
 <div class="wrap"><section class="sectie" style="padding-top:44px"><div class="skop"><div><div class="lijn"></div><h2>${kop}</h2>${onder}</div></div>
 ${KB.families.map(f=>{const vs=f.sporen.filter(v=>vls.includes(v));return vs.length?`<div class="famkop">${esc(f.titel)}</div><div class="taken">${vs.map(rTaak).join("")}</div>`:""}).join("")}
 </section></div>`}
function rTabs(vl,stap,heel){return STAPPEN.map(s=>{const[n,t]=telStap(vl,s,heel);return`<a href="#/review/${vl}/${s}${heel?"?heel=1":""}" class="${s===stap?"aan":""}"${s===stap?' aria-current="page"':""}><b>${STAP[s].nr} ${STAP[s].naam}</b><small>${n} van ${t} gedaan</small></a>`}).join("")+`<span class="na">Daarna: whitepapers</span>`}
const rStandTekst=(vl,stap,heel)=>{const[n,t]=telStap(vl,stap,heel);return`Stap ${STAP[stap].nr}, ${STAP[stap].naam.toLowerCase()}: ${n} van ${t} gedaan`};
function rStand(){const r=$("#rtabs");if(!r)return;const{seg,p}=parse(), heel=p.get("heel")==="1";r.innerHTML=rTabs(seg[1],seg[2]||"momenten",heel);$("#rstand").textContent=rStandTekst(seg[1],seg[2]||"momenten",heel)}
function reviewLijst(vl,stap,p){const v=SP[vl];if(!RVL[vl]||!STAP[stap]){location.replace("#/review");return}setNav("");
 const heel=p.get("heel")==="1", w=FS&&FS.w, beperkt=w&&w.taken&&w.taken[vl], deel=w&&w.deel&&w.deel[vl], s=STAP[stap].soort, bron=bronVan(s);
 const ids=lijstVan(vl,stap,heel).slice();
 if(s==="moment"||s==="les")ids.sort((a,b)=>String((bron[a]||{}).datum||"9999").localeCompare(String((bron[b]||{}).datum||"9999")));
 const zicht=R.verberg?ids.filter(id=>!gedaan(s+":"+id,vl)):ids, i=STAPPEN.indexOf(stap), volg=STAPPEN[i+1], st=heel?"?heel=1":"";
 main.innerHTML=`<section class="vlkop" style="--k:${v.kleur}"><div class="wrap"><div class="pad"><a href="#/review">← Je taken</a> · <a href="#/thema/${vl}">Naar het thema</a></div>
  <div class="titel">${bol(vl,v.kleur,52,28)}<h1>${esc(v.titel)}</h1></div>${v.wat?`<p class="wat">${esc(v.wat)}</p>`:""}
  ${deel?`<p class="deel">Voor ${esc(w.label.toLowerCase())}: ${esc(deel)}.${beperkt?(heel?` <a href="#/review/${vl}/${stap}">Toon alleen jouw deel</a>`:` <a href="#/review/${vl}/${stap}?heel=1">Toon de hele verhaallijn</a>`):""}</p>`:""}
  <nav class="tabs" id="rtabs" aria-label="Stappen">${rTabs(vl,stap,heel)}</nav></div></section>
 <div class="wrap" style="max-width:980px"><div class="lijstbalk"><span id="rstand">${rStandTekst(vl,stap,heel)}</span><label><input type="checkbox" data-rverberg${R.verberg?" checked":""}> Verberg wat klaar is</label></div>
 <div id="rlijst">${zicht.map(id=>rItem(stap,id,vl)).join("")||`<p class="leeg">${ids.length?"Alles in deze stap is gedaan.":"Deze verhaallijn heeft geen "+STAP[stap].naam.toLowerCase()+"."}</p>`}</div>
 <div class="knoppen" style="margin-top:26px">${volg?`<a class="knop" href="#/review/${vl}/${volg}${st}">Naar stap ${i+2}: ${STAP[volg].naam} <span class="pijl">→</span></a>`:`<a class="knop" href="#/review">Terug naar je taken <span class="pijl">→</span></a>`}${ONLINE()?"":'<button type="button" class="knop licht" data-rrapport>Maak je rapport</button>'}</div></div>`}

/* ---------- the report: the same form as before, now with the learning questions ---------- */
let rRapTekst="";
function rRegel(k){const o=oordeel(k), s=k.split(":")[0], nu=niveauVan(s,k.slice(s.length+1)), d=[];
 if(o.s==="klopt")d.push("klopt");
 if((o.opm||"").trim())d.push(`opmerking: "${o.opm.trim()}"`);
 if(o.s==="aanpassen")d.push("aanpassen"+((o.tekst||"").trim()?`: "${o.tekst.trim()}"`:""));
 if(o.niveau)d.push(o.niveau===nu?`${NIV[o.niveau].toLowerCase()}, zoals nu`:`moet ${NIV[o.niveau].toLowerCase()} worden (nu ${(NIV[nu]||"").toLowerCase()})`);
 if(o.deel)d.push("mag gedeeld worden: "+{"ja":"ja","nee":"nee","weet-niet":"weet niet"}[o.deel]);
 if((o.niet||[]).length)d.push("hoort niet in "+o.niet.map(v=>SP[v]?SP[v].titel:v).join(", "));
 return`- ${naamVan(k)} [${k}]: ${d.join("; ")}`}
function maakRevRapport(){const ik=ikW(), d=new Date().toLocaleDateString("nl-NL",{day:"numeric",month:"long",year:"numeric"});
 const keys=Object.keys(R.o).filter(k=>iets(R.o[k]));
 const groep=(s,kop)=>{const ks=keys.filter(k=>k.startsWith(s+":"));return ks.length?[`## ${kop} (${ks.length})`,"",...ks.map(rRegel),""]:[]};
 const zicht=[`# Je review${ik?", "+ik.label.toLowerCase():""} (Slim Strandnet)`,"",`Gemaakt op ${d}, in de reviewstand van de kennisbank (gegevens van ${RV.gemaakt||"onbekend"}).`,"",
  ...(keys.length?[...groep("moment","Momenten"),...groep("les","Lessen"),...groep("tool","Tools"),...groep("sjabloon","Sjablonen"),...groep("la","Onderzoeksvragen: vragen"),...groep("lv","Onderzoeksvragen: uitgewerkt"),...groep("antwoord","Onderzoeksvragen: antwoorden"),...groep("verhaallijn","Verhaallijnen"),...groep("whitepaper","Whitepapers")]:["Je hebt nog niets aangegeven.",""]),
  ...((R.ervaring||"").trim()?["## Je ervaring van deze review","",R.ervaring.trim(),""]:[])].join("\n");
 rRapTekst=[zicht,"--- gegevens van de reviewstand, niet aanpassen ---","","```json",JSON.stringify({soort:"ssn-review-rapport",versie:2,rol:ik?ik.id:null,rol_label:ik?ik.label:null,gemaakt:new Date().toISOString(),gegevens_van:RV.gemaakt||null,rol_ingevuld:(R.rol||"").trim()||null,ervaring:(R.ervaring||"").trim()||null,oordelen:Object.fromEntries(keys.map(k=>[k,R.o[k]])),opmerkingen:opmerkingenOnline()},null,1),"```",""].join("\n");
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak rapvak" role="dialog" aria-modal="true" aria-label="Je rapport"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <h2 style="font-size:30px;margin:6px 0 8px">Je rapport</h2><p>Alles wat je aangaf: je opmerkingen, klopt, aanpassen, openbaar of intern, hoort niet in de verhaallijn, en bij tools of ze gedeeld mogen worden. Download het en stuur het aan de opdrachtnemer, of kopieer de tekst in een mail. Onderaan staan ook de gegevens om je oordelen te verwerken.</p>
 ${ik?"":`<div class="kiesrol"><label for="rapik">Je rol of team, voor in het rapport:</label> <select id="rapik" data-rkies="rap">${opties(null,"kies je rol of team")}</select></div>`}
 ${keys.length?"":`<p class="nogniks">Je hebt nog niets aangegeven. Open je taken en begin bij stap 1.</p>`}
 ${rKapot?`<p class="nogniks">Let op: deze browser bewaart je keuzes niet. Maak je rapport voordat je de pagina sluit.</p>`:""}
 <textarea readonly aria-label="De tekst van je rapport">${esc(zicht)}</textarea>
 <div class="knoppen"><button type="button" class="knop" data-rrapdl>${lijn("download")} Download je rapport</button><button type="button" class="knop licht" data-rkopieer>Kopieer de tekst</button></div></div></div></div>`;
 const b=$("#lade .sluit");if(b)b.focus()}

/* ---------- Versturen: the demo saves the report as a file. Online (window.SSN, the login version) there is nothing to send:
   every comment goes to kb-opmerking the moment it is placed (memo 2026-12-02_1431_mac M6), and "Je opmerkingen" shows them ---------- */
// who reads and how long: website/online/site/privacy.html, the knowledge base's own privacy page (until 30 April 2027)
const ONLINE=()=>!!(window.SSN&&typeof SSN.post==="function"&&typeof SSN.sessie==="function");
const PRIVACY_TEKST="Je opmerkingen lezen wij, Regen Studio, dat de kennisbank voor de gemeente Den Haag beheert.";
const PRIVACY_ONLINE="Je opmerkingen worden opgeslagen zodra je ze plaatst, met de naam en rol van je account. Wie is ingelogd, ziet per datapunt wie het reviewde. Wat we met jouw opmerking deden, lees je terug bij Je vorige review is verwerkt; die zin ziet alleen jij. Je e-mailadres gebruiken we alleen om je te laten inloggen. We slaan geen IP-adres op en bewaren opmerkingen en accounts tot en met 30 april 2027; daarna wissen we ze.";
function toonOpmerkingen(melding){const n=nOpm(), m=Object.keys(R.o).filter(k=>iets(R.o[k])).length, a=SSN.account||{};lvTerug=document.activeElement;
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak verstuurvak" role="dialog" aria-modal="true" aria-labelledby="vskop"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <h2 id="vskop" style="font-size:30px;margin:6px 0 8px">Je opmerkingen</h2>
 <p>${plural(n,"opmerking","opmerkingen")}${m>n?` en ${plural(m-n,"ander oordeel","andere oordelen")}`:""}, opgeslagen onder ${esc(a.naam||"je account")}${a.rol?` (${esc(a.rol)})`:""}. Versturen hoeft niet: elke wijziging staat meteen in de kennisbank. We verwerken de opmerkingen in rondes; daarna staat bij het datapunt dat het door een mens gereviewd is, en lees je hier terug wat we met jouw opmerking deden.${(SSN.mijnVerwerkt||[]).length?` <button type="button" class="meer" data-rverwerkt>Je vorige review is verwerkt (${SSN.mijnVerwerkt.length})</button>`:""}</p>
 ${R.versie&&SSN.nieuwste>R.versie?`<p class="melding">Je review loopt op versie ${R.versie}; er is inmiddels versie ${SSN.nieuwste}. Wat sindsdien veranderde, komt terug op de lijst om opnieuw te reviewen.</p>`:""}
 ${window.SSN_VERSIE_WEG?`<p class="melding">De versie waarop je review begon, is niet meer beschikbaar. Je review loopt door op versie ${SSN.versie}.</p>`:""}
 ${rSamenvatting()}
 <p class="privacy">${esc(PRIVACY_ONLINE)}${window.SSN_CONFIG&&SSN_CONFIG.privacy?` Meer in de <a href="${esc(SSN_CONFIG.privacy)}" target="_blank" rel="noopener noreferrer">privacyverklaring</a>.`:""}</p>
 <p class="melding" role="alert">${esc(melding||syncFoutTekst())}</p>
 <div class="knoppen"><button type="button" class="knop" data-rdicht>Verder reviewen</button>${SYNC_FOUT.size?'<button type="button" class="knop licht" data-rsyncopnieuw>Opnieuw opslaan</button>':""}${m?'<button type="button" class="meer" data-rweggooi>Alles weghalen</button>':""}</div></div></div></div>`;
 $("#lade .sluit").focus({preventScroll:true})}
// "Je vorige review is verwerkt" (memo 2026-12-04_1635_mac): every own comment the round processed, newest first, with the
// note of what was done. Only the account's own comments come from kb-inhoud (mijn_verwerkt); nobody sees another's notes.
function toonVerwerkt(){const xs=SSN.mijnVerwerkt||[];lvTerug=document.activeElement;
 const sk=x=>(x.soort==="leervraag"?"lv":x.soort==="leeragenda"?"la":x.soort)+":"+x.item_id;
 const dag=d=>d?new Date(d).toLocaleDateString("nl-NL",{day:"numeric",month:"long",year:"numeric"}):"";
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak verstuurvak" role="dialog" aria-modal="true" aria-labelledby="vwkop"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <h2 id="vwkop" style="font-size:30px;margin:6px 0 8px">Je vorige review is verwerkt</h2>
 <p>${xs.length?`${plural(xs.length,"opmerking","opmerkingen")} van jou ${xs.length===1?"is":"zijn"} verwerkt. Bij elke staat wat we ermee deden. Wil je nog iets zeggen, zet dan een nieuwe opmerking bij het onderdeel.`:"Er is nog geen opmerking van jou verwerkt."}</p>
 <div class="rsam">${xs.map(x=>`<div class="rsamrij verwerkt"><div class="rsamkop"><b>${esc(naamVan(sk(x)))}</b>${x.oordeel?`<span class="badge">${esc(x.oordeel)}</span>`:""}${x.vlag_versie?`<span class="badge intern">verwerkt in versie ${x.vlag_versie}</span>`:""}</div>
  ${x.tekst?`<p class="rsamjij"><small>Jij schreef</small> ${esc(x.tekst)}</p>`:""}<p class="rsamnotitie"><small>Wat we deden${x.verwerkt_op?`, ${esc(dag(x.verwerkt_op))}`:""}</small> ${esc(x.verwerking||"Verwerkt.")}</p></div>`).join("")}</div>
 <div class="knoppen"><button type="button" class="knop" data-rdicht>Verder reviewen</button></div></div></div></div>`;
 $("#lade .sluit").focus({preventScroll:true})}
function toonVersturen(melding){if(ONLINE()){toonOpmerkingen(melding);return}const n=nOpm(), m=Object.keys(R.o).filter(k=>iets(R.o[k])).length, ik=ikW();lvTerug=document.activeElement;
 $("#lade").innerHTML=`<div class="lade pop" data-sluit><div class="vak verstuurvak" role="dialog" aria-modal="true" aria-labelledby="vskop"><div><button class="sluit" data-sluit aria-label="Sluiten">×</button>
 <h2 id="vskop" style="font-size:30px;margin:6px 0 8px">Je review versturen</h2>
 <p>${plural(n,"opmerking","opmerkingen")}${m>n?` en ${plural(m-n,"ander oordeel","andere oordelen")}`:""}. <button type="button" class="meer" data-rrapport>Bekijk je rapport</button></p>
 ${rSamenvatting()}
 <label><span>Je rol of organisatie <small style="font-weight:400">(mag leeg blijven)</small></span><input data-rvrol maxlength="80" value="${esc(R.rol!=null?R.rol:ik?ik.label:"")}"></label>
 <label><span>Hoe was je ervaring van deze review? Geef ons feedback</span><textarea data-rvervaring maxlength="4000">${esc(R.ervaring||"")}</textarea></label>
 <p class="privacy">${esc(PRIVACY_TEKST)} In deze demo gaat er niets naar ons: Versturen bewaart je rapport als bestand op je eigen apparaat. Stuur dat bestand aan Regen Studio.</p>
 <p class="melding" role="alert">${esc(melding||"")}</p>
 <div class="knoppen"><button type="button" class="knop" data-rvok>Versturen: bewaar je rapport</button><button type="button" class="knop licht" data-sluit>Verder reviewen</button>${m?'<button type="button" class="meer" data-rweggooi>Review weggooien</button>':""}</div></div></div></div>`;
 $("#lade .sluit").focus({preventScroll:true})}
// every verdict with its comment, to correct or remove before sending (from the former ssn-review.js)
function rSamenvatting(){const ks=Object.keys(R.o).filter(k=>iets(R.o[k]));if(!ks.length)return"";
 return`<div class="rsam">${ks.map(k=>{const o=R.o[k], s=sVan(o);return`<div class="rsamrij" data-rsamk="${esc(k)}"><div class="rsamkop"><b>${esc(naamVan(k))}</b>${s?`<span class="badge">${esc(s)}</span>`:""}${R.versie?`<span class="badge intern">versie ${R.versie}</span>`:""}<button type="button" class="meer" data-rweg="${esc(k)}">verwijder</button></div>
  <textarea data-rsamopm maxlength="2000" aria-label="Opmerking bij ${esc(naamVan(k))}" placeholder="Je opmerking">${esc(o.opm||"")}</textarea>${s==="aanpassen"?`<textarea data-rsamtekst maxlength="2000" aria-label="Wat moet er anders bij ${esc(naamVan(k))}" placeholder="Wat moet er anders?">${esc(o.tekst||"")}</textarea>`:""}</div>`}).join("")}</div>`}
function leesVersturen(){const r=$("[data-rvrol]"), e=$("[data-rvervaring]");if(r)R.rol=r.value;if(e)R.ervaring=e.value;rBewaar()}
// one row per item for kb-opmerking (soort, id, versie, tekst, oordeel, and the quote of a white-paper comment); "lv" is "leervraag" there,
// "la" is "leeragenda". The downloaded report carries the same rows (memo 2026-12-02_0026). An item without text and verdict gives an
// empty row: kb-opmerking then removes the open comment.
function opmRij(k){const o=R.o[k]||{}, i=k.indexOf(":"), s=k.slice(0,i);
 const tekst=[(o.opm||"").trim(),o.s==="aanpassen"?(o.tekst||"").trim():""].filter(Boolean).join("\n\n").slice(0,2000);
 return{soort:ssnSoort(s),id:k.slice(i+1),versie:R.versie||(window.SSN&&SSN.versie)||null,tekst:tekst||null,oordeel:o.s||null,...(o.citaat?{citaat:o.citaat}:{})}}
function opmerkingenOnline(){return Object.keys(R.o).filter(k=>iets(R.o[k])).map(opmRij).filter(x=>x.tekst||x.oordeel)}
// online: a comment is saved a moment after the last keystroke or click, per item; a failed save stays listed and can be repeated
const SYNC={}, SYNC_FOUT=new Set();let syncBezig=0, syncLaatste=0;
function rSync(k){if(!ONLINE())return;clearTimeout(SYNC[k]);SYNC[k]=setTimeout(()=>{delete SYNC[k];stuurOpm(k)},800);syncStand()}
function stuurOpm(k){syncBezig++;syncStand();SSN.post("kb-opmerking",opmRij(k)).then(r=>{syncBezig--;if(r.status===200)SYNC_FOUT.delete(k);else{SYNC_FOUT.add(k);syncLaatste=r.status}syncStand()})}
const syncTekst=()=>syncBezig||Object.keys(SYNC).length?"opslaan…":SYNC_FOUT.size?"niet alles opgeslagen":"alles opgeslagen";
function syncStand(){const t=$("#rsync");if(t){t.textContent=syncTekst();t.classList.toggle("fout",!!SYNC_FOUT.size)}}
const syncFoutTekst=()=>!SYNC_FOUT.size?"":syncLaatste===401?"Je sessie is verlopen. Ververs de pagina en log opnieuw in; wat je typte, staat nog in deze browser.":syncLaatste===429?"Je hebt het maximum aantal opmerkingen bereikt.":"Niet alles is opgeslagen. Probeer het opnieuw.";
function verstuur(){leesVersturen();maakRevRapport();const ik=ikW();bewaarBestand(`slim-strandnet-review-${ik?ik.id:"zonder-rol"}-${new Date().toLocaleDateString("sv-SE")}.txt`,rRapTekst);
 const p=$(".rapvak>div>p");if(p)p.insertAdjacentHTML("afterend",`<p class="nogniks" role="status">Je rapport is bewaard als bestand. Stuur het aan Regen Studio; er ging niets automatisch naar ons.</p>`)}
document.addEventListener("click",ev=>{if(!RV)return;const t=ev.target.closest("[data-rverstuur],[data-rverwerkt],[data-rvok],[data-rweg],[data-rweggooi],[data-rmens],[data-rmijn],[data-ruit],[data-rdicht],[data-rsyncopnieuw],[data-ververs]");if(!t)return;
 if(t.hasAttribute("data-rverwerkt"))toonVerwerkt();else if(t.hasAttribute("data-rverstuur"))toonVersturen();else if(t.hasAttribute("data-rvok"))verstuur();
 else if(t.dataset.rweg){leesVersturen();const k=t.dataset.rweg;delete R.o[k];rBewaar();rSync(k);rVervers(k);toonVersturen()}
 else if(t.hasAttribute("data-rweggooi")){if(!confirm(ONLINE()?"Al je opmerkingen weghalen? Ze verdwijnen ook uit de kennisbank.":"Je review weggooien? Wat je aangaf en typte, gaat verloren."))return;const ks=Object.keys(R.o);R.o={};R.ervaring="";rBewaar();ks.forEach(rSync);$("#lade").innerHTML="";const y=scrollY;render();scrollTo(0,y)}
 else if(t.hasAttribute("data-rdicht"))sluitLade();
 else if(t.hasAttribute("data-rsyncopnieuw")){[...SYNC_FOUT].forEach(stuurOpm);sluitLade()}
 else if(t.hasAttribute("data-ruit"))SSN.uitloggen();
 // own moments only; the embedded timeline follows
 else if(t.hasAttribute("data-rmijn")){const aan=!SSN.mijnFilterAan();SSN.zetMijnFilter(aan);document.querySelectorAll("iframe").forEach(f=>{try{const w=f.contentWindow;if(w.SSN&&w.SSN.zetMijnFilter)w.SSN.zetMijnFilter(aan)}catch(e){}});zetRevBalk();markeer()}
 // the filter goes for this tab, the embedded timeline included
 else if(t.hasAttribute("data-rmens")){const aan=!SSN.filterAan();SSN.zetFilter(aan);document.querySelectorAll("iframe").forEach(f=>{try{const w=f.contentWindow;if(w.SSN&&w.SSN.zetFilter)w.SSN.zetFilter(aan)}catch(e){}});zetRevBalk();markeer()}
 else location.reload()});
document.addEventListener("input",ev=>{if(!RV)return;const t=ev.target;if(t.matches("[data-rvrol],[data-rvervaring]")){leesVersturen();return}
 if(t.matches("[data-rsamopm],[data-rsamtekst]")){const k=t.closest("[data-rsamk]").dataset.rsamk, o={...oordeel(k)}, veld=t.matches("[data-rsamopm]")?"opm":"tekst";
  if(veld==="opm"&&!t.value.trim())delete o.opm;else o[veld]=t.value;if(iets(o))R.o[k]=o;else delete R.o[k];rBewaar();rTel();rSync(k);
  document.querySelectorAll(`[data-rk] textarea[data-r${veld==="opm"?"opm":"tekst"}]`).forEach(x=>{if(x.closest("[data-rk]").dataset.rk===k)x.value=t.value})}});

/* ---------- the management panel: how far the review is, per storyline and per role ---------- */
function rapportenIn(){try{const x=JSON.parse(localStorage.getItem(RIN)||"[]");return Array.isArray(x)?x:[]}catch(e){return[]}}
// online (the password version), the reviews sent with the review button and kept in the store count too: one report per
// role, only reviews on the item's current version, "weg" and a comment without verdict count as "aanpassen"
function opslagRapporten(){const S=window.SSN;if(!S||typeof S.alleReviews!=="function")return[];const per={};
 S.alleReviews().forEach(x=>{if(!x.actueel)return;const k=(x.soort==="leervraag"?"lv":x.soort==="leeragenda"?"la":x.soort)+":"+x.id, r=per[x.rol]=per[x.rol]||{rol:null,rol_label:(x.rol||"zonder rol")+" (online)",gemaakt:"opslag:"+x.rol,bestand:"opslag",oordelen:{}};
  const o=r.oordelen[k];if(o&&o.s==="aanpassen")return;r.oordelen[k]={s:x.oordeel==="klopt"?"klopt":"aanpassen"}});
 return Object.values(per)}
// the reports counted: those built in from review/rapporten/, those read in here, the store online, and this browser's own verdicts
function alleRapporten(){const gezien=new Set(), lijst=[...(RV.rapporten||[]),...rapportenIn(),...opslagRapporten()].filter(r=>{const s=(r.rol||"")+"|"+r.gemaakt;if(gezien.has(s))return false;gezien.add(s);return true});
 const eigen=Object.keys(R.o).filter(k=>iets(R.o[k])), ej=JSON.stringify(Object.fromEntries(eigen.map(k=>[k,R.o[k]])));
 return eigen.length&&!lijst.some(r=>JSON.stringify(r.oordelen)===ej)?[{rol:R.ik,rol_label:ikW()?ikW().label:null,gemaakt:null,bestand:"deze browser",oordelen:R.o},...lijst]:lijst}
const isRev=(xs,vl)=>xs.some(o=>sVan(o)||(vl?(o.niet||[]).includes(vl):(o.niet||[]).length));
const isKlopt=(xs,vl)=>xs.some(o=>o.s==="klopt")&&!xs.some(o=>sVan(o)==="aanpassen"||(vl?(o.niet||[]).includes(vl):(o.niet||[]).length));
function rCel(A,keys,vl,doel){if(!keys.length){const st=STAP[doel.split("|")[1]];return`<span class="rscel rsgeen">geen ${st?esc(st.naam.toLowerCase()):"items"}</span>`}
 const n=keys.length, g=keys.filter(k=>isRev(A[k]||[],vl)).length, k=keys.filter(k=>isKlopt(A[k]||[],vl)).length;
 const pg=n?Math.round(100*g/n):0, pk=g?Math.round(100*k/g):0;
 return`<button type="button" class="rscel" data-rcel="${esc(doel)}"${n?"":" disabled"}><span class="r"><span>Gereviewd</span><b class="num">${pg}%</b></span><span class="rsbar"><i style="width:${pg}%"></i></span><span class="r"><span>Klopt</span><b class="num">${pk}%</b></span><span class="rsbar ok"><i style="width:${pk}%"></i></span><span class="r num">${g} van ${n}</span></button>`}
const sleutels=(vl,stap)=>(RVL[vl][stap]||[]).map(id=>STAP[stap].soort+":"+id);
const uniek=xs=>[...new Set(xs)];
function reviewstand(p){setNav("");const rs=alleRapporten(), A={};rs.forEach(r=>Object.entries(r.oordelen||{}).forEach(([k,o])=>(A[k]=A[k]||[]).push(o)));
 const vls=ORDE.filter(v=>RVL[v]), kol=s=>uniek(vls.flatMap(v=>sleutels(v,s)));
 const rij=vl=>`<tr><th scope="row" style="--k:${SP[vl].kleur}"><span class="rsvl">${ic(vl,18)}${esc(SP[vl].titel)}</span></th>${STAPPEN.map(s=>`<td>${rCel(A,sleutels(vl,s),vl,vl+"|"+s)}</td>`).join("")}<td class="rstot">${rCel(A,STAPPEN.flatMap(s=>sleutels(vl,s)),vl,vl+"|*")}</td></tr>`;
 const rollen=WIE.map(w=>{const ks=uniek(w.verhaallijnen.filter(v=>RVL[v]).flatMap(v=>STAPPEN.flatMap(s=>{const d=w.taken&&w.taken[v]&&w.taken[v][s];return(d||RVL[v][s]||[]).map(id=>STAP[s].soort+":"+id)})));
  const B={};rs.filter(r=>r.rol===w.id).forEach(r=>Object.entries(r.oordelen||{}).forEach(([k,o])=>(B[k]=B[k]||[]).push(o)));
  const g=ks.filter(k=>isRev(B[k]||[])).length, pg=ks.length?Math.round(100*g/ks.length):0;
  return`<div class="rsrol"><b>${esc(w.label)}</b><small>${w.soort==="team"?"Team":"Rol"} · ${plural(w.verhaallijnen.length,"verhaallijn","verhaallijnen")}</small><span class="rsbar"><i style="width:${pg}%"></i></span><span class="num">${g} van ${ks.length} · ${pg}%</span></div>`}).join("");
 main.innerHTML=`<div class="wrap">${ONLINE()?`<div class="pagkop"><h1>Adminpagina</h1></div><section class="sectie rsbeheer" id="rsbeheer" style="padding-top:8px">${rBeheer()}</section><h2 style="margin-top:36px">Per verhaallijn</h2>`:""}<div class="pagkop">${ONLINE()?"":"<h1>Reviewstand</h1>"}<p>Hoe ver de review is, per verhaallijn en per soort. In elke cel: hoeveel er gereviewd is, en hoeveel daarvan "klopt" kreeg en dus klaar is. Een item telt in een verhaallijn als gereviewd bij klopt, aanpassen, of als iemand zei dat het daar niet hoort. Klik een cel voor wat nog open staat.</p>
 <p class="lvtel num">${plural(rs.length,"rapport","rapporten")} geteld${rs.length&&!ONLINE()?": "+rs.map(r=>esc(r.rol_label||"zonder rol")+(r.bestand==="deze browser"?" (deze browser)":"")).join(", "):""}</p></div>
 <div class="rsscroll"><table class="rsmatrix"><thead><tr><th scope="col">Verhaallijn</th>${STAPPEN.map(s=>`<th scope="col">${STAP[s].naam} <span class="num">${kol(s).length}</span></th>`).join("")}<th scope="col">Totaal</th></tr></thead>
 <tbody>${vls.map(rij).join("")}<tr class="tot"><th scope="row">Totaal, elk item één keer</th>${STAPPEN.map(s=>`<td>${rCel(A,kol(s),null,"*|"+s)}</td>`).join("")}<td class="rstot">${rCel(A,STAPPEN.flatMap(kol),null,"*|*")}</td></tr></tbody></table></div>
 <section id="rsopen" class="rsopen" aria-live="polite"></section>
 ${rOnline()}
 <section class="sectie" style="padding-top:40px"><div class="skop"><div><div class="lijn"></div><h2>Per rol en team</h2><p>Wat elke rol of elk team in zijn eigen verhaallijnen al gereviewd heeft, volgens zijn rapporten.</p></div></div><div class="rsrollen">${rollen}</div></section>
 ${ONLINE()?"</div>":`<section class="sectie" style="padding-top:20px"><div class="skop"><div><div class="lijn"></div><h2>Rapporten inlezen</h2><p>Zet ontvangen rapporten (het .txt-bestand zoals gedownload) hier neer; ze blijven in deze browser. Voor een vaste telling gaan ze in review/rapporten/ en bouw je de kennisbank opnieuw.</p></div></div>
 <div class="knoppen"><label class="knop licht rsin">${lijn("download")} Kies rapporten<input type="file" accept=".txt,.json" multiple data-rimport hidden></label>${rapportenIn().length?`<button type="button" class="knop licht" data-rwis>Vergeet ${plural(rapportenIn().length,"ingelezen rapport","ingelezen rapporten")}</button>`:""}</div><p class="rsmelding" id="rsmelding" role="status"></p></section></div>`}`;
 const c=p&&p.get("cel");if(c)toonOpen(c,A);if(ONLINE()&&!BH.data&&!BH.bezig)bhLaad()}
function rOnline(){if(!ONLINE())return"";
 const tegel=([s,naam])=>{const ids=Object.keys(bhBron(s)), t={n:ids.length,mens:0,opnieuw:0,geen:0,claude:0}, pg=n=>t.n?Math.round(100*n/t.n):0;
  ids.forEach(id=>{const x=bhStatus(s,id);t[x.stand]++;if(x.claude)t.claude++});
  if(!t.n)return`<div class="rsrol"><b>${naam}</b><small>geen in deze versie</small></div>`;
  return`<div class="rsrol"><b>${naam}</b><small>${t.mens} van ${t.n} met een menselijke review</small><span class="rsbar"><i style="width:${pg(t.mens)}%"></i></span><span class="num">${t.opnieuw} opnieuw te reviewen · ${t.geen} zonder · Claude controleerde er ${t.claude}</span></div>`};
 return`<section class="sectie" style="padding-top:40px"><div class="skop"><div><div class="lijn"></div><h2>Menselijke reviews online</h2><p>Versie ${SSN.versie}${SSN.nieuwste>SSN.versie?`; versie ${SSN.nieuwste} staat klaar`:""}. Een onderdeel telt als gereviewd als een mens het na de laatste wijziging bekeek. Is het daarna veranderd, dan staat het als opnieuw te reviewen. Controles door Claude tellen apart en niet mee.</p></div></div>
 <div class="rsrollen">${BH_SOORT.map(tegel).join("")}</div></section>`}
/* ---------- the admin page (memo 2026-12-02_1431_mac M4, with Yvo's change of 2 December 15:06): for every logged-in account ----------
   Three figures, each as a count and a percentage: of all data points online how many are reviewed, how many are yours, and how
   many of yours are reviewed. Yours: your moments (SSN.mijn), and the lessons, tools and learning questions that rest on one of them.
   Per data point who reviewed it (names come with the content, kb-inhoud). Only an account with beheerder sets publiceerbaar or
   intern; kb-beheer checks that again. */
const BH={data:null,fout:"",bezig:false};
const BH_SOORT=[["moment","Momenten"],["les","Lessen"],["tool","Tools"],["lv","Leervragen"],["la","Leeragenda"],["sjabloon","Sjablonen"],["antwoord","Antwoorden"],["verhaallijn","Verhaallijnen"],["whitepaper","Whitepapers"]];
const WP=Object.fromEntries((KB.whitepapers||[]).map(w=>[w.id,w]));
const bhBron=s=>s==="la"?LA:s==="sjabloon"?Object.fromEntries(Object.entries(TOOL).filter(([,x])=>x.pagina)):s==="antwoord"?LV:s==="verhaallijn"?Object.fromEntries(ORDE.map(v=>[v,SP[v]])):s==="whitepaper"?WP:bronVan(s);
// a white paper takes comments per passage (<id>.<n>): it counts as reviewed when a passage is
const bhStatus=(s,id)=>s!=="whitepaper"?SSN.status(ssnSoort(s),id):(()=>{const w=SSN.alleReviews().filter(r=>r.soort==="whitepaper"&&r.id.split(".")[0]===id);
 return{stand:w.length?"mens":"geen",wie:[...new Set(w.map(r=>r.wie).filter(Boolean))],claude:false}})();
const STANDEN=[["open","open"],["publiceerbaar","publiceerbaar"],["intern","intern"]];
function bhLaad(){BH.bezig=true;SSN.post("kb-beheer",{actie:"overzicht"}).then(r=>{BH.bezig=false;
 if(r.status===200&&r.j&&r.j.standen){BH.data={standen:r.j.standen,beheerder:!!r.j.beheerder};BH.fout=""}
 else BH.fout=r.status===401?"Je sessie is verlopen. Ververs de pagina en log opnieuw in.":"De stand per datapunt is nu niet bereikbaar.";bhToon()})}
function bhToon(){const t=$("#rsbeheer");if(!t)return;const o=[...t.querySelectorAll("details")].map(d=>d.open);t.innerHTML=rBeheer();t.querySelectorAll("details").forEach((d,i)=>d.open=!!o[i])}
const mijnVan=(s,x,id)=>s==="moment"?SSN.mijn(id):s==="verhaallijn"||s==="whitepaper"?false:((s==="les"?x.gebeurtenissen:x.momenten)||[]).some(m=>SSN.mijn(m));
function rBeheer(){const a=SSN.account||{}, adm=!!(BH.data&&BH.data.beheerder), pc=(n,t)=>t?Math.round(100*n/t)+"%":"–";
 const soorten=BH_SOORT.map(([s,naam])=>{const bron=bhBron(s), rijen=Object.keys(bron).map(id=>{const k=ssnSoort(s)+":"+id, st=bhStatus(s,id);
   return{s,id,k,rev:st.stand==="mens",mijn:mijnVan(s,bron[id],id),wie:st.wie,stand:(BH.data&&BH.data.standen[k])||"open"}});
  return{naam,rijen,t:rijen.length,rev:rijen.filter(x=>x.rev).length,mijn:rijen.filter(x=>x.mijn).length,mijnrev:rijen.filter(x=>x.mijn&&x.rev).length}});
 const T=soorten.reduce((t,x)=>({t:t.t+x.t,rev:t.rev+x.rev,mijn:t.mijn+x.mijn,mijnrev:t.mijnrev+x.mijnrev}),{t:0,rev:0,mijn:0,mijnrev:0});
 const kop=`<div class="skop"><div><div class="lijn"></div><h2>Hoe ver de review is</h2><p>Ingelogd als ${esc(a.naam||"")}${a.rol?`, ${esc(a.rol)}`:""}. Een datapunt telt als gereviewd als een mens het nakeek na de laatste wijziging: in een interview, of met een opmerking die in de wekelijkse ronde verwerkt is. Van jou zijn je momenten en de lessen, tools en leervragen die op een van je momenten rusten.</p></div></div>`;
 const cijfers=`<dl class="bhcijfers"><div><dt>Gereviewd</dt><dd><span class="num">${T.rev} van ${T.t}</span> datapunten, ${pc(T.rev,T.t)}</dd></div><div><dt>Van jou</dt><dd><span class="num">${T.mijn} van ${T.t}</span> datapunten, ${pc(T.mijn,T.t)}</dd></div><div><dt>Van jou gereviewd</dt><dd><span class="num">${T.mijnrev} van ${T.mijn}</span>, ${pc(T.mijnrev,T.mijn)}</dd></div></dl>`;
 const sam=`<div class="rsscroll"><table class="rsmatrix"><thead><tr><th scope="col">Soort</th><th scope="col">Datapunten</th><th scope="col">Gereviewd</th><th scope="col">Van jou</th><th scope="col">Van jou gereviewd</th></tr></thead><tbody>${soorten.filter(x=>x.t).map(x=>`<tr><th scope="row">${x.naam}</th><td class="num">${x.t}</td><td class="num">${x.rev} <small>(${pc(x.rev,x.t)})</small></td><td class="num">${x.mijn} <small>(${pc(x.mijn,x.t)})</small></td><td class="num">${x.mijnrev} <small>(${pc(x.mijnrev,x.mijn)})</small></td></tr>`).join("")}</tbody></table></div>`;
 const standCel=y=>adm?`<select data-rbstand="${esc(y.k)}" aria-label="Stand van ${esc(naamVan(y.s+":"+y.id))}">${STANDEN.map(([v,l])=>`<option value="${v}"${y.stand===v?" selected":""}>${l}</option>`).join("")}</select>`:esc(y.stand);
 const bij=!!(SSN.account&&SSN.account.beheerder)&&typeof SSN.bijdragers==="function";
 // every contributor over every round, per data point: for the beheerder only, in the background of the admin page
 const bijCel=y=>{const b=y.s==="whitepaper"?[]:SSN.bijdragers(ssnSoort(y.s),y.id);return b.length?b.map(x=>`${esc(x.wie)} <small class="num">${esc(x.versies.map(v=>"v"+v).join(", "))}</small>`).join("<br>"):"<small>nog niemand</small>"};
 const lijst=x=>`<details><summary>${x.naam}: per datapunt, wie het reviewde</summary><div class="rsscroll"><table class="rsmatrix"><thead><tr><th scope="col">Datapunt</th><th scope="col">Van jou</th><th scope="col">Gereviewd door</th>${bij?'<th scope="col">Bijgedragen, alle rondes</th>':""}<th scope="col">Stand</th></tr></thead><tbody>${[...x.rijen].sort((p,q)=>(q.mijn-p.mijn)||(q.wie.length-p.wie.length)).map(y=>`<tr><th scope="row">${esc(naamVan(y.s+":"+y.id))}</th><td>${y.mijn?"ja":""}</td><td>${y.wie.length?y.wie.map(esc).join("<br>"):"<small>nog niemand</small>"}</td>${bij?`<td>${bijCel(y)}</td>`:""}<td>${standCel(y)}</td></tr>`).join("")}</tbody></table></div></details>`;
 const noot=`<p class="rsmelding">${adm?"Als beheerder zet jij per datapunt of het publiceerbaar of intern is; zonder keuze staat het op open.":"De stand publiceerbaar of intern zet de beheerder."}</p>`;
 const vw=(SSN.mijnVerwerkt||[]).length, verwerkt=`<p class="rsmelding"><button type="button" class="knop licht" data-rverwerkt>Je vorige review is verwerkt (${vw})</button></p>`;
 return kop+cijfers+verwerkt+sam+noot+soorten.filter(x=>x.t).map(lijst).join("")+`<p class="rsmelding" role="status">${esc(BH.fout)}</p>`}
document.addEventListener("change",ev=>{const t=ev.target;if(!t.matches||!t.matches("[data-rbstand]")||!BH.data)return;const k=t.dataset.rbstand, v=t.value;
 t.disabled=true;SSN.post("kb-beheer",{actie:"stand",item:k,stand:v}).then(r=>{t.disabled=false;
  if(r.status===200){BH.data.standen[k]=v;BH.fout="Opgeslagen.";bhToon()}
  else{t.value=BH.data.standen[k]||"open";BH.fout=r.status===403?"Alleen de beheerder zet de stand.":r.status===401?"Je sessie is verlopen. Ververs de pagina en log opnieuw in.":"Opslaan lukte niet; probeer het opnieuw.";const m=$("#rsbeheer .rsmelding:last-child");if(m)m.textContent=BH.fout}})});
function toonOpen(doel,A){if(!A){A={};alleRapporten().forEach(r=>Object.entries(r.oordelen||{}).forEach(([k,o])=>(A[k]=A[k]||[]).push(o)))}
 const[vl,stap]=doel.split("|"), vls=vl==="*"?ORDE.filter(v=>RVL[v]):[vl], st=stap==="*"?STAPPEN:[stap];
 const gezien=new Set(), open=[];vls.forEach(v=>st.forEach(s=>sleutels(v,s).forEach(k=>{if(!gezien.has(k)&&!isRev(A[k]||[],vl==="*"?null:v)){gezien.add(k);open.push({k,v,s})}})));
 const t=$("#rsopen");if(!t)return;
 t.innerHTML=`<div class="rsopenkop"><h2>Nog open: ${vl==="*"?"alle verhaallijnen":esc(SP[vl].titel)}, ${stap==="*"?"alle soorten":STAP[stap].naam.toLowerCase()}</h2><span class="num">${open.length}</span></div>${open.length?`<ul>${open.map(x=>`<li><a href="#/review/${x.v}/${x.s}"><small>${STAP[x.s].naam}</small>${esc(naamVan(x.k))}</a></li>`).join("")}</ul>`:`<p class="leeg">Hier staat niets meer open.</p>`}`;
 t.scrollIntoView({behavior:RM?"auto":"smooth",block:"start"})}
function leesRapport(t){const m=t.match(/```json\s*\n([\s\S]*?)\n```/);let r;try{r=JSON.parse(m?m[1]:t)}catch(e){return null}
 return r&&r.soort==="ssn-review-rapport"&&r.oordelen&&typeof r.oordelen==="object"?{rol:r.rol||null,rol_label:r.rol_label||null,gemaakt:r.gemaakt||null,oordelen:r.oordelen}:null}
async function rImport(files){const oud=rapportenIn();let n=0, fout=[];
 for(const f of files){const r=leesRapport(await f.text());if(r){r.bestand=f.name;if(!oud.some(x=>(x.rol||"")+"|"+x.gemaakt===(r.rol||"")+"|"+r.gemaakt)){oud.push(r);n++}}else fout.push(f.name)}
 try{localStorage.setItem(RIN,JSON.stringify(oud))}catch(e){fout.push("deze browser bewaart niets")}
 reviewstand(parse().p);const m=$("#rsmelding");if(m)m.textContent=`${plural(n,"rapport","rapporten")} ingelezen.${fout.length?" Niet gelezen: "+fout.join(", ")+".":""}`}

/* ---------- events of the review mode ---------- */
document.addEventListener("click",ev=>{if(!RV)return;const t=ev.target.closest("[data-zet],[data-rmeer],[data-rrapport],[data-rrapdl],[data-rkopieer],[data-rcel],[data-rwis],[data-rfilterwis],[data-rfilterklaar],[data-ropen],[data-rkoppel]");if(!t)return;
 if(t.hasAttribute("data-rkoppel")){koppel(t);return}
 if(t.hasAttribute("data-rfilterwis")){R.filter=null;fOpen=false;nieuwFilter();$("#revbalk select").focus();return}
 if(t.hasAttribute("data-rfilterklaar")){fOpen=false;zetRevBalk();$("#revbalk select").focus();return}
 if(t.hasAttribute("data-ropen")){const d=document.createElement("div"), k=t.closest("[data-rk]").dataset.rk;d.innerHTML=opmVeld(k.split(":")[0],oordeel(k),true);t.replaceWith(d.firstElementChild);const ta=document.querySelector(`[data-rk="${CSS.escape(k)}"] textarea[data-ropm]`);if(ta)ta.focus();return}
 if(t.hasAttribute("data-rmeer")){const p=t.previousElementSibling, open=p.classList.toggle("kort");t.textContent=open?"Lees alles":"Minder";return}
 if(t.hasAttribute("data-rrapport")){maakRevRapport();return}
 if(t.hasAttribute("data-rrapdl")){const ik=ikW();bewaarBestand(`slim-strandnet-review-${ik?ik.id:"zonder-rol"}-${new Date().toLocaleDateString("sv-SE")}.txt`,rRapTekst);return}
 if(t.hasAttribute("data-rkopieer")){const ta=$(".rapvak textarea"), klaar=()=>{t.textContent="Gekopieerd"};if(navigator.clipboard)navigator.clipboard.writeText(rRapTekst).then(klaar,()=>ta.select());else ta.select();return}
 if(t.dataset.rcel){toonOpen(t.dataset.rcel);return}
 if(t.hasAttribute("data-rwis")){try{localStorage.removeItem(RIN)}catch(e){}reviewstand(parse().p);return}
 if(t.dataset.zet){const k=t.closest("[data-rk]").dataset.rk, o={...oordeel(k)}, veld=t.dataset.zet;
  if(veld==="niet"){const n=new Set(o.niet||[]);n.has(t.dataset.vl)?n.delete(t.dataset.vl):n.add(t.dataset.vl);o.niet=[...n]}
  else o[veld]=o[veld]===t.dataset.w?undefined:t.dataset.w;
  Object.keys(o).forEach(x=>{if(o[x]===undefined||(Array.isArray(o[x])&&!o[x].length))delete o[x]});
  if(Object.keys(o).length)R.o[k]=o;else delete R.o[k];rBewaar();rSync(k);rVervers(k,t)}});
document.addEventListener("change",ev=>{if(!RV)return;const t=ev.target;
 if(t.matches("[data-rverberg]")){R.verberg=t.checked;rBewaar();const y=scrollY;render();scrollTo(0,y);return}
 if(t.matches("[data-rimport]")){if(t.files&&t.files.length)rImport([...t.files]);return}
 if(t.matches("[data-rkies]")){R.ik=WIE_ID[t.value]?t.value:null;rBewaar();maakRevRapport();return}
 // Kennisbank filteren: a role or team also names the report; "eigen" opens the storylines to tick
 if(t.matches("[data-rfilter]")){const v=t.value;fOpen=v==="eigen";R.filter=!v?null:v==="eigen"?{vls:R.filter&&R.filter.vls||[]}:{rol:v};if(WIE_ID[v])R.ik=v;nieuwFilter();$("#revbalk select").focus();return}
 if(t.matches("[data-rvl]")){const n=new Set(R.filter&&R.filter.vls||[]);t.checked?n.add(t.dataset.rvl):n.delete(t.dataset.rvl);R.filter={vls:ORDE.filter(v=>n.has(v))};
  nieuwFilter();const c=document.querySelector(`#fpaneel [data-rvl="${CSS.escape(t.dataset.rvl)}"]`);if(c)c.focus();return}});
// a new filter: every view follows at once, the scroll stays where it was
function nieuwFilter(){zetFS();rBewaar();const y=scrollY;render();scrollTo(0,y)}
let rOpmKlok=null;
document.addEventListener("input",ev=>{const t=ev.target;if(!RV||!t.matches("[data-rtekst],[data-ropm]"))return;const k=t.closest("[data-rk]").dataset.rk, veld=t.matches("[data-ropm]")?"opm":"tekst";
 const o={...oordeel(k)};if(veld==="opm"&&!t.value.trim())delete o.opm;else o[veld]=t.value;if(Object.keys(o).length)R.o[k]=o;else delete R.o[k];
 rBewaar();rSync(k);t.closest(".opm").classList.toggle("gevuld",!!t.value.trim());
 // the same verdict may be open in a window and on the list behind it
 document.querySelectorAll(`[data-rk] textarea[data-r${veld==="opm"?"opm":"tekst"}]`).forEach(x=>{if(x!==t&&x.closest("[data-rk]").dataset.rk===k)x.value=t.value});
 if(veld==="opm"){rTel();clearTimeout(rOpmKlok);rOpmKlok=setTimeout(()=>{rStand();markeer()},250)}});

/* ================= router ================= */
let laatste="";
function render(){pvZet();const{seg,p}=parse();if(!p.get("tool")&&!p.get("les"))$("#lade").innerHTML="";clearInterval(diaKlok);
 if(BLAD||RV){$("#tlblad").classList.remove("aan");document.body.classList.remove("optl")}
 const r=seg[0]||"";const sleutel=r+"/"+(seg[1]||"")+(p.get("thema")||"")+(p.get("wie")||"");
 if(r!=="")document.body.classList.remove("stil");
 if(r==="")home();else if(r==="thema")thema(seg[1],p);else if(r==="lessen")lessen(p);else if(r==="toolbox")toolbox(p);
 else if(r==="whitepapers")whitepapers();else if(r==="whitepaper")whitepaperLees(seg[1]);else if(r==="leeragenda")leeragenda(p);else if(r==="leervragen")leervragen(p);else if(r==="zoek")zoek(p);
 else if(r==="tijdlijn"&&(BLAD||RV))tijdlijnPagina(p);
 else if(r==="verslag"&&BLAD&&BLAD.verslag)verslagPagina();
 else if(r==="jouw-lessen"&&BLAD)jouwLessen();else if(r==="jouw-tools"&&BLAD)jouwTools();else if(r==="vragen"&&BLAD)vragenPagina();
 else if(r==="review"&&RV){seg[1]?reviewLijst(seg[1],seg[2]||"momenten",p):reviewStart()}
 else if(r==="reviewstand"&&RV)reviewstand(p);
 else if(r==="tijdlijn"){location.replace(tl(p.get("sporen")?p.get("sporen").split(","):[]));return}else niet();
 if(BLAD)zetBalk();
 if(RV){zetRevBalk();markeer()}
 if(sleutel!==laatste&&!p.get("les"))window.scrollTo(0,0);laatste=sleutel;setModus();
 zetAI(r==="thema"&&SP[seg[1]]?SP[seg[1]].titel:"");
 if(r===""&&famOpen)openFam(famOpen)}
window.addEventListener("hashchange",render);
let rt;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{if($(".vp-held"))netPas()},200)});
document.addEventListener("click",ev=>{
 const t=ev.target.closest("[data-fam],[data-fam-go],[data-m],[data-les],[data-tool],[data-pdf],[data-wie],[data-sluit],[data-scroll],[data-netstop],[data-rapport],[data-rapdl],[data-kopieer],[data-bekijk],[data-bestand],[data-mens],[data-kies],[data-mom],[data-lv],[data-lvmeer],[data-la]");
 if(!t)return;
 if(t.dataset.la){const la=t.closest(".la"),op=!la.classList.contains("open");la.classList.toggle("open",op);t.setAttribute("aria-expanded",op);op?laOpen.add(t.dataset.la):laOpen.delete(t.dataset.la);return}
 if(t.dataset.laOp){const la=document.getElementById("c-"+t.dataset.laOp);if(la&&!la.classList.contains("open")){la.classList.add("open");la.querySelector(".lafront").setAttribute("aria-expanded","true");laOpen.add(t.dataset.laOp)}}
 if(t.dataset.lvmeer){const r=document.getElementById("lvr-"+t.dataset.lvmeer),open=r.hidden;r.hidden=!open;t.setAttribute("aria-expanded",open);t.textContent=open?"Toon minder":"Lees het hele antwoord";return}
 if(t.dataset.lv){toonLv(t.dataset.lv,t.dataset.lvsoort);return}
 if(t.hasAttribute("data-rapport")){maakRapport();return}
 if(t.hasAttribute("data-rapdl")){bewaarBestand(`slim-strandnet-rapport-${BLAD.sleutel}-${new Date().toLocaleDateString("sv-SE")}.txt`,rapTekst);return}
 if(t.hasAttribute("data-kopieer")){const v=$(".rapvak textarea");const klaar=()=>{t.textContent="Gekopieerd"};
  if(navigator.clipboard)navigator.clipboard.writeText(rapTekst).then(klaar,()=>{v.select();document.execCommand("copy");klaar()});else{v.select();document.execCommand("copy");klaar()}return}
 if(t.dataset.bekijk){bekijkTool(t.dataset.bekijk);return}
 if(t.dataset.bestand){toolBestand(t.dataset.bestand,t.dataset.soort);return}
 if(t.hasAttribute("data-sluit")){if(ev.target.closest(".vak")&&!ev.target.closest("button.sluit"))return;sluitLade();return}
 if(t.dataset.fam){openFam(t.dataset.fam);return}
 if(t.dataset.famGo){famOpen=t.dataset.famGo;return}
 if(t.dataset.scroll){ev.preventDefault();const el=document.getElementById(t.dataset.scroll);if(el){if(el.matches("section.sectie")){/* a front-page section lands under the sticky header and review bar, on every width */const k=$(".kop"),rb=$(".revbalk");const o=Math.max(k&&getComputedStyle(k).position!=="static"?k.offsetHeight:0,rb?rb.getBoundingClientRect().bottom-Math.min(0,rb.getBoundingClientRect().top):0);el.style.scrollMarginTop=(o+12)+"px"}el.scrollIntoView({behavior:"smooth",block:"start"})}return}
 if(t.hasAttribute("data-netstop")){netStil=!netStil;netStil?(NetPuls.stop(),SlimLaag.stop()):(NetPuls.speel(),SlimLaag.speel());t.textContent=netStil?"Beweging hervatten":"Beweging stoppen";return}
 if(t.dataset.m){modus=t.dataset.m;try{localStorage.setItem("kb-modus",modus)}catch(e){}const y=scrollY;render();scrollTo(0,y);return}
 if(t.dataset.mom){ev.preventDefault();toonMoment(t.dataset.mom);return}
 if(t.dataset.les){toonLes(t.dataset.les,t.dataset.sid);return}
 if(t.dataset.mens){location.hash="#/thema/"+REIS+"?wie="+encodeURIComponent(t.dataset.mens);return}
 if(t.hasAttribute("data-kies")){kiesMens(parse().p.get("wie"));return}
 if(t.dataset.tool){toonTool(t.dataset.tool);return}
 if(t.dataset.pdf){toolPdf(t.dataset.pdf,t.dataset.pdfdoe);return}
 if(t.dataset.wie!==undefined){const{p}=parse();t.dataset.wie?p.set("wie",t.dataset.wie):p.delete("wie");location.hash="#/toolbox?"+p.toString();return}
});
document.addEventListener("input",ev=>{const t=ev.target.closest("[data-opm]");if(!t||!BLAD)return;const s=t.dataset.opm;
 if(s==="algemeen")OP.algemeen=t.value;else if(t.value.trim())OP[s][t.dataset.id]=t.value;else delete OP[s][t.dataset.id];
 t.closest(".opm").classList.toggle("gevuld",!!t.value.trim());bewaarOP();clearTimeout(t.bt);t.bt=setTimeout(zetBalk,250)});
document.addEventListener("keydown",e=>{if(e.key==="Escape")sluitLade();
 // an open dialog keeps the focus: Tab and Shift+Tab go round inside it
 const dl=$("#lade [role=dialog]");if(e.key==="Tab"&&dl){const f=[...dl.querySelectorAll("a[href],button:not([disabled]),textarea,input,select,summary")].filter(x=>x.getClientRects().length);
  if(f.length&&(!dl.contains(document.activeElement)||document.activeElement===f[e.shiftKey?0:f.length-1])){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}
 if(/^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName))return;
 if($(".lespop")&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){const b=[...document.querySelectorAll(".lvoet button")][e.key==="ArrowLeft"?0:1];if(b&&!b.disabled)b.click()}});
const zi=$("#zoek");zi.addEventListener("keydown",e=>{if(e.key==="Enter"&&zi.value.trim())location.hash="#/zoek?q="+encodeURIComponent(zi.value.trim())});
if(RV){const a=$('#nav a[data-r="tijdlijn"]');if(a)a.href="#/tijdlijn";const v=$("footer .wrap>span");if(v)v.insertAdjacentHTML("beforeend",` <a class="revvoet" href="#/reviewstand">${ONLINE()?"Adminpagina":"Beheer: reviewstand"}</a>`)}
if(BLAD){document.body.classList.add("blad");document.title=`Jouw reis, ${BLAD.naam} · Kennisbank Slim Strandnet`;
 // two groups (memo 28-11 15:52): what is the reader's own, and the whole knowledge base for everyone
 $("#nav").innerHTML=`<span class="ngroep" aria-hidden="true">Jouw</span><a class="gj" href="#/" data-r="">Reis</a>${BLAD.verslag?`<a class="gj" href="#/verslag" data-r="verslag">Verslag</a>`:""}<a class="gj" href="${jouwReis()}" data-r="jouw-tijdlijn" aria-label="Jouw tijdlijn">Tijdlijn</a><a class="gj" href="#/jouw-lessen" data-r="jouw-lessen" aria-label="Jouw lessen">Lessen</a><a class="gj" href="#/jouw-tools" data-r="jouw-tools" aria-label="Jouw toolbox">Toolbox</a><a class="gj" href="#/vragen" data-r="vragen">Open vragen</a><span class="ngroep ieder" aria-hidden="true">Iedereen</span><a class="gi" href="#/tijdlijn" data-r="tijdlijn" aria-label="Alle momenten">Alle momenten</a><a class="gi" href="#/lessen" data-r="lessen" aria-label="Alle lessen">Alle lessen</a><a class="gi" href="#/toolbox" data-r="toolbox" aria-label="Alle tools">Alle tools</a>`;
 const bb=document.createElement("div");bb.className="bladbalk";bb.id="bladbalk";$("header.kop").after(bb);
 const sc=document.createElement("div");sc.id="scope";sc.className="scope";sc.setAttribute("role","status");bb.after(sc);
 const fs=$("footer .wrap>span");if(fs)fs.textContent=`Interviewblad voor ${BLAD.naam}, alleen voor jou. Je opmerkingen blijven in deze browser tot je je rapport maakt.`;
}
render();
})();
