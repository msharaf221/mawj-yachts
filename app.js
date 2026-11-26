const CFG=window.MAWJ_CONFIG;let whatsapp=CFG.whatsapp||window.MAWJ.whatsapp,SET={company:"موج",ip_handle:(CFG.instapay||{}).handle,ip_phone:(CFG.instapay||{}).phone,ip_name:(CFG.instapay||{}).name};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const fmt=n=>n.toLocaleString("ar-EG");
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const ymd=API.util.ymd;
const today=ymd(new Date());
const dateAr=v=>new Date(v+"T12:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});
let dateSel=today,guestsF=Math.max(1,+$("#f-guests").value||1),trips=[];
$("#f-date").min=today;$("#f-date").value=today;
$("#wa").href=`https://wa.me/${whatsapp}`;
function applySet(x){SET=x;whatsapp=x.whatsapp||whatsapp;$("#wa").href=`https://wa.me/${whatsapp}`;$$("[data-brand]").forEach(e=>e.textContent=x.company);document.title=`${x.company} | رحلات اليخوت في مرسى مطروح`}
API.getSettings().then(applySet).catch(()=>{});
if(API.mode==="local")$("#demo-note").hidden=false;

const departed=(y,date)=>{if(date!==today)return date<today;const [hh,mm]=y.time.split(":").map(Number),n=new Date();return n.getHours()*60+n.getMinutes()>=hh*60+mm};

/* date strip */
const chips=$("#chips");
for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()+i);const v=ymd(d);const b=document.createElement("button");b.className="chip"+(i?"":" on");b.dataset.d=v;b.innerHTML=`<small>${i?d.toLocaleDateString("ar-EG",{weekday:"short"}):"النهارده"}</small><b>${fmt(d.getDate())}</b>`;b.onclick=()=>pick(v);chips.append(b)}
function pick(v){dateSel=v;$$(".chip",chips).forEach(x=>x.classList.toggle("on",x.dataset.d===v));$("#f-date").value=v;render()}

/* trips */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
const watch=()=>$$(".reveal:not([data-w])").forEach((el,i)=>{el.dataset.w=1;el.style.transitionDelay=(i%3)*90+"ms";io.observe(el)});
let rid=0;
async function render(){
  const my=++rid;$("#grid").classList.add("busy");
  try{trips=await API.getTrips(dateSel)}catch(e){if(my===rid){$("#grid").innerHTML="";$("#empty").hidden=false;$("#empty").textContent="تعذر تحميل الرحلات. تأكد من الاتصال وحاول تاني."}return}
  if(my!==rid)return;$("#grid").classList.remove("busy");
  $("#empty").textContent="مفيش رحلة فيها أماكن كفاية في اليوم ده. جرب يوم تاني أو عدد أفراد أقل.";
  const list=trips.filter(y=>y.seats_left>=guestsF||departed(y,dateSel)).sort((a,b)=>a.time.localeCompare(b.time));
  $("#empty").hidden=list.length>0;
  const mp=trips.length?Math.min(...trips.map(y=>y.price)):0;if(mp){const el=$("#minp");el.dataset.n=mp;if(el.dataset.done)el.textContent=fmt(mp)}
  $("#grid").innerHTML=list.map(y=>{const l=Math.max(0,y.seats_left),gone=departed(y,dateSel),full=l<=0,off=gone||full,pct=Math.round((y.capacity-l)/y.capacity*100),low=l<=8&&!off;
  return `<button class="card reveal" data-id="${y.id}" ${off?"disabled":""}><div class="ph"><img src="${y.img}" alt="${y.name}" loading="lazy" style="object-position:${y.pos}"><span class="tag">${y.type}</span><span class="time">${y.time}</span><span class="pr">${fmt(y.price)} ج.م <small>/ للفرد</small></span></div><div class="cb"><h3>${y.name}</h3><div class="muted">${y.stops}</div><div class="meta"><span>${fmt(y.hours)} ساعات</span><span>سعة ${fmt(y.capacity)} فرد</span></div><div class="seats"><i style="width:${pct}%" class="${low?"low":""}"></i></div><div class="sl ${low?"low":""}">${gone?"الرحلة انتهت":full?"مكتملة":`متبقي ${fmt(l)} من ${fmt(y.capacity)}`}</div><span class="more">${off?"غير متاحة":"احجز مكانك"}</span></div></button>`}).join("");
  watch();
}
$("#search").onsubmit=e=>{e.preventDefault();guestsF=Math.max(1,+$("#f-guests").value||1);const v=$("#f-date").value;if(v&&v>=today){const k=$$(".chip",chips).find(c=>c.dataset.d===v);if(k)pick(v);else{dateSel=v;$$(".chip",chips).forEach(x=>x.classList.remove("on"));render()}}else render();$("#fleet").scrollIntoView()};
$("#grid").onclick=e=>{const c=e.target.closest(".card");if(c&&!c.disabled)openTrip(trips.find(y=>y.id===c.dataset.id))};
$("#grid").addEventListener("pointermove",e=>{if(reduce||e.pointerType!=="mouse")return;const c=e.target.closest(".card");if(!c||c.disabled)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`perspective(900px) rotateY(${x*6}deg) rotateX(${-y*6}deg) translateY(-6px)`});
$("#grid").addEventListener("pointerout",e=>{const c=e.target.closest(".card");if(c)c.style.transform=""});

