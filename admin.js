const A=API.admin,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const fmt=n=>(+n).toLocaleString("ar-EG"),ymd=API.util.ymd,today=ymd(new Date());
const dateAr=v=>new Date(v+"T12:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});
const ST={pending:"قيد المراجعة",paid:"مؤكد",rejected:"مرفوض",cancelled:"ملغي"};
const CFG=window.MAWJ_CONFIG;let bookings=[],yachts=[],fdate=today,fstat="pending";
const toast=m=>{const t=document.createElement("div");t.className="toast";t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),2200)};
function show(){const on=!!A.user;$("#login").hidden=on;$("#app").hidden=!on;$("#lnote").hidden=API.mode!=="local";if(on)load()}
$("#lgo").onclick=async()=>{$("#lerr").textContent="";try{await A.login($("#em").value.trim(),$("#pw").value);show()}catch(e){$("#lerr").textContent=e.message}};
$("#pw").onkeydown=e=>{if(e.key==="Enter")$("#lgo").click()};
$("#out").onclick=()=>{A.logout();show()};
const authFail=e=>{if(e.code==="AUTH"){show();return true}toast(e.message||"حصل خطأ");return false};
$("#t1").onclick=()=>tab(1);$("#t2").onclick=()=>tab(2);
function tab(n){$("#v1").hidden=n!==1;$("#v2").hidden=n!==2;$("#t1").classList.toggle("on",n===1);$("#t2").classList.toggle("on",n===2)}
async function load(){try{[bookings,yachts]=await Promise.all([A.listBookings(),A.listYachts()])}catch(e){authFail(e);return}drawB();drawY()}
$("#fd").value=today;$("#fd").onchange=()=>{fdate=$("#fd").value;drawB()};$("#fall").onclick=()=>{fdate="";$("#fd").value="";drawB()};
$("#fs").innerHTML=[["pending","قيد المراجعة"],["paid","مؤكدة"],["rejected","مرفوضة"],["","الكل"]].map(([k,l])=>`<button data-s="${k}" class="${k===fstat?"on":""}">${l}</button>`).join("");
$("#fs").onclick=e=>{const b=e.target.closest("button");if(!b)return;fstat=b.dataset.s;$$("#fs button").forEach(x=>x.classList.toggle("on",x===b));drawB()};
function drawB(){
  const holdMs=(CFG.holdHours||2)*3600e3;
  // summary for chosen date (or today)
  const sd=fdate||today;
  $("#sumrow").hidden=!fdate;
  $("#sumrow").innerHTML=yachts.filter(y=>y.active).map(y=>{const bs=bookings.filter(b=>b.yacht_id===y.id&&b.trip_date===sd);
    const paid=bs.filter(b=>b.status==="paid").reduce((s,b)=>s+b.seats,0),pend=bs.filter(b=>b.status==="pending"&&(b.proof_path||Date.now()-new Date(b.created_at)<holdMs)).reduce((s,b)=>s+b.seats,0),rev=bs.filter(b=>b.status==="paid").reduce((s,b)=>s+b.total,0);
    return `<div class="sm1"><span>${y.name} ${y.time}</span><b>${fmt(paid+pend)}/${fmt(y.capacity)}</b><span>متبقي ${fmt(y.capacity-paid-pend)} - مؤكد ${fmt(rev)} ج.م</span><i><u style="width:${Math.min(100,(paid+pend)/y.capacity*100)}%"></u></i></div>`}).join("")||"";
  const list=bookings.filter(b=>(!fdate||b.trip_date===fdate)&&(!fstat||b.status===fstat));
  $("#bks").innerHTML=list.length?list.map(b=>{const wa=`https://wa.me/2${b.phone}?text=${encodeURIComponent(`أهلا ${b.name}، تم تأكيد حجزك كود ${b.code} على "${b.yachts?.name||""}" ${dateAr(b.trip_date)} الساعة ${b.yachts?.time||""}، ${b.seats} أفراد. نشوفك على الميناء.`)}`;
    return `<article class="bk"><div class="t"><b>${b.code}</b><span class="st ${b.status}">${ST[b.status]}</span></div>
    <div class="m">${b.name} - <a href="tel:${b.phone}">${b.phone}</a><br>${b.yachts?.name||""} - ${dateAr(b.trip_date)} ${b.yachts?.time||""}</div>
    <div class="r"><span>${fmt(b.seats)} أفراد</span><span>${fmt(b.total)} ج.م</span></div>
    <div class="acts">${b.proof_path?`<button class="btn ghost sm" data-a="proof" data-id="${b.id}">صورة التحويل</button>`:`<span class="m" style="margin:0;align-self:center">لم يرفع تحويل بعد</span>`}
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
/* yachts */
const IMGS=[["media/b3.jpg","يخت أبيض"],["media/b6.jpg","مركب شراعي"],["media/b1.jpg","قارب سريع"],["media/b4.jpg","مارينا"],["media/b5.jpg","يخت رمادي"]];
function yform(y){return `<div class="yc ${y.active===false?"off":""}" data-id="${y.id||""}"><div class="fg">
 <label class="w">الاسم<input data-k="name" value="${y.name||""}"></label>
 <label>الموعد<input data-k="time" type="time" value="${y.time||"10:00"}"></label><label>المدة (ساعات)<input data-k="hours" type="number" min="1" value="${y.hours||3}"></label>
 <label>السعة (فرد)<input data-k="capacity" type="number" min="1" value="${y.capacity||20}"></label><label>سعر الفرد (ج.م)<input data-k="price" type="number" min="0" value="${y.price??60}"></label>
 <label>النوع<input data-k="type" value="${y.type||"يخت"}"></label><label>الصورة<select data-k="img">${IMGS.map(([v,l])=>`<option value="${v}" ${v===y.img?"selected":""}>${l}</option>`).join("")}</select></label>
 <label class="w">خط السير<input data-k="stops" value="${y.stops||""}"></label></div>
 <div class="acts"><button class="btn sm" data-a="save">حفظ</button>${y.id?`<button class="btn ghost sm" data-a="toggle">${y.active===false?"تفعيل":"إيقاف"}</button>`:""}</div></div>`}
function drawY(){$("#ys").innerHTML=yachts.map(yform).join("")}
$("#addy").onclick=()=>{$("#ys").insertAdjacentHTML("beforeend",yform({}));$("#ys").lastElementChild.scrollIntoView()};
$("#ys").onclick=async e=>{const b=e.target.closest("button[data-a]");if(!b)return;const box=b.closest(".yc"),id=box.dataset.id,y={};
  $$("[data-k]",box).forEach(i=>y[i.dataset.k]=i.value);
  const old=yachts.find(x=>x.id===id)||{};if(b.dataset.a==="toggle")y.active=old.active===false;else y.active=old.active!==false;
  if(!y.name.trim()||!(+y.capacity>0)||!(+y.price>=0)||!y.time){toast("راجع البيانات");return}
  if(id)y.id=id;if(old.feat)y.feat=old.feat;if(old.about)y.about=old.about;if(old.sort!=null)y.sort=old.sort;if(old.pos)y.pos=old.pos;
  b.disabled=true;try{await A.saveYacht(y);toast("تم الحفظ");await load()}catch(er){if(!authFail(er))b.disabled=false}};
show();
