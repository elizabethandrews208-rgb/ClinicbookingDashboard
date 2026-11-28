 /* ---------- SETTINGS: edit these ---------- */
var PIN="1234";                       // demo staff PIN (see note: real security needs a server)
var CLINIC="CareBridge Clinic";
var CLINIC_WA="2340000000000";        // clinic WhatsApp number (country code, no +)
var SERVICES=[
  {n:"General Consultation",d:"See a doctor for check-ups, illness and advice.",e:"🩺",img:"https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=800&q=70"},
  {n:"Laboratory Tests",d:"Blood tests, malaria, urinalysis and more with fast results.",e:"🔬",img:"https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=70"},
  {n:"Pharmacy",d:"Prescribed medication available on site.",e:"💊",img:"https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=70"},
  {n:"Antenatal & Maternity",d:"Care for mothers before and after delivery.",e:"🤰",img:"https://images.unsplash.com/photo-1531983412531-1f49a365ffed?auto=format&fit=crop&w=800&q=70"},
  {n:"Child Health & Vaccines",d:"Immunisation and healthy growth checks for children.",e:"👶",img:"https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=800&q=70"},
  {n:"Dental Care",d:"Cleaning, fillings and dental check-ups.",e:"🦷",img:"https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=800&q=70"}
];

/* ---------- HELPERS ---------- */
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function load(k,def){try{var v=localStorage.getItem(k);return v?JSON.parse(v):def}catch(e){return def}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function waNum(p){var d=String(p).replace(/\D/g,"");if(d.charAt(0)==="0")d="234"+d.slice(1);return d}
function when(a){return new Date(a.date+"T"+(a.time||"00:00"))}
function niceDate(a){return when(a).toLocaleString(undefined,{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}

/* ---------- DATA (saved in this browser) ---------- */
var patients=load("cb_patients",null),appts=load("cb_appts",null);
if(!patients||!appts){
  var t=new Date(),tm=new Date(Date.now()+86400000);
  patients=[
    {id:"p1",name:"Amaka Obi",phone:"08012345678",dob:"1990-04-12",gender:"Female",addr:"Yaba, Lagos",notes:"Allergic to penicillin"},
    {id:"p2",name:"Tunde Bello",phone:"08098765432",dob:"1984-09-30",gender:"Male",addr:"Ikeja, Lagos",notes:"Hypertension follow-up"}];
  appts=[
    {id:"a1",pid:"p1",name:"Amaka Obi",phone:"08012345678",date:iso(t),time:"15:00",svc:"General Consultation",note:"Headache and fever",status:"confirmed"},
    {id:"a2",pid:"p2",name:"Tunde Bello",phone:"08098765432",date:iso(tm),time:"10:30",svc:"Laboratory Tests",note:"Blood pressure check",status:"pending"}];
  save("cb_patients",patients);save("cb_appts",appts);
}

/* ---------- DASHBOARD LOCK ---------- */
function unlocked(){try{return sessionStorage.getItem("cb_ok")==="1"}catch(e){return false}}
function showDash(){var u=unlocked();$("lock").hidden=u;$("dash").hidden=!u;if(u)renderAll()}
$("unlock").onclick=function(){
  if($("pin").value===PIN){try{sessionStorage.setItem("cb_ok","1")}catch(e){}$("pin").value="";$("pinerr").textContent="";showDash()}
  else $("pinerr").textContent="Incorrect PIN."};
$("pin").addEventListener("keydown",function(e){if(e.key==="Enter")$("unlock").click()});
$("lockBtn").onclick=function(){try{sessionStorage.removeItem("cb_ok")}catch(e){}showDash()};

/* ---------- TABS ---------- */
$("tabs").addEventListener("click",function(e){
  var t=e.target.dataset.t;if(!t)return;
  document.querySelectorAll(".tab").forEach(function(b){b.classList.toggle("on",b===e.target)});
  document.querySelectorAll(".tp").forEach(function(p){p.classList.toggle("on",p.id==="t-"+t)});
});

/* ---------- APPOINTMENTS ---------- */
$("aSvc").innerHTML=SERVICES.map(function(s){return "<option>"+esc(s.n)+"</option>"}).join("");
$("aDate").min=iso(new Date());
$("aName").addEventListener("change",function(){
  var p=patients.filter(function(x){return x.name.toLowerCase()===$("aName").value.trim().toLowerCase()})[0];
  if(p&&!$("aPhone").value)$("aPhone").value=p.phone});
$("aAdd").onclick=function(){
  var n=$("aName").value.trim(),ph=$("aPhone").value.trim(),d=$("aDate").value,tm=$("aTime").value;
  if(!n||!ph||!d||!tm)return $("aErr").textContent="Enter patient name, phone, date and time.";
  var clash=appts.some(function(a){return a.date===d&&a.time===tm&&a.status!=="cancelled"});
  if(clash)return $("aErr").textContent="That time slot is already booked. Choose another time.";
  $("aErr").textContent="";
  var p=patients.filter(function(x){return x.name.toLowerCase()===n.toLowerCase()})[0];
  if(!p){p={id:uid(),name:n,phone:ph,dob:"",gender:"",addr:"",notes:""};patients.push(p);save("cb_patients",patients)}
  appts.push({id:uid(),pid:p.id,name:n,phone:ph,date:d,time:tm,svc:$("aSvc").value,note:$("aNote").value.trim(),status:"pending"});
  save("cb_appts",appts);
  ["aName","aPhone","aDate","aTime","aNote"].forEach(function(i){$(i).value=""});
  renderAll();
};
function apptRow(a,showActs){
  return '<div class="row"><div><b>'+esc(a.name)+'</b><span class="badge b-'+a.status+'">'+a.status+'</span>'+
    '<div class="m">'+esc(niceDate(a))+' · '+esc(a.svc)+(a.note?' · '+esc(a.note):'')+'<br>📞 '+esc(a.phone)+'</div></div>'+
    (showActs?'<div class="acts">'+
      (a.status==="pending"?'<button class="btn sm" data-a="confirmed" data-id="'+a.id+'">Confirm</button>':'')+
      (a.status!=="done"&&a.status!=="cancelled"?'<button class="btn sm alt dark" data-a="done" data-id="'+a.id+'">Done</button><button class="btn sm danger" data-a="cancelled" data-id="'+a.id+'">Cancel</button>':'')+
      '<button class="btn sm alt dark" data-a="del" data-id="'+a.id+'">Delete</button></div>':'')+'</div>';
}
function sorted(){return appts.slice().sort(function(a,b){return when(a)-when(b)})}
function renderAppts(){
  var l=sorted();
  $("apptList").innerHTML=l.length?l.map(function(a){return apptRow(a,true)}).join(""):'<div class="empty">No appointments yet.</div>';
}

/* ---------- REMINDERS (next 48h) ---------- */
function msgFor(a){return "Hello "+a.name+", this is a reminder from "+CLINIC+" about your appointment ("+a.svc+") on "+niceDate(a)+". Please reply to confirm or reschedule. Thank you."}
function renderRem(){
  var now=Date.now(),lim=now+48*3600000;
  var l=sorted().filter(function(a){var t=when(a).getTime();return t>=now-3600000&&t<=lim&&a.status!=="cancelled"&&a.status!=="done"});
  $("remList").innerHTML=l.length?l.map(function(a){
    return '<div class="row"><div><b>'+esc(a.name)+'</b><div class="m">'+esc(niceDate(a))+' · '+esc(a.svc)+'</div></div>'+
      '<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/'+waNum(a.phone)+'?text='+encodeURIComponent(msgFor(a))+'">Send WhatsApp reminder</a></div>';
  }).join(""):'<div class="empty">No appointments in the next 48 hours.</div>';
  return l.length;
}

/* ---------- PATIENTS ---------- */
$("pAdd").onclick=function(){
  var n=$("pName").value.trim(),ph=$("pPhone").value.trim();
  if(!n||!ph)return $("pErr").textContent="Enter the patient’s name and phone number.";
  $("pErr").textContent="";
  patients.push({id:uid(),name:n,phone:ph,dob:$("pDob").value,gender:$("pGender").value,addr:$("pAddr").value.trim(),notes:$("pNotes").value.trim()});
  save("cb_patients",patients);
  ["pName","pPhone","pDob","pAddr","pNotes"].forEach(function(i){$(i).value=""});
  renderAll();
};
$("pSearch").addEventListener("input",renderPts);
function age(dob){if(!dob)return "";var d=new Date(dob),n=new Date(),a=n.getFullYear()-d.getFullYear();if(n<new Date(n.getFullYear(),d.getMonth(),d.getDate()))a--;return a+" yrs"}
function renderPts(){
  var q=$("pSearch").value.toLowerCase();
  var l=patients.filter(function(p){return (p.name+p.phone).toLowerCase().indexOf(q)>-1});
  $("ptsList").innerHTML=l.length?l.map(function(p){
    var visits=appts.filter(function(a){return a.pid===p.id}).length;
    return '<div class="row"><div><b>'+esc(p.name)+'</b>'+(p.gender?' · '+esc(p.gender):'')+(p.dob?' · '+esc(age(p.dob)):'')+
      '<div class="m">📞 '+esc(p.phone)+(p.addr?' · '+esc(p.addr):'')+'<br>'+(p.notes?'📝 '+esc(p.notes)+'<br>':'')+visits+' appointment(s)</div></div>'+
      '<div class="acts"><button class="btn sm" data-book="'+p.id+'">Book</button><button class="btn sm alt dark" data-pdel="'+p.id+'">Delete</button></div></div>';
  }).join(""):'<div class="empty">No patients found.</div>';
  $("ptList").innerHTML=patients.map(function(p){return '<option value="'+esc(p.name)+'">'}).join("");
}

/* ---------- OVERVIEW ---------- */
function renderOverview(n){
  var today=iso(new Date()),now=Date.now();
  var act=appts.filter(function(a){return a.status!=="cancelled"});
  $("sToday").textContent=act.filter(function(a){return a.date===today}).length;
  var up=act.filter(function(a){return a.status!=="done"&&when(a).getTime()>=now});
  $("sUp").textContent=up.length;$("sPts").textContent=patients.length;$("sRem").textContent=n;
  var nx=up.sort(function(a,b){return when(a)-when(b)}).slice(0,5);
  $("nextList").innerHTML=nx.length?nx.map(function(a){return apptRow(a,false)}).join(""):'<div class="empty">No upcoming appointments.</div>';
}
function renderAll(){renderAppts();var n=renderRem();renderPts();renderOverview(n)}

/* ---------- CLICK ACTIONS ---------- */
document.addEventListener("click",function(e){
  var t=e.target,id=t.dataset.id;
  if(t.dataset.a&&id){
    if(t.dataset.a==="del"){if(!confirm("Delete this appointment?"))return;appts=appts.filter(function(a){return a.id!==id})}
    else appts.forEach(function(a){if(a.id===id)a.status=t.dataset.a});
    save("cb_appts",appts);renderAll();
  }
  if(t.dataset.pdel){
    if(!confirm("Delete this patient record and their appointments?"))return;
    patients=patients.filter(function(p){return p.id!==t.dataset.pdel});
    appts=appts.filter(function(a){return a.pid!==t.dataset.pdel});
    save("cb_patients",patients);save("cb_appts",appts);renderAll();
  }
  if(t.dataset.book){
    var p=patients.filter(function(x){return x.id===t.dataset.book})[0];
    document.querySelector('[data-t="appts"]').click();
    $("aName").value=p.name;$("aPhone").value=p.phone;window.scrollTo(0,0);
  }
});

/* ---------- SERVICES PAGE ---------- */
$("svcGrid").innerHTML=SERVICES.map(function(s){
  return '<div class="c"><img src="'+s.img+'" alt="'+esc(s.n)+'" loading="lazy" data-e="'+s.e+'"><div class="t"><h3>'+s.e+' '+esc(s.n)+'</h3><p>'+esc(s.d)+'</p></div></div>';
}).join("");

/* ---------- CONTACT FORM -> WhatsApp ---------- */
$("cs").onclick=function(){
  var msg="Message from website\nName: "+$("cn").value+"\nEmail: "+$("cm").value+"\n\n"+$("ct").value;
  window.open("https://wa.me/"+CLINIC_WA+"?text="+encodeURIComponent(msg),"_blank");
};

/* ---------- IMAGE FALLBACK ---------- */
document.addEventListener("error",function(e){
  var im=e.target;if(im.tagName!=="IMG"||im.dataset.failed)return;im.dataset.failed=1;
  var em=im.dataset.e||"🏥";
  im.src="data:image/svg+xml;utf8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#dff2ef"/><text x="200" y="175" font-size="90" text-anchor="middle">'+em+'</text></svg>');
},true);

/* ---------- HAMBURGER + PAGE ROUTING ---------- */
var bg=$("bg"),nav=$("nav");
function closeNav(){nav.classList.remove("open");bg.classList.remove("open");bg.setAttribute("aria-expanded","false")}
bg.onclick=function(){var o=nav.classList.toggle("open");bg.classList.toggle("open",o);bg.setAttribute("aria-expanded",o)};
function route(){
  var p=(location.hash||"#home").slice(1);
  if(["home","dashboard","about","services","contact"].indexOf(p)<0)p="home";
  document.body.dataset.page=p;
  document.querySelectorAll("nav.links a").forEach(function(a){a.classList.toggle("on",a.dataset.p===p)});
  closeNav();window.scrollTo(0,0);
  if(p==="dashboard")showDash();
}
window.addEventListener("hashchange",route);
$("yr").textContent=new Date().getFullYear();
route();