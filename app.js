// 1) اطلاعات پروژه Firebase خود را از Firebase Console در این قسمت قرار دهید.
const firebaseConfig = {
  apiKey: "AIzaSyD14W07ZjCsz0ze1j88il033G5S-9x8UHQ",
  authDomain: "menchino-77dc2.firebaseapp.com",
  databaseURL: "https://menchino-77dc2-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "menchino-77dc2",
  appId: "1:590782540003:web:5e810340c14a508f3dbdd6"
};const configured = firebaseConfig.apiKey !== "YOUR_API_KEY";
const $ = id => document.getElementById(id);
const colors=["red","green","blue","yellow"], names=["قرمز","سبز","آبی","زرد"], starts=[0,13,26,39];
const path=[[5,0],[5,1],[5,2],[5,3],[5,4],[4,5],[3,5],[2,5],[1,5],[0,5],[0,6],[0,7],[1,7],[2,7],[3,7],[4,7],[5,8],[5,9],[5,10],[6,10],[7,10],[7,9],[7,8],[7,7],[7,6],[8,5],[9,5],[10,5],[10,4],[10,3],[10,2],[10,1],[10,0],[9,0],[8,0],[7,0],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[1,7],[2,7],[3,7]];
const lane=[[[5,1],[5,2],[5,3],[5,4],[5,5]],[[1,5],[2,5],[3,5],[4,5],[5,5]],[[5,9],[5,8],[5,7],[5,6],[5,5]],[[9,5],[8,5],[7,5],[6,5],[5,5]]];
let db = null, room = null, uid = null, state = null, unsubscribe = null;

function say(t) {
  $("status").textContent = t;
}

