const A=API.admin,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const fmt=n=>(+n).toLocaleString("ar-EG"),ymd=API.util.ymd,today=ymd(new Date());
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateAr=v=>new Date(v+"T12:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});
const ST={pending:"قيد المراجعة",paid:"مؤكد",rejected:"مرفوض",cancelled:"ملغي"};
const CFG=window.MAWJ_CONFIG;let bookings=[],yachts=[],SET={},fdate=today,fstat="pending";
const toast=m=>{const t=document.createElement("div");t.className="toast";t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),2400)};
const holdMs=(CFG.holdHours||2)*3600e3;
const holding=b=>b.status==="paid"||(b.status==="pending"&&(b.proof_path||Date.now()-new Date(b.created_at)<holdMs));
function brand(){$$("[data-brand]").forEach(e=>e.textContent=SET.company||"موج")}
function show(){const on=!!A.user;$("#login").hidden=on;$("#app").hidden=!on;$("#lnote").hidden=API.mode!=="local";if(on)load();else API.getSettings().then(s=>{SET=s;brand()})}
$("#lgo").onclick=async()=>{$("#lerr").textContent="";try{await A.login($("#em").value.trim(),$("#pw").value);show()}catch(e){$("#lerr").textContent=e.message}};
$("#pw").onkeydown=e=>{if(e.key==="Enter")$("#lgo").click()};
$("#out").onclick=()=>{A.logout();show()};
const authFail=e=>{if(e.code==="AUTH"){show();return true}toast(e.message||"حصل خطأ");return false};
$("#dock").onclick=e=>{const b=e.target.closest("button");if(b)tab(+b.dataset.t)};$("#gos").onclick=()=>tab(3);
function tab(n){[1,2,3].forEach(i=>{$("#v"+i).hidden=n!==i});$$("#dock button").forEach(b=>b.classList.toggle("on",+b.dataset.t===n));scrollTo({top:0,behavior:"smooth"})}
async function load(keepY){try{[bookings,yachts,SET]=await Promise.all([A.listBookings(),A.listYachts(),API.getSettings()])}catch(e){authFail(e);return}brand();drawK();drawB();if(!keepY)drawY();drawS()}
/* top numbers */
function drawK(){
  const pend=bookings.filter(b=>b.status==="pending"&&b.proof_path).length;
  const seats=bookings.filter(b=>b.trip_date===today&&holding(b)).reduce((s,b)=>s+b.seats,0);
  const rev=bookings.filter(b=>b.trip_date===today&&b.status==="paid").reduce((s,b)=>s+b.total,0);
  $("#kpis").innerHTML=`<div class="kpi"><b>${fmt(pend)}</b><span>تحويلات تنتظر مراجعتك</span></div><div class="kpi"><b>${fmt(seats)}</b><span>أماكن محجوزة النهارده</span></div><div class="kpi"><b>${fmt(rev)}</b><span>إيراد مؤكد النهارده (ج.م)</span></div>`;
  const bd=$("#bdg");bd.hidden=!pend;bd.textContent=fmt(pend);
  $("#warn").hidden=!API.util.isPlaceholder(SET);
}
/* bookings */
$("#fd").value=today;$("#fd").onchange=()=>{fdate=$("#fd").value;drawB()};$("#fall").onclick=()=>{fdate="";$("#fd").value="";drawB()};
$("#fs").innerHTML=[["pending","قيد المراجعة"],["paid","مؤكدة"],["rejected","مرفوضة"],["cancelled","ملغية"],["","الكل"]].map(([k,l])=>`<button data-s="${k}" class="${k===fstat?"on":""}">${l}</button>`).join("");
$("#fs").onclick=e=>{const b=e.target.closest("button");if(!b)return;fstat=b.dataset.s;$$("#fs button").forEach(x=>x.classList.toggle("on",x===b));drawB()};
function drawB(){
  const sd=fdate||today;$("#sumrow").hidden=!fdate;
  $("#sumrow").innerHTML=yachts.filter(y=>y.active!==false).map(y=>{const bs=bookings.filter(b=>b.yacht_id===y.id&&b.trip_date===sd);
    const paid=bs.filter(b=>b.status==="paid").reduce((s,b)=>s+b.seats,0),pend=bs.filter(b=>b.status==="pending"&&holding(b)).reduce((s,b)=>s+b.seats,0),rev=bs.filter(b=>b.status==="paid").reduce((s,b)=>s+b.total,0);
    return `<div class="sm1"><em>${esc(y.name)} - ${esc(y.time)}</em><b>${fmt(paid+pend)} / ${fmt(y.capacity)}</b><span>متبقي ${fmt(Math.max(0,y.capacity-paid-pend))} - مؤكد ${fmt(rev)} ج.م</span><i><u style="width:${Math.min(100,(paid+pend)/y.capacity*100)}%"></u></i></div>`}).join("");
  const list=bookings.filter(b=>(!fdate||b.trip_date===fdate)&&(!fstat||b.status===fstat));
  $("#bks").innerHTML=list.length?list.map(b=>{const wa=`https://wa.me/2${b.phone}?text=${encodeURIComponent(`أهلا ${b.name}، تم تأكيد حجزك كود ${b.code} على "${b.yachts?.name||""}" ${dateAr(b.trip_date)} الساعة ${b.yachts?.time||""}، ${b.seats} أفراد. نشوفك على الميناء.`)}`;
    return `<article class="bk ${b.status}"><div class="t"><b>${esc(b.code)}</b><span class="st ${b.status}">${ST[b.status]}</span></div>
    <div class="m">${esc(b.name)} - <a href="tel:${esc(b.phone)}">${esc(b.phone)}</a><br>${esc(b.yachts?.name)} - ${dateAr(b.trip_date)} ${esc(b.yachts?.time)}</div>
    <div class="r"><span>${fmt(b.seats)} أفراد</span><span>${fmt(b.total)} ج.م</span></div>
    <div class="acts">${b.proof_path?`<button class="btn ghost sm" data-a="proof" data-id="${b.id}">صورة التحويل</button>`:`<span class="hint">لم يرفع تحويل بعد</span>`}
    ${b.status==="pending"?`<button class="btn ok sm" data-a="paid" data-id="${b.id}">تأكيد الدفع</button><button class="btn red sm" data-a="rejected" data-id="${b.id}">رفض</button>`:""}
    ${b.status==="paid"?`<a class="btn ok sm" href="${wa}" target="_blank" rel="noopener">رسالة تأكيد واتساب</a><button class="btn ghost sm" data-a="cancelled" data-id="${b.id}">إلغاء</button>`:""}
    ${b.status==="rejected"||b.status==="cancelled"?`<button class="btn ghost sm" data-a="pending" data-id="${b.id}">رجوع لقيد المراجعة</button>`:""}</div></article>`}).join(""):`<div class="empty">مفيش حجوزات هنا</div>`;
}
$("#bks").onclick=async e=>{const b=e.target.closest("button[data-a]");if(!b)return;const id=b.dataset.id,a=b.dataset.a;
  if(a==="proof"){try{const bk=bookings.find(x=>x.id===id),u=await A.proofUrl(bk.proof_path);$("#lb img").src=u;$("#lb").hidden=false}catch(er){authFail(er)}return}
  if(a==="rejected"&&!confirm("رفض الحجز؟ الأماكن هترجع متاحة."))return;
  if(a==="cancelled"&&!confirm("إلغاء الحجز المؤكد؟ الأماكن هترجع متاحة."))return;
  b.disabled=true;try{await A.setStatus(id,a);toast("تم");await load()}catch(er){if(!authFail(er))b.disabled=false}};