/* booking flow: seats -> contact -> InstaPay + screenshot */
const dlg=$("#dlg");$("#close").onclick=()=>{dlg.close();render()};
dlg.addEventListener("click",e=>{if(e.target===dlg){dlg.close();render()}});
function openTrip(y){
  const date=dateSel,l=y.seats_left;let n=Math.min(Math.max(guestsF,1),l),step=0,bk=null,busy=false;
  const ip={handle:SET.ip_handle,phone:SET.ip_phone,name:SET.ip_name};
  $("#dbody").innerHTML=`<div class="dh"><img src="${y.img}" alt="" style="object-position:${y.pos}"></div>
  <div class="dp"><h2>${y.name}</h2><div class="muted">${y.type} - ${dateAr(date)} - الساعة ${y.time} - ${fmt(y.hours)} ساعات</div>
  <div class="bar"><i class="on"></i><i></i><i></i></div>
  <div class="pane on" data-p="0"><p class="muted" style="margin-top:0">${y.about||""}</p><div class="feat">${(y.feat||[]).map(f=>`<span>${f}</span>`).join("")}</div>
    <div class="ctr"><div><b>عدد الأفراد</b><small id="lf">متبقي ${fmt(l)} مكان</small></div><div class="stp"><button type="button" id="mi" aria-label="أقل">−</button><output id="n">${fmt(n)}</output><button type="button" id="pl" aria-label="أكتر">+</button></div></div>
    <div class="sum"><div><span>سعر الفرد</span><span>${fmt(y.price)} ج.م</span></div><div class="t"><span>الإجمالي</span><span id="tot"></span></div></div></div>
  <div class="pane" data-p="1"><div class="row"><label>الاسم<input id="d-name" autocomplete="name"></label><label>رقم الموبايل<input id="d-phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></label></div><div class="sum" id="sum"></div><p class="note">هنحجزلك الأماكن ${fmt(CFG.holdHours||2)} ساعات لحد ما تحول وترفع صورة التحويل.</p></div>
  <div class="pane" data-p="2"><div class="sum"><div><span>كود الحجز</span><span class="code" id="bcode"></span></div><div class="t"><span>المطلوب تحويله</span><span id="bamt"></span></div></div>
    <div class="ipay"><b>حوّل على InstaPay</b><div class="ipr"><span>العنوان</span><button type="button" class="cp" data-v="${ip.handle||""}">${ip.handle||""}</button></div><div class="ipr"><span>الرقم</span><button type="button" class="cp" data-v="${ip.phone||""}">${ip.phone||""}</button></div><div class="ipr"><span>الاسم</span><em>${ip.name||""}</em></div></div>
    <label class="up"><input type="file" id="d-file" accept="image/*"><span id="up-t">ارفع صورة التحويل</span></label><img id="up-prev" alt="" hidden>
    <p class="note">اكتب كود الحجز في بيانات التحويل لو أمكن. الحجز بيتأكد بعد ما المالك يراجع التحويل.</p></div>
  <div class="pane" data-p="3"><div class="done"><div class="ok">✓</div><h3>وصل طلبك</h3><p class="muted" id="done-t"></p><div class="sum"><div><span>كود الحجز</span><span class="code" id="dcode"></span></div></div><a class="btn" id="d-wa" target="_blank" rel="noopener" style="display:block">ابعت الكود على واتساب</a></div></div>
  <div class="err" id="err"></div>
  <div class="nav"><button class="btn ghost" id="back" hidden>رجوع</button><button class="btn" id="next">التالي</button></div></div>`;
  const err=m=>$("#err").textContent=m||"";
  const upd=()=>{$("#n").textContent=fmt(n);$("#tot").textContent=`${fmt(n)} × ${fmt(y.price)} = ${fmt(n*y.price)} ج.م`;$("#mi").disabled=n<=1;$("#pl").disabled=n>=l};
  $("#mi").onclick=()=>{if(n>1){n--;upd()}};$("#pl").onclick=()=>{if(n<l){n++;upd()}};upd();
  $$(".cp").forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.v)}catch(e){}const o=b.textContent;b.textContent="تم النسخ";setTimeout(()=>b.textContent=o,1200)});
  $("#d-file").onchange=e=>{const f=e.target.files[0];if(!f)return;$("#up-t").textContent=f.name;const p=$("#up-prev");p.src=URL.createObjectURL(f);p.hidden=false};
  const go=k=>{step=k;err();$$(".pane").forEach(p=>p.classList.toggle("on",+p.dataset.p===k));$$(".bar i").forEach((i,j)=>i.classList.toggle("on",j<=Math.min(k,2)));$("#back").hidden=k!==1;$("#next").hidden=k===3;$("#next").textContent=k===1?"احجز المكان":k===2?"إرسال الطلب":"التالي";
    if(k===1)$("#sum").innerHTML=`<div><span>اليخت</span><span>${y.name}</span></div><div><span>الموعد</span><span>${dateAr(date)} - ${y.time}</span></div><div><span>الأفراد</span><span>${fmt(n)}</span></div><div class="t"><span>الإجمالي</span><span>${fmt(n*y.price)} ج.م</span></div>`;
    $("#dbody").parentElement.scrollTo?.(0,0)};
  $("#back").onclick=()=>go(0);
  $("#next").onclick=async()=>{
    if(busy)return;
    if(step===0)return go(1);
    const btn=$("#next"),lab=btn.textContent;
    if(step===1){
      const name=$("#d-name").value.trim(),ph=$("#d-phone").value.replace(/\s|-/g,"");
      if(name.length<2)return err("اكتب اسمك.");if(!/^(\+?20|0)?1[0125]\d{8}$/.test(ph))return err("رقم الموبايل غير صحيح.");
      busy=true;btn.disabled=true;btn.textContent="جاري الحجز...";
      try{bk=await API.createBooking({yacht_id:y.id,date,seats:n,name,phone:ph});$("#bcode").textContent=bk.code;$("#bamt").textContent=fmt(bk.total)+" ج.م";go(2)}
      catch(e){err(e.message);if(e.code==="FULL"||e.code==="PAST"){setTimeout(()=>{dlg.close();render()},1800)}}
      busy=false;btn.disabled=false;if(step===1)btn.textContent=lab;return}
    if(step===2){
      const f=$("#d-file").files[0];if(!f)return err("ارفع صورة التحويل الأول.");
      busy=true;btn.disabled=true;btn.textContent="جاري الرفع...";
      try{await API.attachProof(bk.id,bk.code,f);$("#dcode").textContent=bk.code;$("#done-t").textContent=`${fmt(n)} أفراد على ${y.name}، ${dateAr(date)} الساعة ${y.time}. المبلغ ${fmt(bk.total)} ج.م. المالك هيراجع التحويل ويأكد لك على واتساب.`;
        $("#d-wa").href=`https://wa.me/${whatsapp}?text=${encodeURIComponent(`مرحبا، حجزي كود ${bk.code} على "${y.name}" - ${dateAr(date)} ${y.time} - ${n} أفراد - ${bk.total} ج.م. حولت المبلغ على InstaPay.`)}`;go(3)}
      catch(e){err(e.message||"تعذر الرفع، حاول تاني.")}
      busy=false;btn.disabled=false;if(step===2)btn.textContent=lab;
    }
  };
  dlg.showModal();
}

