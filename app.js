const {boats,cities,addons,whatsapp}=window.MAWJ;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const fmt=n=>n.toLocaleString("ar-EG");
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
let cityF="",typeF="",guestsF=1;
const today=new Date().toISOString().slice(0,10);
const city=$("#f-city");cities.forEach(c=>city.add(new Option(c,c)));
$("#f-date").min=today;
$("#wa").href=`https://wa.me/${whatsapp}`;

/* chips */
const chips=$("#chips");
["الكل",...new Set(boats.map(b=>b.type))].forEach((t,i)=>{const b=document.createElement("button");b.className="chip"+(i?"":" on");b.textContent=t;b.onclick=()=>{$$(".chip",chips).forEach(x=>x.classList.remove("on"));b.classList.add("on");typeF=i?t:"";render()};chips.append(b)});

/* fleet */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
const watch=()=>$$(".reveal:not([data-w])").forEach((el,i)=>{el.dataset.w=1;el.style.transitionDelay=(i%3)*90+"ms";io.observe(el)});
function render(){
  const list=boats.filter(b=>(!cityF||b.city===cityF)&&(!typeF||b.type===typeF)&&b.guests>=guestsF);
  $("#empty").hidden=list.length>0;
  $("#grid").innerHTML=list.map(b=>`<button class="card reveal" data-id="${b.id}"><div class="ph"><img src="${b.img}" alt="${b.name}" loading="lazy" style="object-position:${b.pos}"><span class="tag">${b.type}</span><span class="pr">${fmt(b.hour)} ج.م <small>/ ساعة</small></span></div><div class="cb"><h3>${b.name}</h3><div class="muted">${b.city}</div><div class="meta"><span>${fmt(b.guests)} أفراد</span><span>${fmt(b.length)} متر</span><span>${fmt(b.cabins)} كابينة</span></div><span class="more">احجز الآن</span></div></button>`).join("");
  watch();
}
$("#search").onsubmit=e=>{e.preventDefault();cityF=city.value;guestsF=+$("#f-guests").value||1;render();$("#fleet").scrollIntoView()};
$("#grid").onclick=e=>{const c=e.target.closest(".card");if(c)openBoat(boats.find(b=>b.id===c.dataset.id))};
$("#grid").addEventListener("pointermove",e=>{if(reduce)return;const c=e.target.closest(".card");if(!c)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`perspective(900px) rotateY(${x*6}deg) rotateX(${-y*6}deg) translateY(-6px)`});
$("#grid").addEventListener("pointerout",e=>{const c=e.target.closest(".card");if(c)c.style.transform=""});

