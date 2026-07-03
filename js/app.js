const store = {
  business: JSON.parse(localStorage.getItem('af_business') || '{}'),
  knowledge: JSON.parse(localStorage.getItem('af_knowledge') || '[]'),
  leads: JSON.parse(localStorage.getItem('af_leads') || '[]'),
  appointments: JSON.parse(localStorage.getItem('af_appointments') || '[]'),
  history: JSON.parse(localStorage.getItem('af_history') || '[]'),
  currentChat: []
};

const $ = (id) => document.getElementById(id);
const save = () => {
  localStorage.setItem('af_business', JSON.stringify(store.business));
  localStorage.setItem('af_knowledge', JSON.stringify(store.knowledge));
  localStorage.setItem('af_leads', JSON.stringify(store.leads));
  localStorage.setItem('af_appointments', JSON.stringify(store.appointments));
  localStorage.setItem('af_history', JSON.stringify(store.history));
};
const toast = (msg) => { const t=$('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2200); };
const now = () => new Date().toLocaleString();

function showView(id){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active', n.dataset.view===id));
  $(id).classList.add('active');
  $('pageTitle').textContent = document.querySelector(`[data-view="${id}"]`)?.textContent || 'Dashboard';
  document.querySelector('.sidebar').classList.remove('open');
  renderAll();
}

document.querySelectorAll('[data-view]').forEach(btn=>btn.addEventListener('click',()=>showView(btn.dataset.view)));
document.querySelectorAll('[data-jump]').forEach(btn=>btn.addEventListener('click',()=>showView(btn.dataset.jump)));
$('menuBtn').addEventListener('click',()=>document.querySelector('.sidebar').classList.toggle('open'));

function seedChat(){
  if(store.currentChat.length) return;
  const business = store.business.businessName || 'your business';
  addMessage('ai', `Hello, thank you for contacting ${business}. I can answer questions, explain services, capture your contact details, and help request an appointment. How can I help today?`);
}
function addMessage(role, text){
  store.currentChat.push({role,text,time:now()});
  renderChat();
}
function renderChat(){
  const log=$('chatLog');
  log.innerHTML = store.currentChat.map(m=>`<div class="message ${m.role}">${escapeHTML(m.text)}<small>${m.time}</small></div>`).join('');
  log.scrollTop = log.scrollHeight;
}
function escapeHTML(str){ return String(str).replace(/[&<>]/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[s])); }

function receptionistReply(input){
  const text = input.toLowerCase();
  const b = store.business;
  const tone = $('toneSelect').value;
  let reply = '';
  if(text.includes('service') || text.includes('offer') || text.includes('do you')){
    reply = `We offer ${b.services || 'professional services customized to the customer needs'}. Would you like me to collect your info so someone can follow up?`;
  } else if(text.includes('price') || text.includes('cost') || text.includes('how much')){
    reply = `${b.pricing || 'Pricing depends on the job details. I can collect your name, phone, email, and project details so the team can send an accurate estimate.'}`;
  } else if(text.includes('hour') || text.includes('open') || text.includes('close')){
    reply = `Our hours are ${b.businessHours || 'currently not set yet'}.`;
  } else if(text.includes('area') || text.includes('location') || text.includes('where')){
    reply = `We serve ${b.serviceArea || 'the local service area listed by the business owner'}.`;
  } else if(text.includes('book') || text.includes('appointment') || text.includes('schedule') || text.includes('tomorrow')){
    const appt = {id:Date.now(), request:input, status:'New Request', created:now()};
    store.appointments.unshift(appt); save();
    reply = `I can help with that. I saved your appointment request. Please send your name, phone number, email, and preferred time so the business can confirm it.`;
  } else if(hasContactInfo(input)){
    const lead = extractLead(input);
    store.leads.unshift(lead); save();
    reply = `Perfect — I captured this lead and saved it to the CRM. A team member can follow up using the contact details provided.`;
  } else if(store.knowledge.length && (text.includes('faq') || text.includes('policy') || text.includes('info'))){
    reply = `Here is what I found in the knowledge base: ${store.knowledge[0].title} — ${store.knowledge[0].body}`;
  } else {
    reply = `I understand. I can help with services, pricing, hours, booking, or capturing your contact details. ${b.bookingRules ? 'Booking note: '+b.bookingRules : ''}`;
  }
  if(tone === 'Fast & Direct') reply = reply.replace('I can help with that. ', '').replace('Perfect — ', 'Done — ');
  if(tone === 'Luxury') reply = 'Absolutely. ' + reply;
  return reply;
}
function hasContactInfo(input){ return /[\w.-]+@[\w.-]+\.\w+/.test(input) || /\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/.test(input); }
function extractLead(input){
  const email = input.match(/[\w.-]+@[\w.-]+\.\w+/)?.[0] || 'Not provided';
  const phone = input.match(/\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/)?.[0] || 'Not provided';
  const name = input.match(/(?:my name is|name is|i am|i'm)\s+([a-zA-Z ]{2,40})/i)?.[1]?.trim() || 'New Lead';
  return {id:Date.now(), name, email, phone, note:input, status:'New', created:now()};
}

$('chatForm').addEventListener('submit', e=>{
  e.preventDefault();
  const input=$('chatInput').value.trim(); if(!input) return;
  addMessage('user', input); $('chatInput').value='';
  setTimeout(()=>{ addMessage('ai', receptionistReply(input)); saveConversation(); renderAll(); }, 350);
});
document.querySelectorAll('.quick-btn').forEach(b=>b.addEventListener('click',()=>{ $('chatInput').value=b.dataset.message; $('chatForm').requestSubmit(); }));
$('newConversationBtn').addEventListener('click',()=>{ store.currentChat=[]; seedChat(); toast('New conversation started'); });
function saveConversation(){
  if(store.currentChat.length < 2) return;
  const summary = store.currentChat.slice(-4).map(m=>`${m.role}: ${m.text}`).join('\n');
  store.history[0] = {id:Date.now(), created:now(), summary, messages:[...store.currentChat]};
  save();
}

$('saveBusinessBtn').addEventListener('click',()=>{
  ['businessName','industry','businessPhone','businessEmail','businessHours','serviceArea','services','pricing','bookingRules'].forEach(id=>store.business[id]=$(id).value.trim());
  save(); toast('Business profile saved'); renderAll();
});
function loadBusiness(){ ['businessName','industry','businessPhone','businessEmail','businessHours','serviceArea','services','pricing','bookingRules'].forEach(id=>$(id).value=store.business[id]||''); }

$('addKnowledgeBtn').addEventListener('click',()=>{
  const title=$('knowledgeTitle').value.trim(), body=$('knowledgeBody').value.trim();
  if(!title || !body) return toast('Add a title and details first');
  store.knowledge.unshift({id:Date.now(),title,body,created:now()}); $('knowledgeTitle').value=''; $('knowledgeBody').value=''; save(); renderAll(); toast('Knowledge added');
});

function renderCards(id, items, type){
  const el=$(id);
  if(!items.length){ el.className='cards-list empty-state'; el.textContent = id==='leadList'?'No leads captured yet.':id==='appointmentList'?'No appointment requests yet.':id==='historyList'?'No history yet.':'No knowledge added yet.'; return; }
  el.className='cards-list';
  el.innerHTML = items.map(item=>{
    if(type==='lead') return `<div class="data-card"><h4>${escapeHTML(item.name)}</h4><p>${escapeHTML(item.phone)} • ${escapeHTML(item.email)}\n${escapeHTML(item.note)}</p><footer><button class="mini-btn">${item.status}</button><button onclick="deleteItem('leads',${item.id})" class="mini-btn danger">Delete</button></footer></div>`;
    if(type==='appointment') return `<div class="data-card"><h4>${escapeHTML(item.status)}</h4><p>${escapeHTML(item.request)}\n${item.created}</p><footer><button onclick="markAppointment(${item.id})" class="mini-btn">Mark Confirmed</button><button onclick="deleteItem('appointments',${item.id})" class="mini-btn danger">Delete</button></footer></div>`;
    if(type==='history') return `<div class="data-card"><h4>Conversation — ${item.created}</h4><p>${escapeHTML(item.summary)}</p><footer><button onclick="deleteItem('history',${item.id})" class="mini-btn danger">Delete</button></footer></div>`;
    return `<div class="data-card"><h4>${escapeHTML(item.title)}</h4><p>${escapeHTML(item.body)}</p><footer><button onclick="deleteItem('knowledge',${item.id})" class="mini-btn danger">Delete</button></footer></div>`;
  }).join('');
}
window.deleteItem=(bucket,id)=>{ store[bucket]=store[bucket].filter(x=>x.id!==id); save(); renderAll(); toast('Deleted'); };
window.markAppointment=(id)=>{ const a=store.appointments.find(x=>x.id===id); if(a)a.status='Confirmed'; save(); renderAll(); toast('Appointment confirmed'); };

$('clearAppointmentsBtn').addEventListener('click',()=>{ store.appointments=[]; save(); renderAll(); });
$('clearHistoryBtn').addEventListener('click',()=>{ store.history=[]; save(); renderAll(); });
$('exportLeadsBtn').addEventListener('click',()=>downloadCSV('answerflow-leads.csv', store.leads));
$('exportAllBtn').addEventListener('click',()=>{
  const blob = new Blob([JSON.stringify(store,null,2)],{type:'application/json'});
  downloadBlob('answerflow-export.json', blob);
});
function downloadCSV(filename, rows){
  const header=['name','phone','email','status','created','note'];
  const csv=[header.join(','),...rows.map(r=>header.map(h=>`"${String(r[h]||'').replaceAll('"','""')}"`).join(','))].join('\n');
  downloadBlob(filename,new Blob([csv],{type:'text/csv'}));
}
function downloadBlob(filename, blob){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=filename; a.click(); URL.revokeObjectURL(a.href); }

function renderAll(){
  $('metricChats').textContent=store.history.length;
  $('metricLeads').textContent=store.leads.length;
  $('metricAppointments').textContent=store.appointments.length;
  $('metricConversion').textContent=store.history.length?Math.round((store.leads.length/store.history.length)*100)+'%':'0%';
  renderCards('knowledgeList', store.knowledge, 'knowledge');
  renderCards('leadList', store.leads, 'lead');
  renderCards('appointmentList', store.appointments, 'appointment');
  renderCards('historyList', store.history, 'history');
  const recent=$('recentActivity');
  if(store.history.length){ recent.className='activity-list cards-list'; recent.innerHTML=store.history.slice(0,3).map(h=>`<div class="data-card"><h4>${h.created}</h4><p>${escapeHTML(h.summary)}</p></div>`).join(''); }
  else { recent.className='activity-list empty-state'; recent.textContent='No conversations yet. Launch the receptionist to test it.'; }
}

loadBusiness(); seedChat(); renderAll();
