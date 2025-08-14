// Advanced Telegram Mini App (BBE)
const tg = window.Telegram?.WebApp;
tg && tg.expand();

const state = {
  user: null,
  token: window.__CONFIG__.TOKEN,
  energy: 0,
  maxEnergy: 50,
  balance: 0,
  streak: 0,
  lastMine: 0,
  lastBonus: null,
  refCode: null
};

function $(id){ return document.getElementById(id); }
function saveLocal(k,v){ localStorage.setItem(k, JSON.stringify(v)); }
function loadLocal(k,d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d }catch{ return d } }

function initUser(){
  const u = tg?.initDataUnsafe?.user || null;
  state.user = u ? { id: u.id, name: (u.first_name || 'Miner'), photo: u.photo_url || '' } : { id: 0, name: 'Miner', photo: '' };
  $('#username').textContent = state.user.name;
  $('#userid').textContent = state.user.id ? 'ID: ' + state.user.id : 'ID: demo';
  $('#userpic').src = state.user.photo || 'https://via.placeholder.com/56';
}

function restoreState(){
  state.balance = loadLocal('bbe_balance', 0);
  state.energy = loadLocal('bbe_energy', state.maxEnergy);
  state.streak = loadLocal('bbe_streak', 0);
  state.lastBonus = loadLocal('bbe_lastBonus', null);
  state.lastMine = loadLocal('bbe_lastMine', 0);
  updateUI();
}

function updateUI(){
  $('#balance').textContent = state.balance;
  $('#energy').textContent = state.energy;
  $('#maxEnergy').textContent = state.maxEnergy;
  $('#streak').textContent = state.streak;
}

// Energy auto-refill
setInterval(()=>{
  if(state.energy < state.maxEnergy){
    state.energy += 1;
    saveLocal('bbe_energy', state.energy);
    $('#energy').textContent = state.energy;
  }
}, 4000);

// API helper
async function secureFetch(path, options={}){
  const base = window.__CONFIG__.API_BASE || '';
  const headers = options.headers || {};
  if(tg?.initData){ headers['X-Telegram-Init-Data'] = tg.initData; }
  return fetch(base + path, { ...options, headers });
}

// Mine
$('#mineBtn').addEventListener('click', async () => {
  const now = Date.now();
  if(state.energy <= 0){ alert('No energy. Wait to refill.'); return; }
  if(now - state.lastMine < 1000){ return; }
  state.lastMine = now; saveLocal('bbe_lastMine', state.lastMine);

  try{
    const res = await secureFetch('/api/mine', { method:'POST' });
    if(res.ok){
      const dj = await res.json();
      state.balance = dj.balance;
      state.energy = dj.energy;
    }else{ throw new Error('server'); }
  }catch{
    // offline fallback
    state.balance += 1;
    state.energy -= 1;
  }
  saveLocal('bbe_balance', state.balance);
  saveLocal('bbe_energy', state.energy);
  updateUI();
});

// Bonus
$('#bonusBtn').addEventListener('click', async () => {
  const today = new Date().toDateString();
  if(state.lastBonus === today){ alert('Already claimed today'); return; }
  try{
    const res = await secureFetch('/api/bonus', { method:'POST' });
    if(res.ok){
      const dj = await res.json();
      state.balance = dj.balance;
      state.streak = dj.streak;
      state.lastBonus = today;
    }else{ throw new Error('server'); }
  }catch{
    state.lastBonus = today;
    state.streak += 1;
    state.balance += 50 + (state.streak-1)*2;
  }
  saveLocal('bbe_lastBonus', state.lastBonus);
  saveLocal('bbe_streak', state.streak);
  saveLocal('bbe_balance', state.balance);
  updateUI();
});

// Tasks
const defaultTasks = [
  { id:'join_channel', title:'Join BaseBridge Channel', reward:100 },
  { id:'follow_twitter', title:'Follow Twitter/X', reward:80 },
  { id:'invite_3', title:'Invite 3 friends', reward:200 },
];
const completed = loadLocal('bbe_tasks_done', {});
function renderTasks(){
  const list = $('#taskList'); list.innerHTML='';
  defaultTasks.forEach(t=>{
    const done = !!completed[t.id];
    const div = document.createElement('div');
    div.className='task';
    div.innerHTML = `<div>${t.title} — +${t.reward} ${state.token}</div>
      <button ${done?'disabled':''} data-id="${t.id}">${done?'Done':'Claim'}</button>`;
    div.querySelector('button').addEventListener('click', async () => {
      if(done) return;
      try{
        const res = await secureFetch('/api/task/claim', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ taskId:t.id }) });
        if(res.ok){
          const dj = await res.json();
          state.balance = dj.balance;
        }else{ state.balance += t.reward; }
      }catch{ state.balance += t.reward; }
      completed[t.id]=true;
      saveLocal('bbe_tasks_done', completed);
      saveLocal('bbe_balance', state.balance);
      renderTasks(); updateUI();
    });
    list.appendChild(div);
  });
}
$('#tasksBtn').addEventListener('click', ()=>{ $('#tasksPanel').classList.remove('hidden'); renderTasks(); });
$('#closeTasks').addEventListener('click', ()=> $('#tasksPanel').classList.add('hidden'));

// Referral
$('#refBtn').addEventListener('click', ()=>{
  $('#refPanel').classList.remove('hidden');
  const base = tg?.initDataUnsafe?.start_param ? window.location.origin + window.location.pathname : window.location.href;
  const code = state.user?.id || 'demo';
  const link = `https://t.me/BaseBridgeEcosystem_bot?start=${code}`;
  $('#refLink').value = link;
});
$('#copyRef').addEventListener('click', ()=>{
  const el = $('#refLink'); el.select(); document.execCommand('copy');
  alert('Referral link copied');
});
$('#closeRef').addEventListener('click', ()=> $('#refPanel').classList.add('hidden'));

// Leaderboard
$('#leaderboardBtn').addEventListener('click', async ()=>{
  $('#leaderboardPanel').classList.remove('hidden');
  try{
    const res = await secureFetch('/api/leaderboard');
    const data = res.ok ? await res.json() : [];
    const lb = $('#leaderboard'); lb.innerHTML='';
    (data||[]).forEach(u=>{
      const li = document.createElement('li');
      li.textContent = `${u.name} — ${u.balance} ${state.token}`;
      lb.appendChild(li);
    });
  }catch{ $('#leaderboard').innerHTML='<li>demo_user — 1000 BBE</li>'; }
});
$('#closeLeaderboard').addEventListener('click', ()=> $('#leaderboardPanel').classList.add('hidden'));

// Withdraw (sendData to bot)
$('#withdrawBtn').addEventListener('click', ()=> $('#withdrawPanel').classList.remove('hidden'));
$('#closeWithdraw').addEventListener('click', ()=> $('#withdrawPanel').classList.add('hidden'));
$('#requestWithdraw').addEventListener('click', ()=>{
  const wallet = $('#wallet').value.trim();
  const amount = parseInt($('#amount').value || '0', 10);
  if(!wallet || !amount || amount<=0){ alert('Enter wallet & amount'); return; }
  const payload = JSON.stringify({ type:'withdraw', wallet, amount, token: state.token });
  try{ tg.sendData(payload); }catch{}
  alert('Withdraw request sent (demo).');
});

function bootstrap(){ initUser(); restoreState(); }
bootstrap();