/* booking flow */
const dlg=$("#dlg");$("#close").onclick=()=>dlg.close();
dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
const durs=[["h:3","3 ساعات"],["h:4","4 ساعات"],["h:6","6 ساعات"],["d:1","يوم كامل (10 ساعات)"]];
function openBoat(b){
  const st={step:0};
  $("#dbody").innerHTML=`<div class="dh"><img src="${b.img}" alt="" style="object-position:${b.pos}"></div>
  <div class="dp"><h2>${b.name}</h2><div class="muted">${b.type} - ${b.city} - حتى ${fmt(b.guests)} أفراد</div>
  <div class="bar"><i class="on"></i><i></i><i></i></div>
  <div class="pane on" data-p="0"><p class="muted" style="margin-top:0">${b.about}</p><div class="feat">${b.feat.map(f=>`<span>${f}</span>`).join("")}</div>
    <div class="row"><label>التاريخ<input type="date" id="d-date" min="${today}" value="${$("#f-date").value}"></label><label>المدة<select id="d-dur">${durs.map((d,i)=>`<option value="${d[0]}" ${i==1?"selected":""}>${d[1]}</option>`).join("")}</select></label><label>عدد الأفراد<input type="number" id="d-g" min="1" max="${b.guests}" value="${Math.min(guestsF,b.guests)}"></label></div>
    <div class="err" id="e0"></div></div>
  <div class="pane" data-p="1"><p class="muted" style="margin-top:0">إضافات اختيارية بتتحسب على السعر.</p>${addons.map(a=>`<label class="ad"><span>${a.name}</span><b>+${fmt(a.price)} ج.م</b><input type="checkbox" value="${a.id}"></label>`).join("")}</div>
  <div class="pane" data-p="2"><div class="row"><label>الاسم<input id="d-name" autocomplete="name"></label><label>رقم الموبايل<input id="d-phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></label></div><div class="err" id="e2"></div><div class="sum" id="sum"></div><p class="note">ده طلب حجز وليس تأكيدا. المالك بيأكد التوفر ويرسل تفاصيل العربون على واتساب.</p></div>
  <div class="nav"><button class="btn ghost" id="back" hidden>رجوع</button><button class="btn" id="next">التالي</button></div></div>`;
  const go=n=>{st.step=n;$$(".pane").forEach(p=>p.classList.toggle("on",+p.dataset.p===n));$$(".bar i").forEach((i,k)=>i.classList.toggle("on",k<=n));$("#back").hidden=n===0;$$(".err").forEach(e=>e.textContent="");$("#next").textContent=n===2?"ابعت الطلب على واتساب":"التالي";if(n===2)summary()};
  const calc=()=>{const [k,n]=$("#d-dur").value.split(":");const base=k==="d"?b.day:b.hour*+n;const ex=$$(".ad input:checked").map(c=>addons.find(a=>a.id===c.value));return{base,ex,total:base+ex.reduce((s,a)=>s+a.price,0),dur:$("#d-dur").selectedOptions[0].text}};
  const dateAr=v=>new Date(v+"T12:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});
  function summary(){const c=calc();$("#sum").innerHTML=`<div><span>المركب</span><span>${b.name} (${b.city})</span></div><div><span>التاريخ</span><span>${dateAr($("#d-date").value)}</span></div><div><span>المدة</span><span>${c.dur}</span></div><div><span>الأفراد</span><span>${fmt(+$("#d-g").value)}</span></div><div><span>الرحلة</span><span>${fmt(c.base)} ج.م</span></div>${c.ex.map(a=>`<div><span>${a.name}</span><span>${fmt(a.price)} ج.م</span></div>`).join("")}<div class="t"><span>الإجمالي</span><span>${fmt(c.total)} ج.م</span></div>`}
  $("#back").onclick=()=>go(st.step-1);
  $("#next").onclick=()=>{
    if(st.step===0){const d=$("#d-date").value,g=+$("#d-g").value;let m="";if(!d||d<today)m="اختار تاريخ صحيح.";else if(!(g>=1&&g<=b.guests))m=`عدد الأفراد من 1 إلى ${b.guests}.`;$("#e0").textContent=m;if(!m)go(1);return}
    if(st.step===1)return go(2);
    const name=$("#d-name").value.trim(),ph=$("#d-phone").value.replace(/\s|-/g,"");let m="";if(name.length<2)m="اكتب اسمك.";else if(!/^(\+?20|0)?1[0125]\d{8}$/.test(ph))m="رقم الموبايل غير صحيح.";$("#e2").textContent=m;if(m)return;
    const c=calc();const msg=`مرحبا، عايز أحجز "${b.name}" (${b.city}).\nالتاريخ: ${dateAr($("#d-date").value)}\nالمدة: ${c.dur}\nالأفراد: ${$("#d-g").value}\n${c.ex.length?"الإضافات: "+c.ex.map(a=>a.name).join("، ")+"\n":""}الإجمالي التقريبي: ${fmt(c.total)} ج.م\nالاسم: ${name}\nالموبايل: ${ph}`;
    window.__lastWA=`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`;
    if(!window.__noOpen)window.open(window.__lastWA,"_blank","noopener");
    $("#dbody").querySelector(".dp").innerHTML=`<h2>وصل طلبك</h2><p class="muted">كمّل المحادثة على واتساب وهيأكدلك المالك التوفر. لو الصفحة ما اتفتحتش اضغط الزر.</p><a class="btn" style="display:block" target="_blank" rel="noopener" href="${window.__lastWA}">افتح واتساب</a>`;
  };
  dlg.showModal();
}

/* hero + scroll effects */
const hv=$("#hv"),sv=$("#sv");if(reduce){hv.removeAttribute("autoplay");hv.pause()}
const topEl=$("#top"),prog=$("#prog"),story=$("#story"),scenes=$$(".scene"),dots=$$(".dots i");
let ticking=false,lastScene=-1;
function onScroll(){
  const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  prog.style.width=(y/h*100)+"%";topEl.classList.toggle("solid",y>60);
  if(y<innerHeight*1.2){hv.style.transform=`scale(${1+y/innerHeight*.15}) translateY(${y*.15}px)`;$(".hero-in").style.transform=`translateY(${y*.25}px)`;$(".hero-in").style.opacity=Math.max(0,1-y/(innerHeight*.9))}
  const r=story.getBoundingClientRect(),p=Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)));
  if(r.top<innerHeight&&r.bottom>0){sv.style.transform=`scale(${1.05+p*.2})`;if(sv.paused&&!reduce)sv.play().catch(()=>{})}else if(!sv.paused)sv.pause();
  const s=Math.min(scenes.length-1,Math.floor(p*scenes.length));
  if(s!==lastScene){lastScene=s;scenes.forEach((e,i)=>e.classList.toggle("on",i===s));dots.forEach((e,i)=>e.classList.toggle("on",i===s))}
  ticking=false;
}
addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});onScroll();
/* counters */
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);const n=+e.target.dataset.n;if(reduce){e.target.textContent=fmt(n);return}let s=null;const go=ts=>{s??=ts;const p=Math.min((ts-s)/1800,1);e.target.textContent=fmt(Math.round(n*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(go)};requestAnimationFrame(go)}),{threshold:.6});
$$("[data-n]").forEach(el=>cio.observe(el));
render();watch();
