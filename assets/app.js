const root = document.querySelector('#app');
const topicPage = document.body.dataset.page === 'topic';
const home = topicPage ? '../index.html' : 'index.html';
const topicLink = topic => `${topicPage ? '' : 'topics/'}${topic.id}.html`;
const storage = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(`academy-${key}`)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(`academy-${key}`, JSON.stringify(value)); }
    catch { /* The simulator still works in memory with storage disabled. */ }
  }
};
const awards = storage.get('awards', {});
const has = id => Object.hasOwn(awards, id);
const count = level => (level === undefined ? topics : curriculum[level]).filter(topic => has(topic.id)).length;
const progress = () => Math.round(count() / topics.length * 100);
const xp = () => Object.values(awards).reduce((total, points) => total + points, 0);
const track = percent => `<div class="track" role="progressbar" aria-label="Completion" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>`;
const nav = [
  ['home', '⌂', 'Overview'], ['roadmap', '◇', 'Learning Roadmap'], ['playground', '>_', 'API Playground'],
  ['missions', '⚑', 'Missions'], ['project', '▤', 'Project Simulation'], ['progress', '☆', 'My Progress']
];
function navLink([id, icon, label], current) {
  return `<a href="${home}${id === 'home' ? '' : '#' + id}" class="${current === id ? 'active' : ''}" ${current === id ? 'aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${label}</a>`;
}
function renderFrame(current, content) {
  const label = nav.find(([id]) => id === current)?.[2] ?? 'Lesson';
  root.innerHTML = `<div class="layout"><aside class="sidebar" id="sidebar">
    <a class="brand" href="${home}"><span class="chip" aria-hidden="true">V</span><span class="wordmark">smart<b>V</b>dev<small>BACKEND ACADEMY</small></span></a>
    <nav class="nav" aria-label="Academy"><p class="nav-label">LEARNING</p>${nav.slice(0,3).map(item => navLink(item,current)).join('')}
    <p class="nav-label">PRACTICE</p>${nav.slice(3,5).map(item => navLink(item,current)).join('')}
    <p class="nav-label">PROFILE</p>${navLink(nav[5],current)}</nav>
    <div class="sidebar-foot"><b>Learning progress</b><span data-count>${count()} of ${topics.length} lessons</span><div data-track>${track(progress())}</div></div>
    </aside><main><header class="topbar"><div class="crumb"><button class="menu-toggle" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="Toggle navigation">☰</button>Academy / <strong>${label}</strong></div><div class="top-meta"><span class="xp" data-xp>ϟ ${xp()} XP</span><span class="avatar" aria-label="Learner profile">SV</span></div></header>
    <div class="content">${content}<footer class="footer">smartVdev Backend Academy · Learn by doing</footer></div></main></div>`;
  const menu = root.querySelector('.menu-toggle');
  const sidebar = root.querySelector('#sidebar');
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', sidebar.classList.toggle('open'));
  });
  sidebar.addEventListener('click', event => {
    if (event.target.closest('a')) {
      sidebar.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
    }
  });
}
function award(id, points) {
  if (has(id)) return;
  awards[id] = points;
  storage.set('awards', awards);
  root.querySelector('[data-xp]').textContent = `ϟ ${xp()} XP`;
  root.querySelector('[data-count]').textContent = `${count()} of ${topics.length} lessons`;
  root.querySelector('[data-track]').innerHTML = track(progress());
}
const pageHead = (label, title, description) => `<header class="page-head"><p class="eyebrow">${label}</p><h1>${title}</h1><p class="muted">${description}</p></header>`;
function levelCards() {
  return levels.map(([title, description, icon, difficulty], index) => {
    const total = curriculum[index].length;
    return `<a class="card level-card" href="#roadmap/${index+1}">
      <div class="card-top"><span class="level-icon" aria-hidden="true">${icon}</span><span class="tag">${difficulty}</span></div>
      <h3>${title}</h3><p class="muted">${description}</p>
      <div class="spread"><span>Level ${String(index+1).padStart(2,'0')} · ${total} lessons</span><strong>${count(index)}/${total} ↗</strong></div>${track(Math.round(count(index)/total*100))}
    </a>`;
  }).join('');
}
function overview() {
  const next = topics.find(topic => !has(topic.id));
  return `<section class="hero"><div><p class="eyebrow">● &nbsp; THE BACKEND LEARNING PATH</p>
    <h1>Learn backend.<br><span>Build with FastAPI.</span></h1>
    <p>Follow a request from the browser to the database. Learn the concepts, send requests in the playground, and put your skills to work in a project.</p>
    <div class="actions"><a class="button primary" href="${next ? topicLink(next) : '#missions'}">${count() ? (next ? 'Continue learning' : 'Take assessment') : 'Start learning'} <span aria-hidden="true">→</span></a><a class="button secondary" href="#playground">>_ &nbsp; API Playground</a></div>
    </div><div class="terminal" aria-label="Example API response"><div class="terminal-header"><span class="dots" aria-hidden="true">●●●</span><span>employee_api.py</span></div>
    <pre><span>from</span> fastapi <span>import</span> FastAPI

app = FastAPI()

<span>@app.get</span>("/employees")
<span>def</span> list_employees():
    <span>return</span> {"employees": ["Mira", "Dev"]}</pre><div class="terminal-footer">●  200 OK &nbsp;·&nbsp; GET /employees</div></div></section>
    <section class="stats" aria-label="Academy summary">
      <div class="stat"><span class="stat-icon" aria-hidden="true">◇</span><div><b>6 levels</b><small>Learning path</small></div></div>
      <div class="stat"><span class="stat-icon" aria-hidden="true">▤</span><div><b>${topics.length} lessons</b><small>From fundamentals to production</small></div></div>
      <div class="stat"><span class="stat-icon" aria-hidden="true">ϟ</span><div><b>${xp()} XP</b><small>Your earned experience</small></div></div>
    </section><section><div class="section-head"><div><p class="eyebrow">Curriculum</p><h2>Learning Roadmap</h2><p class="muted">Start with the web and work your way to production.</p></div><a class="button secondary" href="#roadmap">View all levels →</a></div><div class="level-grid">${levelCards()}</div></section>`;
}
function roadmap(selected) {
  return pageHead('Curriculum','Learning Roadmap','Follow the levels in order or jump to a topic you want to practice.') +
    `<div class="stack">${curriculum.map((section,index) => `<details class="card" ${index+1 === selected || (!selected && index===0) ? 'open' : ''}>
      <summary>Level ${index+1} · ${levels[index][0]} <span class="tag">${count(index)}/${section.length} complete</span></summary>
      <div class="topic-list">${section.map((topic,position) => `<a href="${topicLink(topic)}"><span>${String(position+1).padStart(2,'0')} &nbsp; ${topic.title}</span><span>${has(topic.id) ? '✓' : '→'}</span></a>`).join('')}</div>
    </details>`).join('')}</div>`;
}
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function questionMarkup(topic, index) {
  const answers = index % 2 ? [topic.correct, topic.incorrect] : [topic.incorrect, topic.correct];
  return `<p><strong>${escapeHTML(topic.question)}</strong></p><div class="answer-list">${answers.map(answer => `<button type="button" class="answer" data-right="${answer === topic.correct}" aria-pressed="false">${escapeHTML(answer)}</button>`).join('')}</div><p class="feedback" aria-live="polite"></p>`;
}
function bindQuestion(container, topic, onCorrect, onChoice = () => {}) {
  const buttons = [...container.querySelectorAll('.answer')];
  buttons.forEach(button => button.addEventListener('click', () => {
    const correct = button.dataset.right === 'true';
    buttons.forEach(choice => {
      choice.classList.toggle('selected', choice === button);
      choice.setAttribute('aria-pressed', choice === button);
    });
    container.querySelector('.feedback').textContent = correct ? `Correct. ${topic.explanation}` : `Try again. Think of this example. ${topic.analogy}`;
    onChoice(correct);
    if (correct) onCorrect();
  }));
}
function lesson(topic) {
  if (!topic) return renderFrame('roadmap', roadmap());
  const position = topics.indexOf(topic);
  const previous = topics[position-1];
  const next = topics[position+1];
  const [sourceTitle, url] = sources[topic.level];
  renderFrame('roadmap', pageHead(`Level ${topic.level+1} / ${levels[topic.level][0]}`, topic.title, topic.explanation) + `
    <div class="lesson-grid">
      <section class="card"><h2>Think of it this way</h2><p>${escapeHTML(topic.analogy)}</p></section>
      <section class="card sticky-note"><h2>Why it matters</h2><p>${escapeHTML(topic.pitfall)}</p></section>
      <section class="card wide"><h2>In practice</h2><pre class="code">${escapeHTML(topic.code)}</pre><a class="inline-link" href="${url}" target="_blank" rel="noreferrer">${sourceTitle} ↗</a></section>
      <section class="card wide" id="quiz"><h2>Knowledge check <span class="tag" id="lesson-award">${has(topic.id) ? '✓ Completed' : '+20 XP'}</span></h2>${questionMarkup(topic,position)}</section>
    </div>
    <nav class="actions" aria-label="Lesson navigation">${previous ? `<a class="button secondary" href="${topicLink(previous)}">← Previous</a>` : ''}<a class="button secondary" href="${home}#roadmap/${topic.level+1}">Roadmap</a><a class="button primary" href="${next ? topicLink(next) : home+'#missions'}">${next ? 'Next lesson' : 'Try the final assessment'} →</a></nav>`);
  bindQuestion(root.querySelector('#quiz'),topic, () => {
    award(topic.id,20);
    root.querySelector('#lesson-award').textContent = '✓ Completed';
  });
}
function playground() {
  renderFrame('playground', pageHead('Practice lab','API Playground','Send requests to a simulated employee API. The browser runs the entire demo. Python and FastAPI code are shown for learning and are not executed.') + labMarkup());
  bindLab();
}
const projectSteps = [
  { title:'Inspect the directory', hint:'Send GET /employees and check the returned rows.', match:(result,method,path) => method === 'GET' && path === '/employees' && result.status === 200 },
  { title:'Onboard an employee', hint:'Send POST /employees with a name and role, then find the new ID in the response.', match:(result,method,path) => method === 'POST' && path === '/employees' && result.status === 201 },
  { title:'Update the new employee', hint:'Send PATCH /employees/{id} for the new ID using a role field.', match:(result,method,_path,id) => method === 'PATCH' && result.status === 200 && result.data.id === id }
];
function project() {
  const saved = storage.get('project', {step:0,id:null});
  const summary = () => `<ol>${projectSteps.map((step,index) => `<li><strong>${index < saved.step ? '✓ ' : ''}${step.title}</strong>${index === saved.step ? ` — ${step.hint}` : ''}</li>`).join('')}</ol><p class="feedback">${saved.step === projectSteps.length ? 'Project complete · +120 XP' : `Step ${saved.step+1} of ${projectSteps.length}${saved.id ? ` · Employee #${saved.id}` : ''}`}</p>`;
  renderFrame('project', pageHead('End-to-end project','Employee Management API','Practice onboarding an employee and inspect the client, API, service, repository, and database stages. All data and operations are simulated in this browser.') + `<section class="card" id="project-goals" aria-live="polite">${summary()}</section><div class="actions"></div>` + labMarkup());
  bindLab((result,method,path) => {
    const step = projectSteps[saved.step];
    if (!step || !step.match(result,method,path,saved.id)) return;
    if (saved.step === 1) saved.id = result.data.id;
    saved.step++;
    storage.set('project',saved);
    root.querySelector('#project-goals').innerHTML = summary();
    if (saved.step === projectSteps.length) award('project',120);
  });
  root.querySelector('#reset-db').addEventListener('click',() => {
    if (saved.step === projectSteps.length) return;
    Object.assign(saved,{step:0,id:null});
    storage.set('project',saved);
    root.querySelector('#project-goals').innerHTML = summary();
  });
}
const assessment = [topics[12],curriculum[1][5],curriculum[2][13],curriculum[3][2],curriculum[4][6],curriculum[5][4]];
function missionHub() {
  renderFrame('missions',pageHead('Practice','Missions','Earn XP by ordering the lifecycle, debugging an API request, and completing a six-question assessment.') + `
    <div class="stack">
    <section class="card"><h2>Put the request in order <span class="tag">+50 XP</span></h2><p class="muted">Drag each stage onto another to move it. You can also use the arrow buttons.</p><div id="order-list"></div>
    <button class="button primary" id="check-order" type="button">Check order</button><p class="feedback" id="order-feedback" aria-live="polite">${has('order') ? '✓ Mission completed' : ''}</p></section>
    <section class="card"><h2>Fix the failing request <span class="tag">+70 XP</span></h2><p>The create request starts with an empty name and a missing role. Send it to see the failure, then fix the JSON and create a record.</p><p class="feedback" id="debug-feedback" aria-live="polite">${has('debug') ? '✓ Mission completed' : ''}</p>${labMarkup()}</section>
    <section class="card" id="assessment"><h2>Final assessment <span class="tag">+150 XP</span></h2><p class="muted">Answer one question from each level. Your best submitted score stays on this device.</p>${assessment.map((topic,index) => `<section class="card" data-question="${index}"><p class="eyebrow">Level ${index+1}</p>${questionMarkup(topic,index+1)}</section>`).join('')}
    <div class="actions"><button class="button primary" id="grade" type="button">Submit assessment</button></div><p class="feedback" id="grade-feedback" aria-live="polite"></p></section>
    </div>`);
  const order = [2,0,5,4,1,7,3,6];
  const list = root.querySelector('#order-list');
  function move(from,to) {
    if (from < 0 || from >= order.length || to < 0 || to >= order.length || from === to) return;
    order.splice(to,0,order.splice(from,1)[0]);
    drawOrder();
  }
  function drawOrder() {
    list.innerHTML = order.map((index,position) => `<div class="drag-row" data-position="${position}"><span class="tag">${position+1}</span>
      <span class="button secondary" draggable="true">${stages[index][0]}</span>
      <button class="button secondary" type="button" data-offset="-1" aria-label="Move ${stages[index][0]} up" ${position===0?'disabled':''}>↑</button>
      <button class="button secondary" type="button" data-offset="1" aria-label="Move ${stages[index][0]} down" ${position===order.length-1?'disabled':''}>↓</button></div>`).join('');
  }
  drawOrder();
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-offset]');
    if (!button) return;
    const from = Number(button.closest('[data-position]').dataset.position);
    const to = from+Number(button.dataset.offset);
    move(from,to);
    const row = list.querySelector(`[data-position="${to}"]`);
    (row.querySelector(`[data-offset="${button.dataset.offset}"]:enabled`) ?? row.querySelector('button:enabled'))?.focus();
  });
  list.addEventListener('dragstart',event => event.dataTransfer.setData('text/plain',event.target.closest('[data-position]').dataset.position));
  list.addEventListener('dragover',event => {
    const row = event.target.closest('[data-position]');
    if (!row) return;
    event.preventDefault();
    row.classList.add('drop-target');
  });
  list.addEventListener('dragleave',event => {
    const row = event.target.closest('[data-position]');
    if (row && !row.contains(event.relatedTarget)) row.classList.remove('drop-target');
  });
  list.addEventListener('drop',event => {
    event.preventDefault();
    const value = event.dataTransfer.getData('text/plain');
    const row = event.target.closest('[data-position]');
    if (row && /^\d+$/.test(value)) move(Number(value),Number(row.dataset.position));
    list.querySelectorAll('.drop-target').forEach(target => target.classList.remove('drop-target'));
  });
  root.querySelector('#check-order').addEventListener('click',() => {
    const success = order.every((stage,index) => stage===index);
    root.querySelector('#order-feedback').textContent = success ? 'Correct. The response returns after the database operation. +50 XP for first completion.' : 'Try again. Start with the client, route the request, and validate before changing data.';
    if (success) award('order',50);
  });
  let sawError = false;
  bindLab((result,method,path) => {
    if (method !== 'POST' || path !== '/employees') return;
    if (result.status === 422) sawError = true;
    if (sawError && result.status === 201) {
      award('debug',70);
      root.querySelector('#debug-feedback').textContent = 'Fixed. Validation accepted your payload and the database inserted a record.';
    }
  },5);
  const choices = new Map();
  assessment.forEach((topic,index) => bindQuestion(root.querySelector(`[data-question="${index}"]`),topic,() => {},correct => choices.set(index,correct)));
  root.querySelector('#grade').addEventListener('click',() => {
    const feedback = root.querySelector('#grade-feedback');
    if (choices.size !== assessment.length) {
      feedback.textContent = 'Answer each question before submitting.';
      return;
    }
    const score = [...choices.values()].filter(Boolean).length;
    storage.set('assessment',Math.max(score,storage.get('assessment',0)));
    feedback.textContent = `You scored ${score}/${assessment.length}. ${score === assessment.length ? 'Assessment passed.' : 'Review the explanations and try again.'}`;
    if (score === assessment.length) award('assessment',150);
  });
}
function profile() {
  const badges = [
    ['First Steps',count() > 0,'Complete your first lesson'],
    ['Level Finisher',curriculum.some((section,index) => count(index) === section.length),'Complete every lesson in any level'],
    ['Lifecycle Mapper',has('order'),'Order the request lifecycle'],
    ['API Debugger',has('debug'),'Fix a failing request'],
    ['Project Builder',has('project'),'Complete the employee project'],
    ['Backend Graduate',has('assessment'),'Pass the final assessment']
  ];
  const best = storage.get('assessment',null);
  return pageHead('Profile','My Progress','Track your lessons, milestones, and scores. Progress is stored in this browser.') + `
  <div class="card"><div class="spread"><h2>${count()} of ${topics.length} complete</h2><span class="xp">${xp()} XP</span></div>${track(progress())}<p class="muted">Final assessment best · ${best === null ? 'Awaiting submission' : best + '/' + assessment.length}</p></div>
  <div class="actions"></div><div class="level-grid">${badges.map(([label,earned,description]) => `<div class="card"><span class="tag">${earned ? '✓ Earned' : 'Locked'}</span><h3>${label}</h3><p class="muted">${description}</p></div>`).join('')}</div>`;
}
function route() {
  if (topicPage) {
    lesson(topics.find(topic => topic.id === document.body.dataset.topic));
    return;
  }
  const [name,parameter] = location.hash.slice(1).split('/');
  if (name === 'playground') playground();
  else if (name === 'missions') missionHub();
  else if (name === 'project') project();
  else if (name === 'roadmap') renderFrame(name,roadmap(Number(parameter)));
  else if (name === 'progress') renderFrame(name,profile());
  else renderFrame('home',overview());
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',event => {
  if (!event.persisted) return;
  Object.keys(awards).forEach(key => delete awards[key]);
  Object.assign(awards,storage.get('awards',{}));
  route();
});
route();
