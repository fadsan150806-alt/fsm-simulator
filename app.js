const $ = id => document.getElementById(id);

const examples = {
  DFA: `states: even,odd
alphabet: a,b
start: even
accept: even

even, a -> odd
even, b -> even
odd, a -> even
odd, b -> odd`,
  NFA: `states: q0,q1,q2
alphabet: a,b
start: q0
accept: q2

q0, a -> q0,q1
q0, b -> q0
q1, b -> q2
q2, a -> q2
q2, b -> q2`
};

let machine = null;
let history = [];
let cursor = 0;
let inputSymbols = [];
let pan = {x:0,y:0};
let pointer = null;

function splitList(value) {
  return value.replace(/[{}]/g, '').split(',').map(v => v.trim()).filter(Boolean);
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function notify(text, type='info') {
  $('message').textContent = text;
  $('message').className = `message ${type}`;
}
function parseMachine(text) {
  const fields = {};
  const transitions = [];
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
  for (const line of lines) {
    const head = line.match(/^(states|alphabet|start|accept)\s*:\s*(.+)$/i);
    if (head) { fields[head[1].toLowerCase()] = head[2].trim(); continue; }
    const trans = line.match(/^([^,\s]+)\s*,\s*(.*?)\s*->\s*(.+)$/);
    if (!trans) throw new Error(`Format baris tidak dikenali: "${line}".`);
    transitions.push({from:trans[1].trim(), symbol:trans[2].trim(), to:splitList(trans[3])});
  }
  for (const key of ['states','alphabet','start','accept']) {
    if (!fields[key]) throw new Error(`Bagian "${key}:" wajib diisi.`);
  }
  const states = splitList(fields.states);
  const alphabet = splitList(fields.alphabet);
  const start = fields.start.replace(/[{}]/g,'').trim();
  const accepts = new Set(splitList(fields.accept));
  if (!states.length || !alphabet.length) throw new Error('States dan alphabet tidak boleh kosong.');
  if (new Set(states).size !== states.length) throw new Error('Terdapat nama state yang duplikat.');
  if (!states.includes(start)) throw new Error(`State awal ${start} tidak ada di dalam states.`);
  for (const s of accepts) if (!states.includes(s)) throw new Error(`State akhir ${s} tidak terdaftar.`);
  if (!transitions.length) throw new Error('Tambahkan minimal satu baris transisi.');
  const table = new Map();
  for (const t of transitions) {
    if (!states.includes(t.from)) throw new Error(`State asal ${t.from} tidak terdaftar.`);
    if (!alphabet.includes(t.symbol)) throw new Error(`Simbol ${t.symbol} tidak ada di alphabet.`);
    if (!t.to.length) throw new Error('State tujuan transisi tidak boleh kosong.');
    for (const s of t.to) if (!states.includes(s)) throw new Error(`State tujuan ${s} tidak terdaftar.`);
    const key = `${t.from}|${t.symbol}`;
    if (!table.has(key)) table.set(key, new Set());
    t.to.forEach(s => table.get(key).add(s));
  }
  const type = $('machineType').value;
  if (type === 'DFA') {
    for (const state of states) for (const symbol of alphabet) {
      const destinations = table.get(`${state}|${symbol}`) || new Set();
      if (destinations.size !== 1) throw new Error(`DFA harus memiliki tepat satu tujuan untuk state ${state} dengan input ${symbol}.`);
    }
  }
  return {states, alphabet, start, accepts, transitions, table, type};
}
function buildMachine() {
  try {
    machine = parseMachine($('definition').value);
    history = []; cursor = 0; inputSymbols = [];
    $('statStates').textContent = machine.states.length;
    $('statAlphabet').textContent = machine.alphabet.length;
    $('statAccept').textContent = machine.accepts.size;
    $('statTransitions').textContent = machine.transitions.length;
    $('diagramCount').textContent = `${machine.states.length} NODES`;
    notify(`${machine.type} berhasil dibangun. Masukkan string untuk memulai simulasi.`, 'success');
    renderGraph(new Set());
    updateSimulation();
  } catch (err) {
    machine = null;
    $('statStates').textContent = $('statAlphabet').textContent = $('statAccept').textContent = $('statTransitions').textContent = '—';
    $('diagramCount').textContent = '0 NODES';
    notify(err.message, 'error');
    $('graph').innerHTML = '<text x="450" y="250" text-anchor="middle" class="empty-graph">Perbaiki definisi untuk menampilkan diagram</text>';
    updateSimulation();
  }
}
function getNext(states, symbol) {
  const result = new Set();
  for (const state of states) {
    const destinations = machine.table.get(`${state}|${symbol}`);
    if (destinations) destinations.forEach(s => result.add(s));
  }
  return result;
}
function startSimulation() {
  if (!machine) return notify('Bangun mesin terlebih dahulu.', 'error');
  inputSymbols = [...$('testString').value.trim()];
  const invalid = inputSymbols.find(s => !machine.alphabet.includes(s));
  if (invalid !== undefined) return notify(`Simbol "${invalid}" tidak terdapat dalam alphabet mesin.`, 'error');
  history = [{states:new Set([machine.start]), consumed:0}];
  cursor = 0;
  notify('Simulasi dimulai dari state awal.', 'success');
  updateSimulation();
}
function forward() {
  if (!history.length || cursor >= inputSymbols.length) return;
  const next = getNext(history[cursor].states, inputSymbols[cursor]);
  history = history.slice(0, cursor + 1);
  history.push({states:next, consumed:cursor + 1});
  cursor++;
  updateSimulation();
}
function backward() {
  if (cursor <= 0) return;
  cursor--;
  history = history.slice(0, cursor + 1);
  updateSimulation();
}
function runAll() {
  if (!history.length) return;
  while (cursor < inputSymbols.length) forward();
}
function finalStatus() {
  if (!history.length || cursor !== inputSymbols.length) return null;
  return [...history[cursor].states].some(s => machine.accepts.has(s));
}
function updateSimulation() {
  const ready = !!machine && history.length > 0;
  const current = ready ? history[cursor] : null;
  $('backward').disabled = !ready || cursor === 0;
  $('forward').disabled = !ready || cursor >= inputSymbols.length;
  $('runAll').disabled = !ready || cursor >= inputSymbols.length;
  $('stepText').textContent = `Step ${ready ? cursor : 0} / ${ready ? inputSymbols.length : 0}`;
  $('currentSymbol').textContent = `Current symbol: ${ready && cursor > 0 ? inputSymbols[cursor-1] : '—'}`;
  $('progressBar').style.width = `${ready && inputSymbols.length ? cursor/inputSymbols.length*100 : 0}%`;
  $('tokenTrack').innerHTML = ready && inputSymbols.length
    ? inputSymbols.map((s,i)=>`<span class="token ${i<cursor?'done':''} ${i===cursor?'current':''}">${escapeHTML(s)}</span>`).join('')
    : '<span class="token-placeholder">Input string kosong atau belum dijalankan.</span>';
  $('activeCount').textContent = `${ready ? current.states.size : 0} ACTIVE`;
  $('activeStates').innerHTML = ready && current.states.size
    ? [...current.states].map(s=>`<span class="state-chip">${escapeHTML(s)}</span>`).join('')
    : `<span class="muted">${ready ? 'Tidak ada state aktif (∅).' : 'Belum ada simulasi'}</span>`;
  const status = finalStatus();
  const result = $('result');
  if (status === true) {
    result.className = 'result-box accepted';
    result.innerHTML = '<span class="result-symbol">✓</span><div><b>ACCEPTED</b><small>String diterima oleh finite state machine.</small></div>';
  } else if (status === false) {
    result.className = 'result-box rejected';
    result.innerHTML = '<span class="result-symbol">×</span><div><b>REJECTED</b><small>String tidak diterima oleh finite state machine.</small></div>';
  } else {
    result.className = 'result-box neutral';
    result.innerHTML = '<span class="result-symbol">◌</span><div><b>Simulation in progress</b><small>Jalankan seluruh simbol untuk melihat hasil akhir.</small></div>';
  }
  $('traceCount').textContent = `${ready ? cursor : 0} STEPS`;
  $('traceList').innerHTML = !ready ? '<li class="muted">Riwayat langkah akan muncul di sini.</li>' :
    history.map((snap,i)=>{
      const label = i === 0 ? 'Initial state' : `Read "${escapeHTML(inputSymbols[i-1])}"`;
      const states = snap.states.size ? [...snap.states].map(escapeHTML).join(', ') : '∅';
      return `<li class="${i===cursor?'current':''}">${label} → {${states}}</li>`;
    }).join('');
  renderGraph(ready ? current.states : new Set());
}
function renderGraph(active) {
  if (!machine) return;
  const svg = $('graph');
  const n = machine.states.length;
  const cx = 450, cy = 250;
  const rx = Math.min(330, 100 + n * 34), ry = Math.min(170, 60 + n * 18);
  const pos = {};
  machine.states.forEach((state,i)=>{
    const a = -Math.PI/2 + 2*Math.PI*i/n;
    pos[state] = {x:cx + rx*Math.cos(a), y:cy + ry*Math.sin(a)};
  });
  const grouped = new Map();
  machine.transitions.forEach(t=>{
    const key = `${t.from}|${t.to.join(',')}`;
    if (!grouped.has(key)) grouped.set(key,{from:t.from,to:t.to,labels:[]});
    grouped.get(key).labels.push(t.symbol);
  });
  let html = `<defs>
    <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#a0aabe"/></marker>
    <marker id="startArrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#6378ed"/></marker>
  </defs><g id="diagramContent" transform="translate(${pan.x} ${pan.y})">`;
  for (const edge of grouped.values()) {
    for (const target of edge.to) {
      const a = pos[edge.from], b = pos[target];
      if (edge.from === target) {
        html += `<path class="edge" marker-end="url(#arrow)" d="M ${a.x-13} ${a.y-23} C ${a.x-70} ${a.y-105}, ${a.x+70} ${a.y-105}, ${a.x+13} ${a.y-23}"/>`;
        html += `<text class="edge-label" x="${a.x}" y="${a.y-90}" text-anchor="middle">${escapeHTML(edge.labels.join(', '))}</text>`;
      } else {
        const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1, ux=dx/len, uy=dy/len;
        const sx=a.x+ux*27, sy=a.y+uy*27, ex=b.x-ux*29, ey=b.y-uy*29;
        const bend = machine.states.indexOf(edge.from) < machine.states.indexOf(target) ? 17 : -17;
        const mx=(sx+ex)/2-uy*bend, my=(sy+ey)/2+ux*bend;
        html += `<path class="edge" marker-end="url(#arrow)" d="M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}"/>`;
        html += `<text class="edge-label" x="${mx}" y="${my-7}" text-anchor="middle">${escapeHTML(edge.labels.join(', '))}</text>`;
      }
    }
  }
  const start = pos[machine.start];
  html += `<path class="start-arrow" marker-end="url(#startArrow)" d="M ${start.x-76} ${start.y} L ${start.x-32} ${start.y}"/>`;
  machine.states.forEach(state=>{
    const p=pos[state], classes=['node'];
    if (state === machine.start) classes.push('start');
    if (machine.accepts.has(state)) classes.push('accept');
    if (active.has(state)) classes.push('active');
    html += `<g class="${classes.join(' ')}"><circle class="outer" cx="${p.x}" cy="${p.y}" r="25"/>`;
    if (machine.accepts.has(state)) html += `<circle class="inner" cx="${p.x}" cy="${p.y}" r="19"/>`;
    html += `<text x="${p.x}" y="${p.y}">${escapeHTML(state)}</text></g>`;
  });
  html += '</g>';
  svg.innerHTML = html;
}
function loadExample(type) {
  $('machineType').value = type;
  $('definition').value = examples[type];
  $('testString').value = type === 'DFA' ? 'aabb' : 'bab';
  pan = {x:0,y:0};
  buildMachine();
}
$('buildMachine').addEventListener('click', buildMachine);
$('startSimulation').addEventListener('click', startSimulation);
$('forward').addEventListener('click', forward);
$('backward').addEventListener('click', backward);
$('runAll').addEventListener('click', runAll);
$('exampleDFA').addEventListener('click',()=>loadExample('DFA'));
$('exampleNFA').addEventListener('click',()=>loadExample('NFA'));
$('clearDefinition').addEventListener('click',()=>{
  $('definition').value='';
  machine=null; history=[]; cursor=0;
  ['statStates','statAlphabet','statAccept','statTransitions'].forEach(id=>$(id).textContent='—');
  $('diagramCount').textContent='0 NODES';
  $('graph').innerHTML='<text x="450" y="250" text-anchor="middle" class="empty-graph">Build machine untuk menampilkan diagram</text>';
  notify('Editor dikosongkan. Masukkan definisi mesin baru.');
  updateSimulation();
});
$('fitGraph').addEventListener('click',()=>{pan={x:0,y:0};if(machine)renderGraph(history.length?history[cursor].states:new Set());});
$('testString').addEventListener('keydown',e=>{if(e.key==='Enter')startSimulation();});
$('machineType').addEventListener('change',()=>{if($('definition').value.trim())buildMachine();});

// Drag untuk menggeser area diagram.
$('graph').addEventListener('pointerdown',e=>{
  pointer={x:e.clientX,y:e.clientY};
  $('graph').setPointerCapture(e.pointerId);
});
$('graph').addEventListener('pointermove',e=>{
  if(!pointer || !machine) return;
  const rect=$('graph').getBoundingClientRect();
  pan.x += (e.clientX-pointer.x)*900/rect.width;
  pan.y += (e.clientY-pointer.y)*500/rect.height;
  pointer={x:e.clientX,y:e.clientY};
  renderGraph(history.length?history[cursor].states:new Set());
});
$('graph').addEventListener('pointerup',()=>{pointer=null;});
$('graph').addEventListener('pointercancel',()=>{pointer=null;});

loadExample('DFA');
