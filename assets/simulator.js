const stages = [
  ['Client','A person or program starts the operation. In this lab, the playground is the client.'],
  ['API Request','The client sends a method, path, headers and any JSON body.'],
  ['Route','The router matches the method and path to an operation.'],
  ['Validation','The API checks credentials, request format, and input requirements.'],
  ['Service Layer','The service applies rules for the requested employee operation.'],
  ['Repository','The repository translates the operation into a storage action.'],
  ['Database','The lab reads or updates employee records in browser storage.'],
  ['Response','The client receives a status and any response body.']
];
const seed = [{id:1,name:'Mira Patel',role:'Engineer'},{id:2,name:'Dev Rao',role:'Designer'},{id:3,name:'Asha Singh',role:'Engineer'}];
let employeeDB = null;
let limitedRequests = [];
const statusNames = {200:'OK',201:'Created',204:'No Content',400:'Bad Request',401:'Unauthorized',404:'Not Found',405:'Method Not Allowed',415:'Unsupported Media Type',422:'Unprocessable Content',429:'Too Many Requests'};
const samples = [
  ['List employees','GET','/employees','',''],
  ['Create employee','POST','/employees','{"name":"Riya Shah","role":"Engineer"}','Content-Type: application/json'],
  ['Replace employee','PUT','/employees/1','{"name":"Mira Patel","role":"Lead"}','Content-Type: application/json'],
  ['Update role','PATCH','/employees/1','{"role":"Lead Engineer"}','Content-Type: application/json'],
  ['Delete employee','DELETE','/employees/3','',''],
  ['Try validation','POST','/employees','{"name":""}','Content-Type: application/json'],
  ['Try authentication','GET','/private/employees','',''],
  ['Authorized request','GET','/private/employees','','Authorization: Bearer academy-demo'],
  ['Try rate limiting','GET','/limited/employees','','']
];
function resetDatabase() {
  employeeDB = {rows:structuredClone(seed),nextId:4};
  limitedRequests = [];
  storage.set('employees', employeeDB);
}
// Return after the failed stage so the trace never implies a rejected request touched storage.
function simulate(method, endpoint, rawHeaders, rawBody) {
  employeeDB ??= storage.get('employees', {rows:structuredClone(seed),nextId:4});
  const trace = [[0,'Client prepared request'],[1,`${method} ${endpoint}`]];
  const respond = (status, data, headers = {}) => {
    if (data !== null) headers['Content-Type'] = 'application/json';
    trace.push([7,`Responded with ${status} ${statusNames[status]}`]);
    return {status, data, headers, trace};
  };
  const fail = (status, detail) => respond(status,{detail});
  if (!/^\/(?!\/)/.test(endpoint)) return fail(400,'Enter a relative API path beginning with one slash.');
  const url = new URL(endpoint, 'https://academy.invalid');
  trace.push([2,`Match ${url.pathname}`]);
  const route = url.pathname.match(/^\/(?:(private|limited)\/)?employees(?:\/(\d+))?\/?$/);
  if (!route) return fail(404,'No route matches this path.');
  const [,mode,parameter] = route;
  const id = parameter === undefined ? null : Number(parameter);
  const allowed = id === null ? ['GET','POST'] : ['GET','PUT','PATCH','DELETE'];
  if (!allowed.includes(method)) return respond(405,{detail:'This method is not supported for this path.'},{Allow:allowed.join(', ')});
  trace.push([3,'Validate headers and input']);
  const headers = new Map();
  for (const line of rawHeaders.split('\n').filter(line => line.trim())) {
    const boundary = line.indexOf(':');
    if (boundary < 1 || !/^[\w-]+$/.test(line.slice(0,boundary).trim())) return fail(400,'Use one Name: value header per line.');
    headers.set(line.slice(0,boundary).trim().toLowerCase(),line.slice(boundary+1).trim());
  }
  if (mode === 'private' && headers.get('authorization') !== 'Bearer academy-demo') {
    return respond(401,{detail:'Send Authorization: Bearer academy-demo to access this simulated route.'},{'WWW-Authenticate':'Bearer'});
  }
  if (mode === 'limited') {
    const now = Date.now();
    limitedRequests = limitedRequests.filter(time => now-time < 15000);
    if (limitedRequests.length >= 3) {
      return respond(429,{detail:'This route allows three requests per 15 seconds.'},{'Retry-After':String(Math.ceil((15000-(now-limitedRequests[0]))/1000))});
    }
    limitedRequests.push(now);
  }
  const writes = ['POST','PUT','PATCH'].includes(method);
  const fields = {};
  if (writes) {
    if (headers.has('content-type') && headers.get('content-type').split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415,'Use application/json for an employee body.');
    let body;
    try { body = JSON.parse(rawBody); }
    catch { return fail(400,'The body must contain valid JSON.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(422,'Send one employee JSON object.');
    if (Object.keys(body).some(key => !['name','role'].includes(key))) return fail(422,'The editable fields are name and role.');
    for (const key of ['name','role']) {
      if (method === 'PATCH' && !Object.hasOwn(body,key)) continue;
      if (typeof body[key] !== 'string' || !body[key].trim() || body[key].length > 80) return fail(422,`${key} must be a non-empty string of up to 80 characters.`);
      fields[key] = body[key].trim();
    }
    if (!Object.keys(fields).length) return fail(422,'Supply at least one field to update.');
  }
  const limit = url.searchParams.get('limit');
  const offset = url.searchParams.get('offset');
  const sort = url.searchParams.get('sort');
  if ((limit !== null && (!/^\d+$/.test(limit) || +limit < 1 || +limit > 100)) ||
      (offset !== null && (!/^\d+$/.test(offset) || !Number.isSafeInteger(+offset))) ||
      (sort !== null && !['name','role','id'].includes(sort))) return fail(422,'Use limit 1–100, offset 0 or higher, and sort name, role, or id.');
  trace.push([4,`Apply the ${method} employee operation`],[5,`Prepare ${{GET:'SELECT',POST:'INSERT',PUT:'UPDATE',PATCH:'UPDATE',DELETE:'DELETE'}[method]} against employees`]);
  const rows = employeeDB.rows;
  if (method === 'POST') {
    const employee = {id:employeeDB.nextId++,...fields};
    rows.push(employee);
    storage.set('employees',employeeDB);
    trace.push([6,`INSERT employee #${employee.id}; commit`]);
    return respond(201,employee,{Location:`/employees/${employee.id}`});
  }
  if (id === null) {
    const role = url.searchParams.get('role');
    const result = rows.filter(row => role === null || row.role.toLowerCase() === role.toLowerCase());
    if (sort) result.sort((a,b) => sort === 'id' ? a.id-b.id : a[sort].localeCompare(b[sort]));
    const start = Number(offset ?? 0);
    const page = result.slice(start,start+Number(limit ?? 10));
    trace.push([6,`SELECT returned ${page.length} employee rows`]);
    return respond(200,page);
  }
  const index = rows.findIndex(row => row.id === id);
  if (index < 0) {
    trace.push([6,`SELECT found no employee #${id}`]);
    return fail(404,'Employee not found.');
  }
  if (method === 'GET') {
    trace.push([6,`SELECT employee #${id}`]);
    return respond(200, rows[index]);
  }
  if (method === 'DELETE') rows.splice(index,1);
  else rows[index] = {id,...(method === 'PUT' ? fields : {...rows[index],...fields})};
  storage.set('employees',employeeDB);
  trace.push([6,`${method === 'DELETE' ? 'DELETE' : 'UPDATE'} employee #${id}; commit`]);
  return method === 'DELETE' ? respond(204,null) : respond(200,rows[index]);
}
function flowMarkup(id) {
  return `<div id="${id}"><div class="flow" aria-label="Request stages">${stages.map(([name],index) => `<button type="button" data-stage="${index}" aria-pressed="false">${index+1}. ${name}</button>`).join('')}</div><p class="muted" data-stage-detail aria-live="polite">Select a stage to see its role.</p></div>`;
}
function bindFlow(container) {
  const buttons = [...container.querySelectorAll('[data-stage]')];
  const detail = container.querySelector('[data-stage-detail]');
  const select = index => {
    buttons.forEach((button,i) => {
      button.classList.toggle('selected', i === index);
      button.setAttribute('aria-pressed', i === index);
    });
    detail.textContent = stages[index][1];
  };
  buttons.forEach((button,index) => button.addEventListener('click',() => select(index)));
  return (index, reset = false) => {
    if (reset) buttons.forEach(button => button.classList.remove('visited'));
    buttons[index].classList.add('visited');
    select(index);
  };
}
function labMarkup() {
  return `<div class="lab-grid">
    <form class="card" id="request"><h2>Request</h2><div class="field"><label for="example">Load an example</label><select id="example">${samples.map(([name],i) => `<option value="${i}">${name}</option>`).join('')}</select></div>
    <div class="request-line"><div class="field"><label for="method">Method</label><select id="method">${['GET','POST','PUT','PATCH','DELETE'].map(method => `<option>${method}</option>`).join('')}</select></div>
    <div class="field"><label for="endpoint">Endpoint URL</label><input id="endpoint" required value="/employees"></div></div>
    <div class="field"><label for="headers">Headers</label><textarea id="headers" rows="2" placeholder="Content-Type: application/json"></textarea></div>
    <div class="field"><label for="payload">JSON body</label><textarea id="payload" rows="4" placeholder='{ "name": "Mira", "role": "Engineer" }'></textarea></div>
    <button class="button primary" type="submit">Send request →</button> <button class="button secondary" type="button" id="reset-db">Reset demo data</button><p id="lab-note" class="feedback" aria-live="polite"></p></form>
    <section class="card"><div class="spread"><h2>Response</h2><span class="tag" id="status" aria-live="polite">Ready</span></div><pre class="code" id="output">Send a request to see the response.</pre><h3>Response headers</h3><pre class="code" id="response-headers">—</pre></section>
    <section class="card wide"><h2>Request lifecycle</h2>${flowMarkup('request-flow')}<h3>Server log</h3><pre class="code logs" id="logs">No requests sent.</pre></section>
  </div>`;
}
function bindLab(onResult = () => {}, preset = 0) {
  const field = id => root.querySelector('#'+id);
  const form = field('request');
  const setSample = index => {
    const [,method,url,body,headers] = samples[index];
    field('method').value = method;
    field('endpoint').value = url;
    field('payload').value = body;
    field('headers').value = headers;
  };
  field('example').value = preset;
  setSample(preset);
  field('example').addEventListener('change', event => setSample(Number(event.target.value)));
  const visit = bindFlow(field('request-flow'));
  let sequence = 0;
  const clear = () => {
    sequence++;
    form.querySelector('button[type="submit"]').disabled = false;
    root.querySelectorAll('.flow button').forEach(button => {
      button.classList.remove('visited','selected');
      button.setAttribute('aria-pressed','false');
    });
    field('request-flow').querySelector('[data-stage-detail]').textContent = 'Select a stage to see its role.';
    field('logs').textContent = 'No requests sent.';
    field('output').textContent = 'Send a request to see the response.';
    field('response-headers').textContent = '—';
    field('status').textContent = 'Ready';
  };
  field('reset-db').addEventListener('click', () => {
    resetDatabase();
    clear();
    field('lab-note').textContent = 'Employee records restored to the starting data.';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const run = ++sequence;
    field('lab-note').textContent = '';
    field('status').textContent = 'Sending…';
    const send = form.querySelector('button[type="submit"]');
    send.disabled = true;
    const start = performance.now();
    const method = field('method').value;
    const endpoint = field('endpoint').value.trim();
    let result;
    try { result = simulate(method,endpoint,field('headers').value,field('payload').value); }
    catch {
      result = {status:400,data:{detail:'The endpoint could not be parsed.'},headers:{},trace:[[0,'Client prepared request'],[7,'The endpoint was invalid']]};
    }
    let log = '';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const [position,[index,entry]] of result.trace.entries()) {
      if (!reduced) await new Promise(resolve => setTimeout(resolve,65));
      if (!form.isConnected || run !== sequence) return;
      visit(index,position === 0);
      log += `[${stages[index][0]}] ${entry}\n`;
      field('logs').textContent = log;
      field('logs').scrollTop = field('logs').scrollHeight;
    }
    const elapsed = Math.round(performance.now()-start);
    field('status').textContent = `${result.status} ${statusNames[result.status]} · ${elapsed} ms demo`;
    field('output').textContent = result.data === null ? '(No response body)' : JSON.stringify(result.data,null,2);
    field('response-headers').textContent = Object.entries(result.headers).map(([key,value]) => `${key}: ${value}`).join('\n') || '—';
    send.disabled = false;
    onResult(result,method,endpoint);
  });
}