$("#lb").onclick=()=>$("#lb").hidden=true;
/* yachts: photo = your own upload or one of the bundled photos */
const IMGS=[["media/b3.webp","يخت أبيض"],["media/b6.webp","مركب شراعي"],["media/b1.webp","قارب سريع"],["media/b4.webp","مارينا"],["media/b5.webp","يخت رمادي"]];
const upIc=`<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>`;
function yform(y){const img=y.img||IMGS[0][0],mine=!IMGS.some(([v])=>v===img);
 return `<div class="yc ${y.active===false?"off":""}" data-id="${y.id||""}" data-img="${esc(img)}">
 <div class="yph"><img src="${esc(img)}" alt=""><div class="up"><label class="ubtn"><input type="file" accept="image/*" data-a="file">${upIc}<span>ارفع صورة اليخت</span></label></div></div>
 <div class="yb"><p class="gl">أو اختار من الصور الجاهزة</p><div class="gal">${IMGS.map(([v,l])=>`<button type="button" data-a="pick" data-v="${v}" class="${v===img?"on":""}" aria-label="${l}"><img src="${v}" alt="${l}" loading="lazy"></button>`).join("")}</div>
 <div class="fg">
 <label class="w">الاسم<input data-k="name" value="${esc(y.name)}"></label>
 <label>الموعد<input data-k="time" type="time" value="${esc(y.time||"10:00")}"></label><label>المدة (ساعات)<input data-k="hours" type="number" min="1" value="${y.hours||3}"></label>
 <label>السعة (فرد)<input data-k="capacity" type="number" min="1" value="${y.capacity||20}"></label><label>سعر الفرد (ج.م)<input data-k="price" type="number" min="0" value="${y.price??60}"></label>
 <label class="w">النوع<input data-k="type" value="${esc(y.type||"يخت")}"></label>
 <label class="w">خط السير<input data-k="stops" value="${esc(y.stops)}"></label></div>
 <div class="acts"><button class="btn sm" data-a="save">حفظ</button>${y.id?`<button class="btn ghost sm" data-a="toggle">${y.active===false?"تفعيل":"إيقاف"}</button>`:""}</div></div></div>`}
