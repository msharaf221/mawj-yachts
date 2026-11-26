const {yachts,whatsapp}=window.MAWJ;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const fmt=n=>n.toLocaleString("ar-EG");
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const today=ymd(new Date());
const dateAr=v=>new Date(v+"T12:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});
let dateSel=today,guestsF=Math.max(1,+$("#f-guests").value||1);
$("#f-date").min=today;$("#f-date").value=today;
$("#wa").href=`https://wa.me/${whatsapp}`;
$("#minp").dataset.n=Math.min(...yachts.map(y=>y.price));

/* seats: demo bookings seeded by date + yacht (replace with real data later) */
function booked(y,date){let h=0;for(const c of date+y.id)h=(h*31+c.charCodeAt(0))>>>0;return Math.min(y.capacity,Math.floor(y.capacity*(.15+(h%75)/100)))}
function departed(y,date){if(date!==today)return date<today;const [hh,mm]=y.time.split(":").map(Number),n=new Date();return n.getHours()*60+n.getMinutes()>=hh*60+mm}
const left=(y,date)=>y.capacity-booked(y,date);

/* date strip */
const chips=$("#chips");
for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()+i);const v=ymd(d);const b=document.createElement("button");b.className="chip"+(i?"":" on");b.dataset.d=v;b.innerHTML=`<small>${i?d.toLocaleDateString("ar-EG",{weekday:"short"}):"النهارده"}</small><b>${fmt(d.getDate())}</b>`;b.onclick=()=>pick(v);chips.append(b)}
function pick(v){dateSel=v;$$(".chip",chips).forEach(x=>x.classList.toggle("on",x.dataset.d===v));$("#f-date").value=v;render()}

/* trips */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
const watch=()=>$$(".reveal:not([data-w])").forEach((el,i)=>{el.dataset.w=1;el.style.transitionDelay=(i%3)*90+"ms";io.observe(el)});
function render(){
  const list=yachts.filter(y=>left(y,dateSel)>=guestsF||departed(y,dateSel)).sort((a,b)=>a.time.localeCompare(b.time));
  $("#empty").hidden=list.length>0;
  $("#grid").innerHTML=list.map(y=>{const l=left(y,dateSel),gone=departed(y,dateSel),full=l<=0,off=gone||full,pct=Math.round((y.capacity-l)/y.capacity*100),low=l<=8&&!off;
  return `<button class="card reveal" data-id="${y.id}" ${off?"disabled":""}><div class="ph"><img src="${y.img}" alt="${y.name}" loading="lazy" style="object-position:${y.pos}"><span class="tag">${y.type}</span><span class="time">${y.time}</span><span class="pr">${fmt(y.price)} ج.م <small>/ للفرد</small></span></div><div class="cb"><h3>${y.name}</h3><div class="muted">${y.stops}</div><div class="meta"><span>${fmt(y.hours)} ساعات</span><span>سعة ${fmt(y.capacity)} فرد</span></div><div class="seats"><i style="width:${pct}%" class="${low?"low":""}"></i></div><div class="sl ${low?"low":""}">${gone?"الرحلة انتهت":full?"مكتملة":`متبقي ${fmt(l)} من ${fmt(y.capacity)}`}</div><span class="more">${off?"غير متاحة":"احجز مكانك"}</span></div></button>`}).join("");
  watch();
}
$("#search").onsubmit=e=>{e.preventDefault();guestsF=Math.max(1,+$("#f-guests").value||1);const v=$("#f-date").value;if(v&&v>=today){const k=$$(".chip",chips).find(c=>c.dataset.d===v);if(k)pick(v);else{dateSel=v;$$(".chip",chips).forEach(x=>x.classList.remove("on"));render()}}else render();$("#fleet").scrollIntoView()};
$("#grid").onclick=e=>{const c=e.target.closest(".card");if(c&&!c.disabled)openTrip(yachts.find(y=>y.id===c.dataset.id))};
$("#grid").addEventListener("pointermove",e=>{if(reduce||e.pointerType!=="mouse")return;const c=e.target.closest(".card");if(!c||c.disabled)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`perspective(900px) rotateY(${x*6}deg) rotateX(${-y*6}deg) translateY(-6px)`});
$("#grid").addEventListener("pointerout",e=>{const c=e.target.closest(".card");if(c)c.style.transform=""});

