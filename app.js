const {boats,cities,whatsapp}=window.MAWJ;
const $=s=>document.querySelector(s),fmt=n=>n.toLocaleString("ar-EG");
let cityF="",guestsF=1;
const city=$("#f-city");cities.forEach(c=>city.add(new Option(c,c)));
$("#f-date").min=new Date().toISOString().slice(0,10);
const chips=$("#chips");
["الكل",...new Set(boats.map(b=>b.type))].forEach((t,i)=>{const b=document.createElement("button");b.className="chip"+(i?"":" on");b.textContent=t;b.onclick=()=>{chips.querySelectorAll(".chip").forEach(x=>x.classList.remove("on"));b.classList.add("on");typeF=i?t:"";render()};chips.append(b)});
let typeF="";
function art(b){return `<div class="art" style="background:linear-gradient(180deg,hsl(${b.hue},60%,82%),hsl(${b.hue},65%,38%))"><svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMax slice"><path d="M150 38v62M150 38l46 56h-46M150 50l-32 44h32" fill="#fff" opacity=".92"/><path d="M96 104h116l-14 22H112z" fill="#0e1a1f"/><path d="M0 130c25-10 50-10 75 0s50 10 75 0 50-10 75 0 50 10 75 0v40H0z" fill="#fff" opacity=".22"/><path d="M0 146c25-10 50-10 75 0s50 10 75 0 50-10 75 0 50 10 75 0v24H0z" fill="#0e1a1f" opacity=".25"/></svg><span class="tag">${b.type}</span></div>`}
function render(){
  const list=boats.filter(b=>(!cityF||b.city===cityF)&&(!typeF||b.type===typeF)&&b.guests>=guestsF);
  $("#empty").hidden=list.length>0;
  $("#grid").innerHTML=list.map(b=>`<article class="card" data-id="${b.id}">${art(b)}<div class="cb"><h3>${b.name}</h3><div class="muted">${b.city}</div><div class="meta"><span>${b.guests} أفراد</span><span>${b.length} متر</span><span>${b.cabins} كابينة</span></div><div class="price">${fmt(b.hour)} ج.م <small>/ ساعة</small></div></div></article>`).join("");
}
$("#search").onsubmit=e=>{e.preventDefault();cityF=city.value;guestsF=+$("#f-guests").value||1;render();$("#fleet").scrollIntoView()};
$("#grid").onclick=e=>{const c=e.target.closest(".card");if(c)open(boats.find(b=>b.id===c.dataset.id))};
function open(b){
  $("#dbody").innerHTML=`<div class="dp">${art(b)}<h2 style="margin:0">${b.name}</h2><div class="muted">${b.type} - ${b.city}</div><div class="feat">${b.feat.map(f=>`<span>${f}</span>`).join("")}</div>
  <div class="row"><label>التاريخ<input type="date" id="d-date" value="${$("#f-date").value}" min="${$("#f-date").min}"></label>
  <label>المدة<select id="d-dur"><option value="h:3">3 ساعات</option><option value="h:4" selected>4 ساعات</option><option value="h:6">6 ساعات</option><option value="d:1">يوم كامل</option></select></label>
  <label>الأفراد<input type="number" id="d-g" min="1" max="${b.guests}" value="${Math.min(guestsF,b.guests)}"></label></div>
  <div class="row" style="margin-top:10px"><label>اسمك<input id="d-name"></label></div>
  <div class="total"><span>الإجمالي</span><span id="d-total"></span></div>
  <a class="btn" id="d-send" href="#" target="_blank" rel="noopener">ابعت الطلب على واتساب</a>
  <p class="muted" style="font-size:12px">الطلب مش حجز مؤكد. المالك بيأكد التوفر ويبعت تفاصيل العربون.</p></div>`;
  const calc=()=>{const [k,n]=$("#d-dur").value.split(":");const t=k==="d"?b.day:b.hour*+n;const dur=$("#d-dur").selectedOptions[0].text;$("#d-total").textContent=fmt(t)+" ج.م";
    const msg=`مرحبا، عايز أحجز "${b.name}" (${b.city}).\nالتاريخ: ${$("#d-date").value||"لسه"}\nالمدة: ${dur}\nالأفراد: ${$("#d-g").value}\nالسعر التقريبي: ${fmt(t)} ج.م\nالاسم: ${$("#d-name").value||"-"}`;
    $("#d-send").href=`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`};
  $("#dbody").oninput=calc;calc();$("#dlg").showModal();
}
render();
