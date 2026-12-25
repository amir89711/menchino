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
 if(!state||state.winner||state.dice != null)return; 

 const me=state.players[uid];
 if(!me||me.color!==state.turn)return;

 const d=Math.floor(Math.random()*6)+1;

 const result=await db.ref("rooms/"+room).transaction(s=>{
  if(!s||s.winner||s.dice != null||s.turn!==me.color)return;
  s.dice=d;
  return s;
 });
};
function render(){
 if(!state)return;const players=Object.values(state.players||{}).sort((a,b)=>a.color-b.color);
 $("players").innerHTML=players.map(p=>`<div class="player"><span class="dot ${colors[p.color]}"></span>${esc(p.name)} ${p.color===state.turn?"◀":""}</div>`).join("");
const me=state.players[uid];
say("بازیکن من: "+(me ? names[me.color] : "شناخته نشد")+" | نوبت: "+names[state.turn]+" | تاس: "+state.dice);
$("roll").disabled = !me || me.color !== state.turn || state.dice != null || !!state.winner;
 draw();
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function draw() {
  const el = $("board");
  el.innerHTML = "";
  el.style.display = "grid";
  el.style.gridTemplateColumns = "repeat(15, 1fr)";
  el.style.gridTemplateRows = "repeat(15, 1fr)";
  el.style.gap = "1px";
  el.style.background = "#8b7355";
  el.style.padding = "4px";
  el.style.aspectRatio = "1";

  const cells = [];

  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.style.gridRow = r + 1;
      cell.style.gridColumn = c + 1;
      cell.style.background = "#fffdf4";
      cell.style.border = "1px solid #d5c9a8";
      cell.style.borderRadius = "2px";
      el.appendChild(cell);
      cells.push(cell);
    }
  }

  const colorsHex = ["#e53935", "#22a447", "#2878d0", "#f2c230"];
  const homes = [
    [0, 0], [0, 9], [9, 0], [9, 9]
  ];

  homes.forEach(([r, c], p) => {
    for (let y = r; y < r + 6; y++) {
      for (let x = c; x < c + 6; x++) {
        const cell = cells[y * 15 + x];
        cell.style.background = colorsHex[p];
        cell.style.borderColor = "#fff";
      }
    }

    for (let y = r + 1; y < r + 5; y++) {
      for (let x = c + 1; x < c + 5; x++) {
        const cell = cells[y * 15 + x];
        cell.style.background = "#fff";
        cell.style.borderRadius = "5px";
      }
    }

    const spots = [
      [r + 1, c + 1], [r + 1, c + 3],
      [r + 3, c + 1], [r + 3, c + 3]
    ];

    spots.forEach(([y, x], k) => {
      const spot = cells[y * 15 + x];
      spot.style.background = colorsHex[p];
      spot.style.borderRadius = "50%";
      spot.style.border = "3px solid white";
      spot.textContent = "●";
      spot.style.color = "white";
      spot.style.fontSize = "20px";
    });
  });

  // مسیرهای سفید اطراف مرکز
  const track = [
    ...Array.from({length:6}, (_,i)=>[6,i+1]),
    ...Array.from({length:6}, (_,i)=>[i+1,8]),
    ...Array.from({length:6}, (_,i)=>[8,14-i]),
    ...Array.from({length:6}, (_,i)=>[14-i,6])
  ];

  track.forEach(([r,c], i) => {
    const cell = cells[r * 15 + c];
    cell.style.background = "#fff";
    cell.style.border = "1px solid #aaa";
  });

  // مسیرهای پایانی رنگی
  const lanes = [
    [[7,1],[7,2],[7,3],[7,4],[7,5]],
    [[1,7],[2,7],[3,7],[4,7],[5,7]],
    [[7,13],[7,12],[7,11],[7,10],[7,9]],
    [[13,7],[12,7],[11,7],[10,7],[9,7]]
  ];

  lanes.forEach((lane, p) => {
    lane.forEach(([r,c]) => {
      cells[r * 15 + c].style.background = colorsHex[p];
    });
  });

  // مرکز چهاررنگ
  const center = cells[7 * 15 + 7];
  center.style.background =
    "conic-gradient(#22a447 0 25%,#f2c230 25% 50%,#2878d0 50% 75%,#e53935 75%)";
  center.textContent = "★";
  center.style.color = "white";
  center.style.fontSize = "24px";
 renderPawns(cells); 
}

function renderPawns(cells) {
  if (!state) return;

  const homes = [
    [0, 0], [0, 9], [9, 0], [9, 9]
  ];

  const spots = [
    [[1,1],[1,3],[3,1],[3,3]],
    [[1,1],[1,3],[3,1],[3,3]],
    [[1,1],[1,3],[3,1],[3,3]],
    [[1,1],[1,3],[3,1],[3,3]]
  ];

  const colorsHex = ["#e53935", "#22a447", "#2878d0", "#f2c230"];

  Object.entries(state.players || {}).forEach(([playerId, player]) => {
    const color = player.color;
    const position = state.positions?.[playerId] || [-1,-1,-1,-1];
    const [hr, hc] = homes[color];

    for (let k = 0; k < 4; k++) {
      if (position[k] !== -1) continue;

      const [dr, dc] = spots[color][k];
      const cell = cells[(hr + dr) * 15 + hc + dc];

      cell.textContent = "●";
      cell.style.color = colorsHex[color];
      cell.style.fontSize = "23px";
      cell.style.fontWeight = "bold";
      cell.style.cursor = playerId === uid ? "pointer" : "default";

      if (playerId === uid) {
        cell.onclick = () => move(playerId, k);
      }
    }
  });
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
