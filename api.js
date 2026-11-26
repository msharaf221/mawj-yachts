/* Data layer. Same interface for Supabase (real) and localStorage (offline demo). */
(function(){
const C=window.MAWJ_CONFIG,seed=window.MAWJ.yachts;
const real=!!(C.supabaseUrl&&C.anonKey);
const U=real?C.supabaseUrl.replace(/\/$/,""):"";
const err=(code,msg)=>{const e=new Error(msg||code);e.code=code;return e};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const phoneOk=p=>/^(\+?20|0)?1[0125]\d{8}$/.test(p);
const normPhone=p=>"0"+p.replace(/\D/g,"").replace(/^20/,"").replace(/^0/,"");
const newCode=()=>{const a="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let s="";for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c=="x"?r:r&3|8).toString(16)});

/* compress screenshot to a small JPEG blob */
async function shrink(file,max=1280,q=.78){
  const bmp=await createImageBitmap(file);const k=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const c=document.createElement("canvas");c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,"image/jpeg",q));
}

/* company settings: defaults come from config.js until the owner saves real ones in the dashboard */
const DEF={company:"موج",whatsapp:C.whatsapp||"",ip_handle:(C.instapay||{}).handle||"",ip_phone:(C.instapay||{}).phone||"",ip_name:(C.instapay||{}).name||""};
const waNum=p=>{let d=String(p||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);if(d.startsWith("0"))d="2"+d;else if(d&&!d.startsWith("20"))d="20"+d;return d};
const cleanSet=s=>({company:(s.company||"").trim()||DEF.company,whatsapp:waNum(s.whatsapp),ip_handle:(s.ip_handle||"").trim(),ip_phone:(s.ip_phone||"").replace(/\s/g,""),ip_name:(s.ip_name||"").trim()});
const isPlaceholder=s=>!s.whatsapp||s.whatsapp==="201000000000"||!s.ip_phone||s.ip_phone==="01000000000";

/* ---------------- Supabase ---------------- */
let session=null;try{session=JSON.parse(localStorage.getItem("mawj_sess")||"null")}catch(e){}
const H=(auth)=>({apikey:C.anonKey,Authorization:"Bearer "+(auth&&session?session.access_token:C.anonKey),"Content-Type":"application/json"});
async function call(path,opt={},auth=false){
  const r=await fetch(U+path,{...opt,headers:{...H(auth),...(opt.headers||{})}});
  if(!r.ok){let b={};try{b=await r.json()}catch(e){}
    const m=(b.message||b.msg||b.error_description||b.error||"").toString();
    if(r.status===401&&auth){session=null;localStorage.removeItem("mawj_sess");throw err("AUTH","انتهت الجلسة")}
    if(/FULL/.test(m))throw err("FULL","الأماكن المتبقية أقل من المطلوب");
    if(/PHONE/.test(m))throw err("PHONE","رقم الموبايل غير صحيح");
    if(/TOOMANY/.test(m))throw err("TOOMANY","عندك حجوزات كتير معلقة. كمّل الدفع أو انتظر شوية");
    if(/PAST/.test(m))throw err("PAST","الرحلة دي فاتت أو التاريخ غير صحيح");
    throw err("HTTP",m||("HTTP "+r.status))}
  const t=await r.text();return t?JSON.parse(t):null;
}
const sb={
  mode:"supabase",
  async getTrips(date){return call("/rest/v1/rpc/get_trips",{method:"POST",body:JSON.stringify({p_date:date})})},
  async createBooking(b){const r=await call("/rest/v1/rpc/create_booking",{method:"POST",body:JSON.stringify({p_yacht:b.yacht_id,p_date:b.date,p_seats:b.seats,p_name:b.name,p_phone:normPhone(b.phone)})});return Array.isArray(r)?r[0]:r},
  async getSettings(){try{const r=await call("/rest/v1/rpc/get_settings",{method:"POST",body:"{}"});const x=Array.isArray(r)?r[0]:r;return x?{...DEF,...x}:DEF}catch(e){return DEF}},
  async attachProof(id,code,file){
    const blob=await shrink(file),path=`${id}/${Date.now()}.jpg`;
    const r=await fetch(`${U}/storage/v1/object/proofs/${path}`,{method:"POST",headers:{apikey:C.anonKey,Authorization:"Bearer "+C.anonKey,"Content-Type":"image/jpeg"},body:blob});
    if(!r.ok)throw err("UPLOAD","تعذر رفع الصورة");
    await call("/rest/v1/rpc/attach_proof",{method:"POST",body:JSON.stringify({p_id:id,p_code:code,p_path:path})});
  },
  admin:{
    get user(){return session&&session.user?session.user.email:null},
    async login(email,pass){const r=await fetch(`${U}/auth/v1/token?grant_type=password`,{method:"POST",headers:{apikey:C.anonKey,"Content-Type":"application/json"},body:JSON.stringify({email,password:pass})});if(!r.ok)throw err("LOGIN","البريد أو كلمة السر غلط");session=await r.json();localStorage.setItem("mawj_sess",JSON.stringify(session))},
    logout(){session=null;localStorage.removeItem("mawj_sess")},
    async listBookings(){return call("/rest/v1/bookings?select=*,yachts(name,time)&order=created_at.desc&limit=500",{},true)},
    async setStatus(id,status){await call(`/rest/v1/bookings?id=eq.${id}`,{method:"PATCH",body:JSON.stringify({status,updated_at:new Date().toISOString()})},true)},
    async listYachts(){return call("/rest/v1/yachts?select=*&order=sort.asc,created_at.asc",{},true)},
    async saveYacht(y){const body={name:y.name,type:y.type,time:y.time,hours:+y.hours,capacity:+y.capacity,price:+y.price,img:y.img,pos:y.pos||"50% 50%",stops:y.stops||"",about:y.about||"",feat:y.feat||[],active:y.active!==false,sort:+y.sort||0};
      if(y.id)await call(`/rest/v1/yachts?id=eq.${y.id}`,{method:"PATCH",body:JSON.stringify(body)},true);else await call("/rest/v1/yachts",{method:"POST",body:JSON.stringify(body)},true)},
    async saveSettings(x){const v=cleanSet(x);await call("/rest/v1/settings?id=eq.1",{method:"PATCH",body:JSON.stringify({company:v.company,whatsapp:v.whatsapp,ip_handle:v.ip_handle,ip_phone:v.ip_phone,ip_name:v.ip_name,updated_at:new Date().toISOString()})},true)},
    async uploadYachtImage(file){const blob=await shrink(file,1400,.8),name=`${uuid()}.jpg`;
      const r=await fetch(`${U}/storage/v1/object/yachts/${name}`,{method:"POST",headers:{apikey:C.anonKey,Authorization:"Bearer "+(session?session.access_token:C.anonKey),"Content-Type":"image/jpeg"},body:blob});
      if(r.status===401||r.status===403)throw err("AUTH","انتهت الجلسة");if(!r.ok)throw err("UPLOAD","تعذر رفع الصورة");
      return `${U}/storage/v1/object/public/yachts/${name}`},
    async proofUrl(path){const r=await call(`/storage/v1/object/sign/proofs/${path}`,{method:"POST",body:JSON.stringify({expiresIn:600})},true);return U+"/storage/v1"+r.signedURL}
  }
};

/* ---------------- Local demo (this browser only) ---------------- */
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
const yachtsL=()=>{let y=LS.get("mawj_yachts",null);if(!y){y=seed.map((s,i)=>({...s,sort:i,active:true}));LS.set("mawj_yachts",y)}return y};
const holdMs=(C.holdHours||2)*3600e3;
const holds=b=>b.status==="paid"||(b.status==="pending"&&(b.proof||Date.now()-b.created<holdMs));
const taken=(yid,date)=>LS.get("mawj_bookings",[]).filter(b=>b.yacht_id===yid&&b.trip_date===date&&holds(b)).reduce((s,b)=>s+b.seats,0);
const local={
  mode:"local",
  async getTrips(date){return yachtsL().filter(y=>y.active).map(y=>({...y,seats_left:y.capacity-taken(y.id,date)}))},
  async createBooking(b){
    const y=yachtsL().find(x=>x.id===b.yacht_id&&x.active);if(!y)throw err("PAST","اليخت غير متاح");
    if(!phoneOk(b.phone.replace(/\s|-/g,"")))throw err("PHONE","رقم الموبايل غير صحيح");
    const today=ymd(new Date());if(b.date<today)throw err("PAST","التاريخ غير صحيح");
    if(b.date===today){const [h,m]=y.time.split(":").map(Number),n=new Date();if(n.getHours()*60+n.getMinutes()>=h*60+m)throw err("PAST","الرحلة دي فاتت")}
    const ph=normPhone(b.phone),all=LS.get("mawj_bookings",[]);
    if(all.filter(x=>x.phone===ph&&x.status==="pending"&&!x.proof&&Date.now()-x.created<holdMs).length>=5)throw err("TOOMANY");
    if(y.capacity-taken(y.id,b.date)<b.seats)throw err("FULL","الأماكن المتبقية أقل من المطلوب");
    const r={id:uuid(),code:newCode(),yacht_id:y.id,trip_date:b.date,seats:b.seats,name:b.name,phone:ph,total:b.seats*y.price,status:"pending",proof:null,created:Date.now()};
    all.push(r);LS.set("mawj_bookings",all);return{id:r.id,code:r.code,total:r.total}},
  async getSettings(){return{...DEF,...LS.get("mawj_settings",{})}},
  async attachProof(id,code,file){const blob=await shrink(file);const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});
    const all=LS.get("mawj_bookings",[]),b=all.find(x=>x.id===id&&x.code===code&&x.status==="pending");if(!b)throw err("HTTP","الحجز غير موجود");b.proof=data;LS.set("mawj_bookings",all)},
  admin:{
    get user(){return localStorage.getItem("mawj_demo_admin")?"demo@local":null},
    async login(e,p){if(p!=="demo")throw err("LOGIN","كلمة السر غلط (التجريبية: demo)");localStorage.setItem("mawj_demo_admin","1")},
    logout(){localStorage.removeItem("mawj_demo_admin")},
    async listBookings(){const ys=yachtsL();return LS.get("mawj_bookings",[]).slice().reverse().map(b=>{const y=ys.find(x=>x.id===b.yacht_id)||{};return{id:b.id,code:b.code,yacht_id:b.yacht_id,trip_date:b.trip_date,seats:b.seats,name:b.name,phone:b.phone,total:b.total,status:b.status,proof_path:b.proof?"local:"+b.id:null,created_at:new Date(b.created).toISOString(),yachts:{name:y.name,time:y.time}}})},
    async setStatus(id,status){const all=LS.get("mawj_bookings",[]);const b=all.find(x=>x.id===id);if(b){b.status=status;LS.set("mawj_bookings",all)}},
    async listYachts(){return yachtsL()},
    async saveYacht(y){const all=yachtsL();if(y.id){const i=all.findIndex(x=>x.id===y.id);all[i]={...all[i],...y,price:+y.price,capacity:+y.capacity,hours:+y.hours}}else all.push({...y,id:uuid(),price:+y.price,capacity:+y.capacity,hours:+y.hours,pos:"50% 50%",sort:all.length,active:true,feat:y.feat||[],stops:y.stops||"",about:y.about||""});LS.set("mawj_yachts",all)},
    async saveSettings(x){LS.set("mawj_settings",cleanSet(x))},
    async uploadYachtImage(file){const blob=await shrink(file,1000,.74);return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)})},
    async proofUrl(path){const id=path.replace("local:","");return(LS.get("mawj_bookings",[]).find(b=>b.id===id)||{}).proof}
  }
};
window.API=real?sb:local;
window.API.util={ymd,normPhone,waNum,isPlaceholder};
})();