/* hero + scroll effects */
const hv=$("#hv"),sv=$("#sv");const saver=navigator.connection&&(navigator.connection.saveData||/2g/.test(navigator.connection.effectiveType||""));const noVid=reduce||saver;if(noVid){hv.removeAttribute("autoplay");hv.pause();hv.removeAttribute("src");$$("source",hv).forEach(s=>s.remove());hv.load()}
const topEl=$("#top"),prog=$("#prog"),story=$("#story"),scenes=$$(".scene"),dots=$$(".dots i");
let ticking=false,lastScene=0,inView=false;
function show(s){lastScene=s;scenes.forEach((e,i)=>e.classList.toggle('on',i===s));dots.forEach((e,i)=>e.classList.toggle('on',i===s))}
dots.forEach((d,i)=>d.onclick=()=>show(i));
setInterval(()=>{if(inView&&!reduce)show((lastScene+1)%scenes.length)},3200);
function onScroll(){
  const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  prog.style.width=(y/h*100)+"%";topEl.classList.toggle("solid",y>60);
  if(y<innerHeight*1.2){hv.style.transform=`scale(${1+y/innerHeight*.15}) translateY(${y*.15}px)`;$(".hero-in").style.transform=`translateY(${y*.25}px)`;$(".hero-in").style.opacity=Math.max(0,1-y/(innerHeight*.9))}
  const r=story.getBoundingClientRect(),vis=r.top<innerHeight&&r.bottom>0;
  if(vis){const p=Math.min(1,Math.max(0,(innerHeight-r.top)/(innerHeight+r.height)));sv.style.transform=`scale(${1.05+p*.12})`;if(sv.paused&&!noVid)sv.play().catch(()=>{})}else if(!sv.paused)sv.pause();
  inView=vis;
  ticking=false;
}
addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});onScroll();
/* counters */
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);const n=+e.target.dataset.n;if(reduce){e.target.textContent=fmt(n);return}let s=null;const go=ts=>{s??=ts;const p=Math.min((ts-s)/1800,1);e.target.textContent=fmt(Math.round(n*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(go)};requestAnimationFrame(go)}),{threshold:.6});
$$("[data-n]").forEach(el=>cio.observe(el));

(async()=>{try{const t=await API.getTrips(today);if(t.length&&t.every(y=>departed(y,today)||y.seats_left<=0)){const d=new Date();d.setDate(d.getDate()+1);pick(ymd(d))}else render()}catch(e){render()}watch()})();