async function setup() {
  if (!configured) {
    say("تنظیمات Firebase کامل نیست.");
    return false;
  }

  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }

    db = firebase.database();

    if (!firebase.auth().currentUser) {
      await firebase.auth().signInAnonymously();
    }

    uid = firebase.auth().currentUser.uid;
    return true;

  } catch (error) {
    console.error(error);
    say("اتصال به Firebase ناموفق بود. دوباره تلاش کنید.");
    return false;
  }
}
function fresh(){return {players:{},turn:0,dice:null,positions:{},created:Date.now(),winner:null}}
function code(){return Math.random().toString(36).slice(2,8).toUpperCase()}
async function enter(id,create){
 if(!(await setup()))return;let name=$("nickname").value.trim()||"بازیکن";
 const ref=db.ref("rooms/"+id);
 if(create){
  const snap = await ref.get();
  if(snap.exists()){
    say("کد اتاق تکراری شد؛ دوباره تلاش کنید.");
    return;
  }
  const newRoom = fresh();
  newRoom.players[uid] = {
    name,
    color: 0,
    joined: Date.now()
  };
  await ref.set(newRoom);
}
 const snap=await ref.get();if(!snap.exists()){say("اتاق پیدا نشد.");return}
 const data = snap.val();
const players = data.players || {};

if (!players[uid] && Object.keys(players).length >= 4) {
  say("ظرفیت اتاق تکمیل است.");
  return;
}

const usedColors = Object.values(players).map(p => p.color);
const color = players[uid]?.color ?? [0, 1, 2, 3].find(c => !usedColors.includes(c));

if (color === undefined) {
  say("ظرفیت اتاق تکمیل است.");
  return;
}

if (!players[uid]) {
  await ref.child("players/" + uid).set({
    name,
    color,
    joined: Date.now()
  });
}

 room=id;localStorage.menchinoRoom=id;
 $("lobby").classList.add("hidden");$("game").classList.remove("hidden");
 $("roomLabel").textContent="اتاق "+id;$("shareHint").textContent="این لینک را برای دوستانت بفرست.";
 if(unsubscribe)unsubscribe();const listener=ref.on("value",s=>{state=s.val();render()});unsubscribe=()=>ref.off("value",listener);
}
$("create").onclick=()=>enter(code(),true);
$("joinBtn").onclick=()=>enter($("roomInput").value.trim().toUpperCase(),false);
$("copy").onclick=async()=>{await navigator.clipboard.writeText(location.origin+location.pathname+"?room="+room);say("لینک دعوت کپی شد!")};
$("leave").onclick=async()=>{if(room&&db)await db.ref(`rooms/${room}/players/${uid}`).remove();if(unsubscribe)unsubscribe();location.href=location.pathname};
$("roll").onclick=async()=>{
 if(!state||state.winner||state.dice!==null)return;const me=state.players[uid];if(!me||me.color!==state.turn)return;
 const d=Math.floor(Math.random()*6)+1;await db.ref("rooms/"+room).transaction(s=>{if(!s||s.dice!==null||s.turn!==me.color)return s;s.dice=d;return s});
};
function render(){
 if(!state)return;const players=Object.values(state.players||{}).sort((a,b)=>a.color-b.color);
 $("players").innerHTML=players.map(p=>`<div class="player"><span class="dot ${colors[p.color]}"></span>${esc(p.name)} ${p.color===state.turn?"◀":""}</div>`).join("");
 const me=state.players[uid];$("roll").disabled=!me||me.color!==state.turn||state.dice!==null||!!state.winner;
 say(state.winner!==null?"🏆 بازی تمام شد!":state.dice===null?`نوبت ${names[state.turn]} · تاس بینداز`:`تاس ${state.dice} آمد · مهره‌ات را انتخاب کن`);
 draw();
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function draw() {
  const el = $("board");
  el.innerHTML = "";

  el.style.display = "grid";
  el.style.gridTemplateColumns = "repeat(15, 1fr)";
  el.style.gridTemplateRows = "repeat(15, 1fr)";
  el.style.gap = "2px";
  el.style.background = "#a88b55";
  el.style.padding = "5px";
  el.style.aspectRatio = "1";

  const cells = [];

  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.style.gridRow = r + 1;
      cell.style.gridColumn = c + 1;

      const home =
        (r < 6 && c < 6) ? "red" :
        (r < 6 && c > 8) ? "green" :
        (r > 8 && c < 6) ? "blue" :
        (r > 8 && c > 8) ? "yellow" : "";

      if (home) {
        cell.style.background = ({
          red: "#ef4444",
          green: "#22c55e",
          blue: "#3b82f6",
          yellow: "#facc15"
        })[home];
      }

      if (
        (r >= 6 && r <= 8) ||
        (c >= 6 && c <= 8)
      ) {
        cell.style.background = "#fff";
      }

      cell.style.border = "1px solid #b8a77e";
      cell.style.borderRadius = "3px";

      el.appendChild(cell);
      cells.push(cell);
    }
  }

  const center = el.children[7 * 15 + 7];
  center.style.background =
    "conic-gradient(#22c55e 0 25%,#facc15 25% 50%,#3b82f6 50% 75%,#ef4444 75%)";
  center.textContent = "★";
  center.style.fontSize = "28px";
}

async function move(id,k){
 const me=state.players[uid];
 if(!me||id!==uid||me.color!==state.turn||state.dice===null)return;

 const d=state.dice;

 await db.ref("rooms/"+room).transaction(s=>{
  if(!s||s.dice===null||s.turn!==me.color)return s;

  let pos=s.positions?.[uid]||[-1,-1,-1,-1];
  let v=pos[k];

  if(v===57||(v<0&&d!==6)||(v>=0&&v+d>57))return s;

  pos[k]=v<0?0:v+d;
  s.positions=s.positions||{};
  s.positions[uid]=pos;

  if(pos.every(x=>x===57)){
   s.winner=uid;
   s.dice=null;
   return s;
  }

  if(d!==6)s.turn=(s.turn+1)%4;
  s.dice=null;
  return s;
 });
}