function drawY(){$("#ys").innerHTML=yachts.map(yform).join("")}
$("#addy").onclick=()=>{$("#ys").insertAdjacentHTML("beforeend",yform({}));$("#ys").lastElementChild.scrollIntoView({behavior:"smooth"})};
function setImg(box,v){box.dataset.img=v;$("img",$(".yph",box)).src=v;$$("[data-a=pick]",box).forEach(b=>b.classList.toggle("on",b.dataset.v===v))}
$("#ys").onchange=async e=>{const f=e.target;if(f.dataset.a!=="file"||!f.files[0])return;const box=f.closest(".yc"),lab=$(".ubtn span",box);lab.textContent="جاري الرفع...";
  try{setImg(box,await A.uploadYachtImage(f.files[0]));lab.textContent="تم. اضغط حفظ";toast("الصورة جاهزة، اضغط حفظ")}catch(er){lab.textContent="ارفع صورة اليخت";authFail(er)}f.value=""};
$("#ys").onclick=async e=>{const b=e.target.closest("button[data-a]");if(!b)return;const box=b.closest(".yc");
  if(b.dataset.a==="pick"){setImg(box,b.dataset.v);return}
  const id=box.dataset.id,y={};$$("[data-k]",box).forEach(i=>y[i.dataset.k]=i.value);
  const old=yachts.find(x=>x.id===id)||{};if(b.dataset.a==="toggle")y.active=old.active===false;else y.active=old.active!==false;
  if(!y.name.trim()||!(+y.capacity>0)||!(+y.price>=0)||!y.time){toast("راجع البيانات");return}
  y.img=box.dataset.img;y.pos=old.img===y.img&&old.pos?old.pos:"50% 50%";
  if(id)y.id=id;if(old.feat)y.feat=old.feat;if(old.about)y.about=old.about;if(old.sort!=null)y.sort=old.sort;
  b.disabled=true;try{await A.saveYacht(y);toast("تم الحفظ");await load(!!id&&b.dataset.a==="save")}catch(er){if(!authFail(er))b.disabled=false}};
/* company settings */
const sf=$("#setf");
function drawS(){$$("[data-s]",sf).forEach(i=>i.value=SET[i.dataset.s]||"");prevS()}
function prevS(){$$("[data-s]",sf).forEach(i=>{const p=$(`[data-p=${i.dataset.s}]`,sf);if(p)p.textContent=i.value||"-"})}
sf.oninput=prevS;
sf.onsubmit=async e=>{e.preventDefault();const v={};$$("[data-s]",sf).forEach(i=>v[i.dataset.s]=i.value);
  if(!v.company.trim()||!v.whatsapp.trim()||!v.ip_handle.trim()||!v.ip_phone.trim()||!v.ip_name.trim()){toast("كمّل كل الخانات");return}
  if(!/^(\+?20|0)?1[0125]\d{8}$/.test(v.whatsapp.replace(/[\s-]/g,""))){toast("رقم الواتساب غير صحيح");return}
  const b=$("button[type=submit]",sf);b.disabled=true;try{await A.saveSettings(v);toast("تم الحفظ، الموقع اتحدّث");await load()}catch(er){authFail(er)}b.disabled=false};
show();
