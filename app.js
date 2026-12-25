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
  el.style.gridTemplateColumns = "repeat(11, 1fr)";
  el.style.gridTemplateRows = "repeat(11, 1fr)";
  el.style.aspectRatio = "1 / 1";

  const homes = [
    [2, 2], [2, 8], [8, 2], [8, 8]
  ];

  const palette = ["#e53935", "#43a047", "#1e88e5", "#fbc02d"];
  const cells = {};

  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const d = document.createElement("div");
      d.className = "cell";
      d.style.gridRow = r + 1;
      d.style.gridColumn = c + 1;
      d.style.background = "#fff";
      d.style.border = "1px solid #777";
      d.style.boxSizing = "border-box";

      const idx = path.findIndex(([y, x]) => y === r && x === c);

      if (idx >= 0) {
        d.classList.add("track");
        if (starts.includes(idx)) {
          d.style.background = palette[starts.indexOf(idx)];
        }
        cells[idx] = d;
      }

      el.appendChild(d);
    }
  }

  homes.forEach(([r, c], p) => {
    const h = el.children[r * 11 + c];
    h.className = "cell home";
    h.style.background = palette[p];
    h.style.border = "3px solid #333";
    h.style.padding = "8px";

    h.innerHTML = `
      <div class="homeinner" style="
        width:100%;
        height:100%;
        background:#fff;
        border-radius:12px;
        display:grid;
        grid-template-columns:1fr 1fr;
        place-items:center;
        gap:5px;
      ">
        ${[1,2,3,4].map(() => `
          <span style="
            width:65%;
            height:65%;
            border-radius:50%;
            background:${palette[p]};
            border:2px solid #333;
            box-shadow:inset 0 2px 3px #ffffff88;
          "></span>
        `).join("")}
      </div>
    `;
  });

  lane.forEach((arr, p) => {
    arr.forEach(([r, c], i) => {
      const d = el.children[r * 11 + c];
      d.style.background = palette[p];
      d.style.opacity = i === 4 ? "1" : "0.65";
    });
  });

  const center = el.children[5 * 11 + 5];
  center.style.background = "#fff";
  center.style.border = "2px solid #333";
  center.textContent = "✦";
  center.style.fontSize = "28px";
  center.style.textAlign = "center";

  for (const [id, p] of Object.entries(state.players || {})) {
    const pos = state.positions?.[id] || [-1,-1,-1,-1];

    pos.forEach((v, k) => {
      let cell;

      if (v < 0) {
        cell = el.children[
          homes[p.color][0] * 11 + homes[p.color][1]
        ]?.querySelector(".homeinner")?.children[k];
      } else if (v < 51) {
        cell = cells[(starts[p.color] + v) % 52];
      } else {
        const target = lane[p.color][v - 51];
        cell = el.children[target[0] * 11 + target[1]];
      }

      if (cell) {
        const b = document.createElement("button");
        b.className = "pawn " + colors[p.color];
        b.textContent = k + 1;
        b.style.borderRadius = "50%";
        b.style.border = "2px solid #333";
        b.style.boxShadow = "0 2px 4px #0005";
        b.onclick = () => move(id, k);
        cell.appendChild(b);
      }
    });
  }
}
 const el=$("board");el.innerHTML="";const cells={};
 for(let r=0;r<11;r++)for(let c=0;c<11;c++){let d=document.createElement("div");d.className="cell";d.style.gridRow=r+1;d.style.gridColumn=c+1;let idx=path.findIndex(([y,x])=>y===r&&x===c);if(idx>=0){d.classList.add("track");if(starts.includes(idx))d.classList.add("safe");cells[idx]=d}el.appendChild(d)}
 const homes=[[2,2],[2,8],[8,2],[8,8]];
 homes.forEach(([r,c],p)=>{let h=el.children[r*11+c];h.className="cell home "+colors[p];h.style.background=["#ef4444","#22c55e","#3b82f6","#eab308"][p];h.innerHTML='<div class="homeinner"><span>●</span><span>●</span><span>●</span><span>●</span></div>'});
 lane.forEach((arr,p)=>arr.forEach(([r,c])=>{let d=el.children[r*11+c];d.style.background=["#ef444455","#22c55e55","#3b82f655","#eab30866"][p];d.classList.add("lane")}));
 let center=el.children[5*11+5];center.className="cell center";center.textContent="👑";
 for(const [id,p] of Object.entries(state.players||{})){const pos=state.positions?.[id]||[-1,-1,-1,-1];pos.forEach((v,k)=>{let cell;if(v<0)cell=el.children[homes[p.color][0]*11+homes[p.color][1]]?.querySelector(".homeinner")?.children[k];else if(v<51)cell=cells[(starts[p.color]+v)%52];else cell=el.children[lane[p.color][v-51][0]*11+lane[p.color][v-51][1]];if(cell){let b=document.createElement("button");b.className="pawn "+colors[p.color];b.textContent=k+1;b.onclick=()=>move(id,k);cell.appendChild(b)}})}
}
async function move(id,k){
 const me=state.players[uid];if(!me||id!==uid||me.color!==state.turn||state.dice===null)return;
 const d=state.dice;await db.ref("rooms/"+room).transaction(s=>{
 if(!s||s.dice===null||s.turn!==me.color)return s;
 let pos=s.positions?.[uid]||[-1,-1,-1,-1],v=pos[k];if(v===57||(v<0&&d!==6)||(v>=0&&v+d>57))return s;
 pos[k]=v<0?0:v+d;s.positions=s.positions||{};s.positions[uid]=pos;
 if(pos.every(x=>x===57)){s.winner=uid;s.dice=null;return s}
 if(pos[k]<51){let spot=(starts[me.color]+pos[k])%52;if(!starts.includes(spot))for(const [other,pl] of Object.entries(s.players)){if(other===uid)continue;let op=s.positions?.[other]||[-1,-1,-1,-1];op.forEach((x,j)=>{if(x>=0&&x<51&&(starts[pl.color]+x)%52===spot)op[j]=-1});s.positions[other]=op}}
 if(d!==6)s.turn=(s.turn+1)%4;s.dice=null;return s;
 });
}
const params=new URLSearchParams(location.search);if(params.has("room"))$("roomInput").value=params.get("room");