/* booking flow: seats x price per person */
const dlg=$("#dlg");$("#close").onclick=()=>dlg.close();
dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
function openTrip(y){
  const date=dateSel,l=left(y,date);let n=Math.min(Math.max(guestsF,1),l),step=0;
  $("#dbody").innerHTML=`<div class="dh"><img src="${y.img}" alt="" style="object-position:${y.pos}"></div>
  <div class="dp"><h2>${y.name}</h2><div class="muted">${y.type} - ${dateAr(date)} - الساعة ${y.time} - ${fmt(y.hours)} ساعات</div>
  <div class="bar"><i class="on"></i><i></i></div>
  <div class="pane on" data-p="0"><p class="muted" style="margin-top:0">${y.about}</p><div class="feat">${y.feat.map(f=>`<span>${f}</span>`).join("")}</div>
    <div class="ctr"><div><b>عدد الأفراد</b><small>متبقي ${fmt(l)} مكان</small></div><div class="stp"><button type="button" id="mi" aria-label="أقل">−</button><output id="n">${fmt(n)}</output><button type="button" id="pl" aria-label="أكتر">+</button></div></div>
    <div class="sum"><div><span>سعر الفرد</span><span>${fmt(y.price)} ج.م</span></div><div class="t"><span>الإجمالي</span><span id="tot"></span></div></div></div>
  <div class="pane" data-p="1"><div class="row"><label>الاسم<input id="d-name" autocomplete="name"></label><label>رقم الموبايل<input id="d-phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></label></div><div class="err" id="e1"></div><div class="sum" id="sum"></div><p class="note">ده طلب حجز وليس تأكيدا. مالك اليخت بيأكد المكان وطريقة الدفع على واتساب.</p></div>
  <div class="nav"><button class="btn ghost" id="back" hidden>رجوع</button><button class="btn" id="next">التالي</button></div></div>`;
  const upd=()=>{$("#n").textContent=fmt(n);$("#tot").textContent=`${fmt(n)} × ${fmt(y.price)} = ${fmt(n*y.price)} ج.م`;$("#mi").disabled=n<=1;$("#pl").disabled=n>=l};
  $("#mi").onclick=()=>{if(n>1){n--;upd()}};$("#pl").onclick=()=>{if(n<l){n++;upd()}};upd();
  const go=k=>{step=k;$$(".pane").forEach(p=>p.classList.toggle("on",+p.dataset.p===k));$$(".bar i").forEach((i,j)=>i.classList.toggle("on",j<=k));$("#back").hidden=k===0;$("#e1").textContent="";$("#next").textContent=k===1?"ابعت الطلب على واتساب":"التالي";if(k===1)$("#sum").innerHTML=`<div><span>اليخت</span><span>${y.name}</span></div><div><span>الموعد</span><span>${dateAr(date)} - ${y.time}</span></div><div><span>الأفراد</span><span>${fmt(n)}</span></div><div class="t"><span>الإجمالي</span><span>${fmt(n*y.price)} ج.م</span></div>`};
  $("#back").onclick=()=>go(0);
  $("#next").onclick=()=>{
    if(step===0)return go(1);
    const name=$("#d-name").value.trim(),ph=$("#d-phone").value.replace(/\s|-/g,"");let m="";
    if(name.length<2)m="اكتب اسمك.";else if(!/^(\+?20|0)?1[0125]\d{8}$/.test(ph))m="رقم الموبايل غير صحيح.";
    $("#e1").textContent=m;if(m)return;
    const msg=`مرحبا، عايز أحجز في رحلة "${y.name}" - مرسى مطروح.\nالتاريخ: ${dateAr(date)}\nالموعد: ${y.time}\nعدد الأفراد: ${n}\nسعر الفرد: ${y.price} ج.م\nالإجمالي: ${n*y.price} ج.م\nالاسم: ${name}\nالموبايل: ${ph}`;
    window.__lastWA=`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`;
    if(!window.__noOpen)window.open(window.__lastWA,"_blank","noopener");
    $("#dbody").querySelector(".dp").innerHTML=`<h2>وصل طلبك</h2><p class="muted">${fmt(n)} أفراد على ${y.name}، ${dateAr(date)} الساعة ${y.time}. الإجمالي ${fmt(n*y.price)} ج.م. كمّل على واتساب وهيأكدلك المالك. لو الصفحة ما اتفتحتش اضغط الزر.</p><a class="btn" style="display:block" target="_blank" rel="noopener" href="${window.__lastWA}">افتح واتساب</a>`;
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
if(yachts.every(y=>departed(y,today)||left(y,today)<=0)){const t=new Date();t.setDate(t.getDate()+1);pick(ymd(t))}else render();watch();
