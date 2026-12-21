import { provideZoneChangeDetection } from "@angular/core";
import {PlatformLocation} from '@angular/common';
import {MockPlatformLocation} from '@angular/common/testing';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withNoXsrfProtection, withInterceptors, withXhr } from '@angular/common/http';
import { provideRouter,withHashLocation } from '@angular/router';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import {HttpInterceptorFn,HttpResponse} from '@angular/common/http';
import {of,throwError} from 'rxjs';
const roles=['Sales','Admin','Evaluator','Perfumer','Shipper','Sampler'];
let session={token:'preview',user:{id:'1',displayName:'Rakesh',username:'rakesh',roles:['Sales']}};
const names=(list:string[])=>list.map((name,i)=>({id:i+1,name}));
const refs:any={types:names(['Collection','Matching']),customers:names(['Aster Studio','Bloom & Co','Juniper Labs','Rosewood']),applications:names(['Fine fragrance','Body wash','Home care']),people:roles.map((role,i)=>({role,id:i+1,name:['Riya','Admin','Sara','Aarav','Dev','Kiran'][i]})),books:names(['Standard']),ingredients:names(['Bergamot','Cedar','Amber'])};
const projects:any[]=names(['Midnight Iris','Coastal Linen','Neroli Mist','Velvet Oud','Wild Fig','Amber Dusk','Iris Bloom','Citrus Leaf','Ocean Mist','Spice Wood','Rain Lily','Musk No. 4']).map((x,i)=>({...x,customerName:refs.customers[i%4].name,projectType:i%2?'Collection':'Matching',status:['Open','Open','New','Closed','Open','New','Open','New','Open','New','Open','Open'][i]}));
const formulas=['Sea Salt','Cedar Bloom','Citrus Veil'].map((name,i)=>({name,id:i+1,final_code:'CL-04'+(i+1),status:'Finalized',book:'Standard',catalogue:{code:'F-20'+i,type:'Fragrance',price:[245,238,265][i],currency:'INR',creator:'Aarav',olfactory:['Marine','Woody','Fresh'][i],application:'Fine fragrance',allergens:'Unreviewed'}}));
const states:any={8:{approved:true,team:[{role:'Evaluator',user_id:3},{role:'Shipper',user_id:5}],manager:2,status:'New',details:{Division:'Frag-Silvassa',min:230,max:250,Currency:'INR'},application:'Fine fragrance',dosage:10,events:[],internalDeadline:'2026-12-22',formulas,items:[]}};
Object.assign(projects[7],{approved:true,deadline:'2026-12-22'});const preferences:any={};
const inbox=Array.from({length:24},(_,i)=>{
 const p=projects[i%12],ship=i%4===3;
 return {id:i+1,created_at:new Date(2026,11,14-Math.floor(i/4),13-i%4,56-i),sender:ship?'Shipper':i%3?'Administrator':'Rakesh',kind:ship?'Shipping Request':'Project Info',subject:p.name,body:ship?'Shipping request closed':'Project update · '+p.name,customer:p.customerName,project_id:p.id,deadline:'2026-12-19',sample_type:'Sample',sample_notes:'',read_at:false,archived:false}
});
let people=refs.customers.map((x:any,i:number)=>({...x,code:'CSI0000'+x.id,active:true,created_at:new Date(),profile:{City:'Mumbai',State:'MH',Country:'India',Currency:'INR',locations:[{Location:'001',City:'Mumbai',Country:'India'}],contacts:[{Name:'Demo contact', 'E-Mail':'sales@example.com'}]}}));
let prefs:any={favourites:['New Project','Messages']},rights:any={},unread=1,serial=5;
const notes:any[]=[{subject:'Sample review',author:'Evaluator',body:'Review the new collection.',stamp:new Date()}];
const storageKey='creative-demo-projects-v1';
projects.push({...projects[7],id:13,name:'without-brief-rose-oil',demoCopy:true,customerName:'Rosewood',description:'Example only — original data unavailable',status:'Open'});
states[13]={...structuredClone(states[8]),status:'Open',details:{Division:'Frag-Silvassa',Source:'Example only — original data unavailable'}};
let warned=false;
function warnStorage(){
 if(!warned)window.alert('Browser storage is unavailable. Keep this tab open or changes may be lost.');
 warned=true;
}
try{
 const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
 if(saved){
 projects.splice(0,projects.length,...saved.projects);
 Object.assign(states,saved.states);
 people=saved.people;
 refs.people=saved.users;
 inbox.splice(0,inbox.length,...saved.inbox);
 }
}catch{warnStorage()}
// Existing previews may already contain work for this project. Preserve it.
const coastal=projects.find(p=>p.id===2);
if(coastal?.status==='Open'){
 states[2]??={manager:2,status:'Open',approved:true,details:{Currency:'INR'},application:'Fine fragrance',events:[],formulas,items:[{code:'SQ00002',product:'Compound 4',requests:[],responses:[],item:{id:2612009,name:'Coastal Linen 01',status:'Submitted',shipping:'Requested',result:'Pending',quote:450,recommended_dosage:10,selling:null}}]};
 states[2].team??=[{role:'Shipper',user_id:5}];
}
const demo:HttpInterceptorFn=req=>{
 const [, ,area,id,part,op]=req.url.split('/');
 const ok=(body:any)=>{
 if(req.method!=='GET'&&['projects','customers','accounts','messages'].includes(area)){
 try {localStorage.setItem(storageKey,JSON.stringify({projects,states,people,users:refs.people,inbox}))}catch{warnStorage()}
 }
 return of(new HttpResponse({body:JSON.parse(JSON.stringify(body))}));
 };
 const d:any=req.body||{};
 if(area==='auth'){
  const login=d.username.toLowerCase();
  const person=({admin:['2','Administrator','Admin'],rakesh:['1','Rakesh','Sales'],evaluator:['3','Sara','Evaluator'],shipper:['5','Dev','Shipper'],sampler:['6','Kiran','Sampler']} as Record<string,string[]>)[login];
  if(!person||d.password!=='demo')return throwError(()=>new Error('Invalid demo credentials'));
  session={token:'preview',user:{id:person[0],displayName:person[1],username:login,roles:[person[2]]}};
  return ok(session)
 }
 if(area==='collection')return ok(formulas.map(x=>({...x,finalCode:x.final_code})));
 if(area==='lookups')return ok({...refs,customers:people.filter((x:any)=>x.active)});
 if(area==='workspace')return ok({prefs:preferences[session.user.username]||{},unread:inbox.filter(m=>!m.archived&&!m.read_at).length,pending:projects.filter(p=>p.status!=='Closed').length,permissions:[]});
 if(area==='preferences'){preferences[session.user.username]=structuredClone(d);return ok({})}
 if(area==='notes'){if(req.method==='POST')notes.unshift({...d,author:session.user.displayName,stamp:new Date()});return ok(notes)}
 if(area==='accounts'){refs.people.push({id:refs.people.length+1,name:d.name,role:d.role});return ok({})}
 if(area==='password')return ok({});
 if(area==='access'){if(req.method==='PUT')rights[id]=[...d];return ok(rights[id]||[])}
 if(area==='customers'){
 if(req.method==='GET')return ok(people);
 if(req.method==='DELETE'){const x=people.find((x:any)=>x.id===+id);const linked=projects.some(p=>p.customerName===x.name);if(linked)x.active=false;else people=people.filter((x:any)=>x.id!==+id);return ok({linked})}
 let x=people.find((x:any)=>x.id===d.id);
 if(!x){x={id:serial++,code:'CSI'+String(serial-1).padStart(5,'0'),active:true,created_at:new Date(),creator:'Demo'};people.push(x)}
 Object.assign(x,structuredClone(d),{updated_at:new Date(),editor:'Demo'});return ok(x)}
 if(area==='messages'&&id){
  for(const m of inbox.filter(x=>d.includes(x.id)))if(req.url.endsWith('true'))m.archived=true;else m.read_at=true;
  return ok({})
 }
 if(area==='messages')return ok(inbox.filter(m=>!m.archived))
 if(area==='service-projects')return ok(projects.filter(p=>!req.params.has('assigned')||states[p.id]?.team?.some((r:any)=>r.role==='Evaluator'&&r.user_id===+session.user.id)).map(p=>({...p,demoCopy:p.demoCopy,customer:p.customerName,customer_id:p.customerId||((p.id-1)%4+1),customer_code:people.find((x:any)=>x.name===p.customerName)?.code,project_type_id:p.projectType==='Collection'?1:2,application_id:p.applicationId||1,description:p.description,created:new Date(2026,11,p.id),division:p.details?.Division||'Frag-Silvassa',submitted:p.submitted||[2,5,12].includes(p.id),entered_by:'Rakesh',project_type:p.projectType,volume:p.volume??100,application:refs.applications.find((a:any)=>a.id===(p.applicationId||1))?.name,dosage:p.dosage??10,country:p.details?.['End Use Country']??'India',client_date:p.details?.Deadline||'2026-12-19',internal_date:p.internal_date||'2026-12-18',creators:p.projectType==='Matching'?'Perfumer':''})))
 if(area==='shipping-queue'){
  const sampling=req.params.get('sampling')==='true';
  if(session.user.username!==(sampling?'sampler':'shipper'))return throwError(()=>new Error('Role required'));
  return ok(projects.flatMap(p=>{
   const w=states[p.id],c=people.find((v:any)=>v.name===p.customerName);
   if(!w||(!sampling&&!w.team?.some((u:any)=>u.role==='Shipper'&&+u.user_id===+session.user.id)))return [];
   return (w.items||[]).filter((r:any)=>r.item.status==='Submitted'&&['Requested','Shipped'].includes(r.item.shipping)&&(!sampling||r.sample)&&(p.status==='Open'||r.shipment)).map((r:any)=>({
    ...r.item,pid:p.id,project:p.name,customer:p.customerName,customerCode:c?.code,address:c?.profile?.City,
    currency:w.details?.Currency||'INR',application:w.application||p.application,formula:r.code,product:r.product,code:r.code,
    dosage:r.item.recommended_dosage,sample:r.sample,shipment:r.shipment,sales:r.requests?.[0],
    sender:sampling?'Dev':'Sara',requested:sampling?r.sample.requested_at:w.events?.find((e:any)=>e.event_type==='submit-project')?.created_at
   }));
  }));
 }
 if(area==='queue')return ok(projects.filter(x=>x.status!=='Closed'&&(session.user.username!=='evaluator'||states[x.id]?.team?.some((r:any)=>r.user_id===3))));
 if(!id){
 if(req.method==='GET')return ok(projects);
 const x={...d,id:projects.length+1,status:'New',customerName:people.find((x:any)=>x.id===d.customerId).name,projectType:refs.types[d.projectTypeId-1].name};projects.unshift(x);return ok(x)}
 const p=projects.find(x=>x.id===+id);
 if(!part)return ok(p);
 const matching=p.projectType==='Matching';
 const w=states[id]??={manager:p.projectManagerId||2,details:p.details||{min:230,max:250,Currency:'INR','First Order Unit':'kg','Sample Quantity':25,'Sample Unit':'ml','Request Sample Type':'Sample'},matching,status:p.status,events:[],formulas:matching&&+id!==1?[]:[{id:1,name:matching?'Iris 04':'Sea Salt',status:matching?'Sent':'Finalized',review:'Pending',final_code:'CL-041',items:[{ingredient_id:1,percent:100}]}],items:[2,5,12].includes(+id)?[{code:'SQ00002',product:'Compound 4',requests:[],responses:[],item:{id:2612009,oil:'Requested',application_request:'Request',regulatory:'Requested',msds:'Received',comments:'',olfactory:'Woody',recommended_dosage:10,name:p.name+' 01',status:'Submitted',shipping:[5,12].includes(+id)?'Shipped':'Requested',result:'Pending',quote:450,selling:null}}]:[]};
 if(!matching){w.formulas=formulas;w.dosage??=p.dosage??10;w.evaluations??=[]}
 if(part==='request'){Object.assign(p,d,{customerName:people.find((x:any)=>x.id===d.customerId).name,projectType:refs.types[d.projectTypeId-1].name});w.details=d.details;w.manager=d.projectManagerId;return ok({id:p.id})}
 if(part==='work'&&!op)return ok(w);
 const f=w.formulas.find((x:any)=>x.id===d.id),r=w.items.find((x:any)=>x.item.id===d.id);
 switch(op||part){
 case 'allocation':
  if(session.user.username!=='admin'||w.status!=='New')return throwError(()=>new Error('Access denied'));
  w.manager=d.projectManagerId;w.approved=p.approved=false;w.allocationCost=d.cost;w.internalDeadline=p.internal_date=d.internalDeadline;
  w.team=['Evaluator','Perfumer','Shipper'].map(role=>({role,user_id:d[role.toLowerCase()+'Id']})).filter(x=>x.user_id);break;
 case 'approve':
 if(session.user.username!=='admin'||!w.manager||!['Evaluator','Shipper',...(matching?['Perfumer']:[])].every(role=>w.team?.some((x:any)=>x.role===role)))return throwError(()=>({error:{error:'Save the required resources first.'}}));
 w.approved=p.approved=true;break;
 case 'start':
 if(!w.approved||!w.team?.some((x:any)=>x.role==='Evaluator'&&x.user_id===+session.user.id))return throwError(()=>({error:{error:'Approval and assignment required.'}}));
 p.status=w.status='Open';break;
 case 'evaluate':
 for(const row of d.rows){
 const e=w.evaluations.find((x:any)=>x.formula_id===row.formula_id);
 if(e)Object.assign(e,row);else w.evaluations.push({...row,id:w.evaluations.length+1,by:'Sara'});
 }break;
 case 'submit-item':{
 const e=w.evaluations.find((x:any)=>x.id===d.id),formula=w.formulas.find((x:any)=>x.id===e.formula_id);
 e.submission_id=2600000+p.id*100+e.id;
 w.items.push({code:formula.final_code,product:formula.name,requests:[],responses:[],item:{id:e.submission_id,name:d.name.trim(),quote:e.price,recommended_dosage:e.dosage,comments:d.comments,olfactory:e.olfactory,selling:null,status:'Draft',shipping:'Pending',result:'Pending'}});
 break;}
 case 'submit-project':
 w.items.forEach((x:any)=>Object.assign(x.item,{status:'Submitted',shipping:'Requested'}));p.submitted=true;
 inbox.unshift({...inbox[0],id:inbox.length+1,created_at:new Date(),sender:'Sara',subject:p.name,body:'Shipping requested · '+p.name,customer:p.customerName,project_id:p.id,read_at:false,archived:false});break;
 case 'draft':w.formulas.push({...d,id:w.formulas.length+1,status:'Draft',review:'Pending',items:d.items.map((x:any)=>({...x,ingredient_id:x.ingredient}))});break;
 case 'finalize':f.status='Finalized';f.final_code=d.code;break;
 case 'send':f.status='Sent';break;
 case 'accept':case 'correct':f.review=op==='accept'?'Approved':'Correction';f.feedback=d.feedback;break;
 case 'select':w.items.push({item:{...d,id:w.items.length+1,status:'Draft',shipping:'None',result:'Pending',quote:d.pricing==='Cost'?100+Number(d.quoteMarkup):d.quote,selling:d.pricing==='Cost'?100+Number(d.saleMarkup):d.selling}});break;
 case 'submit':r.item.status='Submitted';break;
 case 'release':w.items.forEach((x:any)=>x.item.shipping='Requested');break;
 case 'request':
 if(session.user.username!=='shipper'||r.sample||r.item.shipping!=='Requested'||!(d.quantity>0)||!w.team?.some((a:any)=>a.role==='Shipper'&&+a.user_id===5))return throwError(()=>new Error('Invalid request'));
 r.sample={...d,requested_at:new Date(),print_code:d.printCode,print_name:d.printName,print_project:d.printProject,sort_by:d.sortBy,direction:d.direction,made:null,status:'Open'};
 if(d.requestId&&r.requests?.[0]?.id===d.requestId)r.requests[0].received_at=new Date();
 break;
 case 'acknowledge':r.requests.find((x:any)=>x.id===d.requestId).received_at=new Date();break;
 case 'make':if(session.user.username!=='sampler'||r.sample?.status!=='Open'||!(d.made>0))return throwError(()=>new Error('Invalid sample'));r.sample.made=d.made;r.sample.status='Closed';break;
 case 'dispatch':if(session.user.username!=='shipper'||!w.team?.some((a:any)=>a.role==='Shipper'&&+a.user_id===5)||r.sample?.status!=='Closed'||r.shipment||!d.docket?.trim()||!d.courier?.trim()||!d.date)return throwError(()=>new Error('Invalid shipment'));r.shipment={...d,dispatch_date:d.date,status:'Closed'};r.item.shipping='Shipped';break;
 case 'sales-sample':r.requests.unshift({id:1,quantity:d.quantity,unit:d.unit,notes:d.notes,sort_by:d.sortBy,direction:d.direction,print_code:d.printCode,print_name:d.printName,print_project:d.printProject});break;
 case 'service-details':Object.assign(r.item,d);break;
 case 'result':
 if(session.user.username!=='rakesh'||p.status!=='Open'||r.item.shipping!=='Shipped'||r.item.status!=='Submitted'||d.selling<0||(d.result==='Won'&&!(d.selling>0)))return throwError(()=>({error:{error:'Check the shipped item and selling price.'}}));
 r.responses.unshift({...d,created_at:new Date()});Object.assign(r.item,{result:d.result,selling:d.selling,feedback:d.feedback});break;
 case 'close':
 if(session.user.username!=='rakesh'||p.status==='Closed'||(d.outcome!=='Abandoned'&&
 (!w.items.every((x:any)=>x.item.status==='Submitted'&&x.item.shipping==='Shipped'&&['Won','Lost'].includes(x.item.result))||
 !w.items.some((x:any)=>x.item.result===(d.outcome==='Win'?'Won':'Lost')))))return throwError(()=>({error:{error:'Review shipping, item results and project outcome.'}}));
 p.outcome=d.outcome;p.status=w.status='Closed';w.outcome=d.outcome;
 }
 w.events.unshift({event_type:op||part,actor_user_id:+session.user.id,created_at:new Date()});return ok(w);
};

bootstrapApplication(AppComponent, { providers: [provideZoneChangeDetection(),{provide:PlatformLocation,useClass:MockPlatformLocation},provideHttpClient(withXhr(), withNoXsrfProtection(),withInterceptors([demo])), provideRouter(routes,withHashLocation())] }).catch(console.error);
