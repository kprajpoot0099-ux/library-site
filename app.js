const $=s=>document.querySelector(s), main=$('main'), dlg=$('dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let D, view='Dashboard', F={};
const toast=(m,e)=>{$('#toast').innerHTML=`<div class="${e?'err':''}">${esc(m)}</div>`;setTimeout(()=>$('#toast').innerHTML='',3500)};
const KEY='college-library-v1', iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const ago=n=>iso(new Date(Date.now()-n*864e5)), plus=(s,n)=>new Date(Date.parse(s)+n*864e5).toISOString().slice(0,10);
const BR={CSE:'Computer Science Engineering',IT:'Information Technology',ECE:'Electronics and Communication',EE:'Electrical Engineering',ME:'Mechanical Engineering',CE:'Civil Engineering'};
function seed(){
  const names='Aarav Sharma,Diya Patel,Vivaan Gupta,Ananya Singh,Aditya Verma,Ishita Jain,Arjun Mehta,Kavya Nair,Rohan Das,Priya Iyer,Karan Malhotra,Sneha Reddy,Rahul Yadav,Pooja Mishra,Nikhil Joshi,Riya Kapoor,Aman Khan,Neha Tiwari,Siddharth Rao,Meera Pillai,Harsh Dubey,Tanvi Kulkarni,Yash Chouhan,Simran Kaur,Mohit Saxena,Shreya Ghosh,Varun Bhatt,Anjali Pandey,Imran Ali,Nandini Shukla'.split(',');
  const cats={Programming:'Let Us C|Yashavant Kanetkar;Python Crash Course|Eric Matthes;Clean Code|Robert C. Martin;Head First Java|Kathy Sierra;The C Programming Language|Kernighan and Ritchie;Eloquent JavaScript|Marijn Haverbeke;Effective Java|Joshua Bloch',Engineering:'Operating System Concepts|Silberschatz;Database System Concepts|Korth;Computer Networks|Tanenbaum;Digital Design|Morris Mano;Electrical Machinery|P. S. Bimbhra;Engineering Thermodynamics|P. K. Nag;Surveying|B. C. Punmia;Microelectronic Circuits|Sedra and Smith',Mathematics:'Higher Engineering Mathematics|B. S. Grewal;Advanced Engineering Mathematics|Erwin Kreyszig;Discrete Mathematics|Kenneth Rosen;Linear Algebra|Gilbert Strang;Calculus|James Stewart;Probability and Statistics|S. C. Gupta',Science:'Concepts of Physics|H. C. Verma;A Brief History of Time|Stephen Hawking;Engineering Chemistry|Jain and Jain;The Selfish Gene|Richard Dawkins;Cosmos|Carl Sagan',Literature:'Godaan|Premchand;Pride and Prejudice|Jane Austen;The Guide|R. K. Narayan;Gitanjali|Rabindranath Tagore;Hamlet|William Shakespeare','General Knowledge':'Manorama Yearbook|Mammen Mathew;India Year Book|Publications Division;General Knowledge|Lucent;The Discovery of India|Jawaharlal Nehru;Wings of Fire|A. P. J. Abdul Kalam'};
  const books=[];for(const[c,t]of Object.entries(cats))for(const x of t.split(';')){const[title,author]=x.split('|'),n=books.length+1;books.push({id:n,isbn:'DEMO-'+String(n).padStart(4,'0'),title,author,publisher:'Sample Publisher',category:c,edition:'Standard',year:2010+n%15,total:3+n%5,shelf:c[0]+'-'+n})}
  const students=names.map((name,i)=>{const sem=1+(i*3)%8;return{id:i+1,enrollment:'EN'+(2026001+i),name,email:name.toLowerCase().replace(' ','.')+'@college.example',phone:'90000'+String(i).padStart(5,'0'),branch:Object.keys(BR)[i%6],section:'ABC'[Math.floor(i/6)%3],semester:sem,admitted:(new Date().getFullYear()-Math.floor((sem+1)/2))+'-08-01',status:i%11==10?'Inactive':'Active'}});
  const issues=Array.from({length:60},(_,i)=>{const open=i<14,n=open?(i*2)%31:15+(i*11)%150,issued=ago(n);return{id:i+1,student_id:open?i%10+1:1+(i*7)%30,book_id:open?i+1:1+(i*i)%23,issued,due:plus(issued,14),returned:open?null:plus(issued,3+i%12)}});
  return{books,students,issues,pw:null};
}
let S, authed=false;
try{S=JSON.parse(localStorage.getItem(KEY))}catch{}
S=S||seed();
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].join('.');
const fail=(m,quiet)=>{if(!quiet)toast(m,1);throw Error(m)};
const nextId=l=>Math.max(0,...l.map(x=>x.id))+1;
async function api(url,method='GET',d={}){
  const [name,key]=url.split('/'),id=+key,today=iso(new Date()),open=S.issues.filter(i=>!i.returned);
  if(name=='login'){if(d.username!='librarian'||await sha(d.password)!=(S.pw||await sha('admin123')))fail('Wrong username or password');authed=true;return}
  if(!authed){showLogin();fail('Please log in',true)}
  if(name=='logout'){authed=false;return}
  if(name=='data')return{today,me:{name:'College Librarian',username:'librarian'},branches:Object.entries(BR).map(([code,name])=>({code,name})),
    students:S.students.map(s=>({...s,department:BR[s.branch],year:Math.ceil(s.semester/2)})).sort((a,b)=>a.enrollment.localeCompare(b.enrollment)),
    books:S.books.map(b=>({...b,available:b.total-open.filter(i=>i.book_id==b.id).length})).sort((a,b)=>b.id-a.id),
    issues:S.issues.map(i=>{const s=S.students.find(x=>x.id==i.student_id),b=S.books.find(x=>x.id==i.book_id),late=Math.max(0,(Date.parse(i.returned||today)-Date.parse(i.due))/864e5);return{...i,student:s.name,enrollment:s.enrollment,title:b.title,category:b.category,fine:late*5,status:i.returned?'Returned':late?'Overdue':'Issued'}}).sort((a,b)=>b.issued.localeCompare(a.issued)||b.id-a.id)};
  if(name=='password'){if(await sha(d.old)!=(S.pw||await sha('admin123')))fail('Current password is wrong');if(d.new.length<8)fail('New password needs at least 8 characters');S.pw=await sha(d.new)}
  else if(name=='students'||name=='books'){
    const col=name=='students'?'student_id':'book_id',u=name=='students'?'enrollment':'isbn';
    if(method=='DELETE'){if(open.some(i=>i[col]==id))fail('Return the issued books first');S[name]=S[name].filter(x=>x.id!=id);S.issues=S.issues.filter(i=>i[col]!=id)}
    else{for(const k in d){d[k]=d[k].trim();if(!d[k])fail('Fill in every field')}
      if(S[name].some(x=>x[u]==d[u]&&x.id!=id))fail('That ID or ISBN already exists');
      if(name=='books'){d.total=+d.total;d.year=+d.year;const out=open.filter(i=>i.book_id==id).length;if(!Number.isInteger(d.total)||d.total<out)fail('Total must be a whole number, at least '+out)}else d.semester=+d.semester;
      if(id)Object.assign(S[name].find(x=>x.id==id),d);else S[name].push({...d,id:nextId(S[name])})}}
  else if(name=='issue'){const s=S.students.find(x=>x.enrollment==d.enrollment),b=S.books.find(x=>x.isbn==d.isbn);
    if(!s||s.status!='Active')fail('Choose an active student');if(!b)fail('Choose a book from the list');
    if(d.due<d.issued||d.issued>today)fail('Issue date cannot be in the future or after the due date');
    if(open.filter(i=>i.book_id==b.id).length>=b.total)fail('No copies available');if(open.some(i=>i.book_id==b.id&&i.student_id==s.id))fail('Student already has this book');
    S.issues.push({id:nextId(S.issues),student_id:s.id,book_id:b.id,issued:d.issued,due:d.due,returned:null})}
  else if(name=='return'){const i=open.find(x=>x.id==id);if(!i)fail('Already returned');i.returned=today}
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch{toast('Could not save in this browser',1)}
}
const showLogin=()=>{dlg.close();$('#app').hidden=true;$('#login').hidden=false};
async function load(){D=await api('data');$('#login').hidden=true;$('#app').hidden=false;render()}
async function act(url,method,body,msg){await api(url,method,body);dlg.close();toast(msg);await load()}
const table=(head,rows)=>rows.length?`<table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`:'<p>Nothing found. Try changing the search or filters.</p>';
const card=(title,html)=>`<div class="card"><h3>${title}</h3>${html}</div>`;
const count=(list,key)=>list.reduce((o,x)=>(o[key(x)]=(o[key(x)]||0)+1,o),{});
const bars=o=>{const max=Math.max(1,...Object.values(o));return Object.entries(o).map(([k,v])=>`<div class="bar"><span>${esc(k)}</span><span><i style="display:block;height:100%;width:${v/max*100}%"></i></span>${v}</div>`).join('')||'<p>No data yet</p>'};
const top10=()=>Object.fromEntries(Object.entries(count(D.issues,i=>i.title)).sort((a,b)=>b[1]-a[1]).slice(0,8));
const match=(x,keys)=>keys.some(k=>String(x[k]).toLowerCase().includes((F.q||'').toLowerCase()));
const pick=(key,label,values)=>`<select data-f="${key}"><option value="">${label}</option>${values.map(v=>`<option ${F[key]==v?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
const find=`<input data-f="q" type="search" placeholder="Search">`;
const av=s=>`<span class="av">${esc(s.name[0])}</span>${esc(s.name)}`;
const btn=(a,id,t,c='alt')=>`<button class="${c}" data-a="${a}" data-id="${id}">${t}</button>`;
const loans=list=>table(['Student','Book','Issued','Due','Returned','Status','Fine',''],list.map(i=>[esc(i.student)+' ('+esc(i.enrollment)+')',esc(i.title),i.issued,i.due,i.returned||'-',`<span class="${i.status}">${i.status}</span>`,'₹'+i.fine,i.returned?'':btn('return',i.id,'Return','')]));
const studentTable=l=>table(['Name','Enrollment','Branch','Year / Sem','Section','Books out','Status',''],l.map(s=>[av(s),esc(s.enrollment),s.branch,`${s.year} / ${s.semester}`,s.section,D.issues.filter(i=>i.student_id==s.id&&!i.returned).length,`<span class="${s.status}">${s.status}</span>`,btn('profile',s.id,'View')+btn('students',s.id,'Edit')+btn('dstudents',s.id,'Delete','del')]));
const bookTable=l=>table(['ID','Title','Author','ISBN','Publisher','Category','Edition','Year','Shelf','Available',''],l.map(b=>[b.id,...['title','author','isbn','publisher','category','edition','year','shelf'].map(k=>esc(b[k])),`${b.available} / ${b.total}`,btn('books',b.id,'Edit')+btn('dbooks',b.id,'Delete','del')]));

const pages={
Dashboard(){const open=D.issues.filter(i=>!i.returned),sum=k=>D.books.reduce((n,b)=>n+b[k],0);
  const months={};for(let n=5;n>=0;n--){const d=new Date(D.today.slice(0,7)+'-01');d.setUTCMonth(d.getUTCMonth()-n);const m=d.toISOString().slice(0,7);months[m]=D.issues.filter(i=>i.issued.startsWith(m)).length}
  const events=D.issues.flatMap(i=>[[i.issued,'issued to',i],...(i.returned?[[i.returned,'returned by',i]]:[])]).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,6);
  return `<div class="grid">${[['Total copies',sum('total')],['Students',D.students.length],['Issued',open.length],['Available',sum('available')],['Overdue',open.filter(i=>i.status=='Overdue').length]].map(([k,v])=>`<div class="card">${k}<b class="big">${v}</b></div>`).join('')}</div><div class="grid wide">
  ${card('Book titles by category',bars(count(D.books,b=>b.category)))}${card('Monthly issues',bars(months))}${card('Most borrowed',bars(top10()))}
  ${card('Recent activity',events.map(([d,w,i])=>`<p>${d}: ${esc(i.title)} ${w} ${esc(i.student)}</p>`).join(''))}
  ${card('Recently issued',table(['Book','Student','Date'],D.issues.slice(0,5).map(i=>[esc(i.title),esc(i.student),i.issued])))}
  ${card('Recently added books',table(['Title','Category'],D.books.slice(0,5).map(b=>[esc(b.title),b.category])))}</div>`},
Students(){const l=D.students.filter(s=>match(s,['name','enrollment'])&&['branch','year','semester','section'].every(k=>!F[k]||s[k]==F[k]));
  return `<div class="tools">${find}${pick('branch','All branches',D.branches.map(b=>b.code))}${pick('year','All years',[1,2,3,4])}${pick('semester','All semesters',[1,2,3,4,5,6,7,8])}${pick('section','All sections',['A','B','C'])}${btn('students','','+ Add student','')}</div>`+card(`${l.length} students`,studentTable(l))},
Branches(){return `<div class="grid wide">${D.branches.map(b=>{const l=D.students.filter(s=>s.branch==b.code);return card(`${b.code}: ${b.name}`,`<p>${l.length} students</p>`+['A','B','C'].map(x=>btn('section',b.code+x,`Section ${x}: ${l.filter(s=>s.section==x).length}`)).join(' '))}).join('')}</div>`},
Books(){const l=D.books.filter(b=>match(b,['title','author','isbn'])&&(!F.category||b.category==F.category)&&(!F.stock||(b.available>0)==(F.stock=='Available')));
  return `<div class="tools">${find}${pick('category','All categories',[...new Set(D.books.map(b=>b.category))])}${pick('stock','Any availability',['Available','Unavailable'])}${btn('books','','+ Add book','')}</div>`+card(`${l.length} titles`,bookTable(l))},
'Issue / Return'(){const later=new Date(Date.parse(D.today)+14*864e5).toISOString().slice(0,10);
  return card('Issue a book',`<form id="issue" class="tools"><input name="enrollment" list="sl" placeholder="Student ID" required><input name="isbn" list="bl" placeholder="Book title or ISBN" required><label>Issue date<input type="date" name="issued" value="${D.today}" max="${D.today}" required></label><label>Due date<input type="date" name="due" value="${later}" required></label><button>Confirm issue</button></form><p id="who"></p>
  <datalist id="sl">${D.students.map(s=>`<option value="${esc(s.enrollment)}">${esc(s.name)}</option>`).join('')}</datalist><datalist id="bl">${D.books.filter(b=>b.available>0).map(b=>`<option value="${esc(b.isbn)}">${esc(b.title)}</option>`).join('')}</datalist>`)+`<br><div class="tools">${find}</div>`+card('Books to return',loans(D.issues.filter(i=>!i.returned&&match(i,['student','enrollment','title']))))},
Reports(){const l=D.issues.filter(i=>match(i,['student','enrollment','title'])&&(!F.status||i.status==F.status)&&(!F.month||i.issued.startsWith(F.month)||String(i.returned).startsWith(F.month)));
  const months=[...new Set(D.issues.flatMap(i=>[i.issued,i.returned].filter(Boolean).map(d=>d.slice(0,7))))].sort().reverse();
  return `<div class="tools">${find}${pick('status','All records',['Issued','Overdue','Returned'])}${pick('month','All months',months)}<button data-a="csv">Export CSV</button><button data-a="pdf">Print / save PDF</button></div>`+card(F.month?`${F.month}: ${l.filter(i=>i.issued.startsWith(F.month)).length} issued, ${l.filter(i=>String(i.returned).startsWith(F.month)).length} returned`:'Borrowing history',loans(l))+'<br>'+card('Most borrowed books',bars(top10()))},
Profile(){return card(esc(D.me.name),`<p>Username: ${esc(D.me.username)}</p><h3>Change password</h3><form id="pw"><label>Current password<input type="password" name="old" required></label><label>New password<input type="password" name="new" minlength="8" required></label><button>Change password</button></form>`)},
Search(){return card('Students',studentTable(D.students.filter(s=>match(s,['name','enrollment']))))+'<br>'+card('Books',bookTable(D.books.filter(b=>match(b,['title','author','isbn']))))}
};
const icons={Dashboard:'📊',Students:'🎓',Branches:'🏫',Books:'📘','Issue / Return':'🔁',Reports:'📄',Profile:'👤'};
function render(){
  const a=document.activeElement, f=a?.dataset?.f, pos=f=='q'?a.selectionStart:null;
  $('nav').innerHTML=Object.entries(icons).map(([k,v])=>`<button data-a="nav" data-id="${k}" class="${k==view?'on':''}">${v} ${k}</button>`).join('')+'<button data-a="logout">🚪 Log out</button>';
  $('#bell').textContent='🔔 '+D.issues.filter(i=>i.status=='Overdue').length+' overdue';
  main.innerHTML=`<h2>${view}</h2>`+pages[view]();
  const q=main.querySelector('[data-f=q]');if(q)q.value=F.q||'';
  if(f){const el=main.querySelector(`[data-f=${f}]`);el?.focus();if(pos!=null)el?.setSelectionRange(pos,pos)}
}
const go=(v,f={})=>{view=v;F=f;$('#search').value=f.q||'';render()};
function editor(type,id){
  const x=D[type].find(r=>r.id==id)||{};
  const spec=type=='students'?[['enrollment','Enrollment number'],['name','Full name'],['email','Email','email'],['phone','Phone (10 digits)','tel'],['branch','Branch',D.branches.map(b=>b.code)],['semester','Semester',[1,2,3,4,5,6,7,8]],['section','Section',['A','B','C']],['admitted','Admission date','date'],['status','Status',['Active','Inactive']]]
   :[['isbn','ISBN'],['title','Title'],['author','Author'],['publisher','Publisher'],['category','Category'],['edition','Edition'],['year','Publication year','number'],['total','Total copies','number'],['shelf','Shelf number']];
  dlg.innerHTML=`<form id="edit" data-url="${type}${id?'/'+id:''}" data-method="${id?'PUT':'POST'}"><h3>${id?'Edit':'Add'} ${type.slice(0,-1)}</h3>${spec.map(([k,l,t='text'])=>`<label>${l}${Array.isArray(t)?`<select name="${k}">${t.map(o=>`<option ${x[k]==o?'selected':''}>${o}</option>`).join('')}</select>`:`<input name="${k}" type="${t}" value="${esc(x[k])}" required ${t=='number'?'min="0"':''} ${t=='tel'?'pattern="[0-9]{10}"':''}>`}</label>`).join('')}<button>Save</button> <button type="button" class="alt" data-a="close">Cancel</button></form>`;
  dlg.showModal();
}
document.addEventListener('click',e=>{
  if(e.target.closest('#bell'))return go('Reports',{status:'Overdue'});
  const b=e.target.closest('[data-a]');if(!b)return;const {a,id}=b.dataset;
  if(a=='nav')go(id);
  if(a=='logout')api('logout','POST').then(showLogin);
  if(a=='close')dlg.close();
  if(a=='students'||a=='books')editor(a,id);
  if((a=='dstudents'||a=='dbooks')&&confirm('Delete this record and its returned history?'))act(a.slice(1)+'/'+id,'DELETE',null,'Record deleted');
  if(a=='return')act('return/'+id,'POST',{},'Book returned');
  if(a=='section')go('Students',{branch:id.slice(0,-1),section:id.slice(-1)});
  if(a=='profile'){const s=D.students.find(x=>x.id==id);dlg.innerHTML=`<h3>${av(s)}</h3><p>${['enrollment','email','phone','department','branch','year','semester','section','admitted','status'].map(k=>`${k[0].toUpperCase()+k.slice(1)}: ${esc(s[k])}`).join('<br>')}</p><h3>Borrowing history (current and past)</h3><div style="overflow:auto">${table(['Book','Issued','Due','Status','Fine'],D.issues.filter(i=>i.student_id==id).map(i=>[esc(i.title),i.issued,i.due,i.status,'₹'+i.fine]))}</div><button data-a="close">Close</button>`;dlg.showModal()}
  if(a=='pdf')print();
  if(a=='csv'){const rows=[...main.querySelector('table')?.rows||[]].map(r=>[...r.cells].slice(0,-1).map(c=>{let t=c.textContent;if(/^[=+\-@]/.test(t)&&t!='-')t="'"+t;return `"${t.replace(/"/g,'""')}"`}).join(','));
    const l=document.createElement('a');l.href=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv'}));l.download='library-report.csv';l.click()}
});
document.addEventListener('input',e=>{
  if(e.target.id=='search'){const q=e.target.value;view=q?'Search':'Dashboard';F={q};render()}
  else if(e.target.dataset.f){F[e.target.dataset.f]=e.target.value;render()}
  else if(e.target.name=='enrollment'&&e.target.form.id=='issue'){const s=D.students.find(x=>x.enrollment==e.target.value);$('#who').textContent=s?`${s.name}, ${s.branch} semester ${s.semester}, section ${s.section} (${s.status}). Books out: ${D.issues.filter(i=>i.student_id==s.id&&!i.returned).length}`:''}
});
document.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
  if(f.id=='login')api('login','POST',d).then(()=>{f.reset();view='Dashboard';F={};return load()});
  if(f.id=='edit')act(f.dataset.url,f.dataset.method,d,'Saved');
  if(f.id=='issue')act('issue','POST',d,'Book issued');
  if(f.id=='pw')act('password','POST',d,'Password changed');
});
load().catch(showLogin);
