/* data-late: he must write the answer himself, so the summary (which is close to the answer) is offered only if the picture fails. */
/* Original passages and posters (My Mistakes / Reading / Visual Text pages).
   The pictures are NOT on this public site: they are in the private Supabase bucket "papers". Only a Google account
   on the family_emails list can read them (checked by the database, see vocab-src/setup-papers.sql). Sign-in: login.js.
   If a picture does not load, the short summary is shown. Master copy: vocab-src/shared/originals.js (pp/pp.py copies it). */
(function(){
  const BASE="https://yezqrwjtwwhnuawmjeod.supabase.co",BUCKET="papers",pics=new Map();
  async function pic(name){
    if(pics.has(name))return pics.get(name);
    const p=(async()=>{const r=await FAMILY.fetch(`${BASE}/storage/v1/object/authenticated/${BUCKET}/${name}.webp`);
      if(!r.ok)throw new Error("picture "+r.status);return URL.createObjectURL(await r.blob())})();
    pics.set(name,p);p.catch(()=>pics.delete(name));return p}
  const css=document.createElement("style");css.textContent=`
.psg.orig{white-space:normal}
.psg.orig .sum{white-space:pre-line}
.osc{max-height:62vh;overflow:auto;-webkit-overflow-scrolling:touch;background:#fff;border-radius:8px;border:1px solid var(--line)}
.osc img{display:block;width:100%;height:auto;cursor:zoom-in}
.osc img+img{border-top:1px dashed #bbb}
.obar{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin-top:8px;font-size:14px;color:var(--muted)}
.olink{font:inherit;color:var(--blue);background:none;border:0;padding:4px 0;text-decoration:underline;cursor:pointer}
.ozoom{padding-top:calc(66px + env(safe-area-inset-top));box-sizing:border-box;position:fixed;inset:0;z-index:99;background:#fff;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y pinch-zoom}
.ozoom img{display:block;margin:0 auto;height:auto;max-width:none}
.ozbar{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));display:flex;gap:8px;z-index:100}
.ozbar button{font:700 18px/1 system-ui;border:0;border-radius:10px;padding:12px 16px;background:#18233A;color:#fff;cursor:pointer}`;
  document.head.appendChild(css);
  function zoom(srcs){
    const z=document.createElement("div");z.className="ozoom";z.setAttribute("role","dialog");z.setAttribute("aria-label","Original page");
    let w=1;const base=()=>Math.min(innerWidth,1100);
    z.innerHTML=srcs.map(s=>`<img src="${s}" alt="Original page from the paper">`).join("")+`<div class="ozbar"><button type="button" data-z="-">A−</button><button type="button" data-z="+">A+</button><button type="button" data-z="x">Close</button></div>`;
    const size=()=>z.querySelectorAll("img").forEach(i=>i.style.width=base()*w+"px");size();
    const key=e=>{e.stopPropagation();if(e.key==="Escape")shut()};const shut=()=>{z.remove();document.removeEventListener("keydown",key,true)};
    document.addEventListener("keydown",key,true);
    z.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.z==="x")return shut();w=Math.max(.6,Math.min(3,w*(b.dataset.z==="+"?1.3:1/1.3)));size()};
    document.body.appendChild(z);z.querySelector('[data-z="x"]').focus({preventScroll:true})}
  const open=new Set();   // questions whose summary was opened stay open while the page is open
  async function fill(box){
    if(box.dataset.done)return;box.dataset.done="1";
    const sum=box.querySelector(".sum"),names=box.dataset.img.split(","),bar=document.createElement("div");bar.className="obar";box.classList.add("orig");
    sum.hidden=true;const wait=document.createElement("p");wait.style.margin="0";wait.textContent="Loading the original page…";box.appendChild(wait);
    try{
      const srcs=await Promise.all(names.map(pic));wait.remove();
      const sc=document.createElement("div");sc.className="osc";sc.tabIndex=0;sc.innerHTML=srcs.map(s=>`<img src="${s}" alt="Original page from the paper">`).join("");sc.onclick=()=>zoom(srcs);box.insertBefore(sc,sum);
      const id=names.join()+sum.textContent;const draw=()=>{sum.hidden=!open.has(id);bar.innerHTML=`<span>Scroll to read it all · tap to enlarge</span>${box.dataset.late?"":`<button type="button" class="olink">${sum.hidden?"Show a short summary":"Hide the summary"}</button>`}`;const sb=bar.querySelector("button");if(sb)sb.onclick=()=>{open.has(id)?open.delete(id):open.add(id);draw()}};
      draw();box.appendChild(bar)
    }catch(e){wait.remove();sum.hidden=false;
      bar.innerHTML=`<span>The original page did not load. Check the connection.</span><button type="button" class="olink">Try again</button>`;
      bar.querySelector("button").onclick=()=>{bar.remove();delete box.dataset.done;fill(box)};box.appendChild(bar)}}
  const scan=()=>document.querySelectorAll(".psg[data-img]:not([data-done])").forEach(fill);
  addEventListener("DOMContentLoaded",()=>{new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan()});
})();
