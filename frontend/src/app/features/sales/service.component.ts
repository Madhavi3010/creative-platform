import {Component,inject} from '@angular/core';
import {CommonModule,formatDate} from '@angular/common';
import {ActivatedRoute,RouterLink,Router} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {Workspace} from '../../core/workspace';
import {excel} from '../../core/export';
@Component({standalone:true,imports:[CommonModule,FormsModule,RouterLink],templateUrl:'service.html',styleUrls:['service.css']})
export class ServiceComponent{
 w=inject(Workspace);http=this.w.http;
 id=Number(inject(ActivatedRoute).snapshot.queryParams['project']);
 rows:any[]=[];divisions:string[]=[];p:any;work:any;choice:any;error='';busy=false;
 status='Open';by='Name';q='';division='';tab='Project';sub='Details';lookup=true;outcome='';history=false;
 cols=['Project','Name','Project Date','Status','Division','Customer Short Name','Customer Name','Creators'];
 constructor(){this.http.get<any[]>('/api/service-projects').subscribe({next:r=>{
 this.rows=r;this.divisions=[...new Set(r.map(x=>x.division).filter(Boolean))];this.choice=this.visible()[0];
 const record=r.find(x=>x.id===this.id);if(record)this.open(record)
 },error:()=>this.error='Project lookup unavailable.'})}
 selected:any;message='';draft:any;
 overdue(value:string){return value && this.p.status!=='Closed' && value<formatDate(new Date(),'yyyy-MM-dd','en-US')}
 sheet(){
 const p=this.p,d=this.work.details||{};
 const date=(v:any)=>v?formatDate(v,'dd/MM/yyyy','en-US'):'';
 const units=(v:any,u:any)=>v==null?'':v+' '+(u||'');
 return Object.entries({
 'Division':p.division,'Entered By':p.entered_by,'Project Type':p.project_type==='Collection'?'Project - New Product Development':p.project_type,
 'Date of Brief':date(p.brief_date||p.created),'Deadline':date(p.client_date),'Project Name':p.name,'Customer Name':p.customer,
 'Contact Name':d.contact,'End Use Country':p.country,'Application':p.application,'Dosage':units(p.dosage,'%'),
 'Dosage Range / Ratio':d['Dosage Range / Ratio'],'Target Price':d.min==null?'':d.min+' – '+(d.max??d.min)+' '+(d.Currency||''),
 'Request #':d['Request #'],'Request Sample Type':d['Request Sample Type'],'First Order':units(p.volume,d['First Order Unit']),
 'Per Years':units(d.year,d['Per Years Unit']),'Sample Quantity':units(d['Sample Quantity'],(d['Sample Unit']||'')+' / Item'),
 'Send To':d['Send To'],'Base Type':d['Base Type'],'Base':d.Base,'Base Quantity':units(d['Base Quantity'],(d['Base Unit']||'')+' / Item'),
 'Base Dosage':units(d['Base Dosage %'],'%'),'Benchmark':d.Benchmark,'Target Consumer':d['Target Consumer'],
 'Variants/Item':d['Variants/Item'],'Others':d.Others,'Sample Notes':d['Sample Notes'],'Client Sample Notes':d['Client Sample Notes'],'Stability Notes':d['Stability Notes']
 })
 }
 matches(r:any){return this.status==='All'||r.status===this.status||(this.status==='Submitted'&&r.submitted)||(this.status==='Cancelled'&&r.outcome==='Abandoned')}
 get ready(){return this.work.items?.length>0&&this.work.items.every((r:any)=>r.item.shipping==='Shipped'&&['Won','Lost'].includes(r.item.result))}
 code(r:any){return String(r.id).padStart(6,'0')}
 values(r:any){return [this.code(r),r.name,r.created?formatDate(r.created,'dd/MM/yyyy','en-US'):r.brief_date,r.status,r.division,r.short_name,r.customer,r.creators].map(x=>String(x||''))}
 visible(){return this.rows.filter(r=>(!this.division||this.division===r.division)&&this.matches(r)&&this.values(r)[this.cols.indexOf(this.by)].toLowerCase().includes(this.q.trim().toLowerCase()))}
 reset(){this.choice=this.visible()[0]}
 export(){excel('Project Lookup',[this.cols,...this.visible().map(x=>this.values(x))])}
 open(r:any,refresh=false){
 if(!r||this.busy||this.editing)return;
 this.error='';this.busy=true;
 this.http.get<any>('/api/projects/'+r.id+'/work').subscribe({next:x=>{
 this.p=r;this.work=x;r.status=x.status;r.outcome=x.outcome;this.lookup=false;this.busy=false;
 this.draft=null;this.selected=x.items?.find((a:any)=>a.item.id===this.selected?.item.id)||x.items?.find((a:any)=>a.item.shipping==='Shipped')||x.items?.[0];
 if(!refresh){this.message='';this.tab='Project';this.sub='Details';this.outcome='';this.history=false}
 },error:()=>{this.busy=false;this.error='Cannot open this project.'}})
 }
 router=inject(Router);
 requestForm(edit:boolean){
  const r=this.p;
  this.router.navigate(['/projects/new'],{state:{source:{editId:edit?r.id:null,
    model:{name:edit?r.name:r.name+' (copy)',description:r.description||'',volume:r.volume,dosage:r.dosage,
     customerId:r.customer_id,projectTypeId:r.project_type_id,applicationId:r.application_id,projectManagerId:this.work.manager},
    details:this.work.details}}})
 }
 editing:any=null;
 oilOptions=['---','N/A','ORF','Requested','Received'];
 otherOptions=['---','N/A','Request','Requested','Received'];
 key(index:number){
  if(this.isFeedback)return index===5?'selling':index===8?'result':'';
  return index===2?'name':index===5?'quote':index>=7&&index<=10?this.flags[index-7][0]:''
 }
 options(key:string){return key==='oil'?this.oilOptions:key==='result'?['Pending','Won','Rework','Lost']:this.otherOptions}
 rowEditable(r:any){return this.w.auth.hasRole('Sales')&&this.p.status==='Open'&&r.item.status==='Submitted'&&(!this.isFeedback||r.item.shipping==='Shipped')}
 trackColumn(index:number){return index}
 updateRow(r:any,key:string,value:any){
  if(!this.rowEditable(r)||this.busy)return;
  this.selected=r;this.error=this.message='';
  if(!this.editing)this.editing={...r.item};
  this.editing[key]=value
 }
 get invalidRow(){
  const e=this.editing;
  if(!e)return true;
  return this.isFeedback?e.selling<0||(e.result==='Won'&&!(e.selling>0)):!e.name?.trim()||e.quote==null||e.quote<0
 }
 commitRow(){
  if(this.busy||this.invalidRow)return;
  const e=this.editing;
  const payload:any={id:e.id};
  const keys=this.isFeedback?['selling','result','feedback']:['name','quote',...this.flags.map(x=>x[0])];
  for(const k of keys)payload[k]=e[k];
  this.busy=true;this.error='';
  this.http.post('/api/projects/'+this.p.id+'/work/'+(this.isFeedback?'result':'service-details'),payload).subscribe({
   next:()=>{this.editing=null;this.busy=false;this.message='Changes saved.';this.open(this.p,true)},
   error:err=>{this.busy=false;this.error=err.error?.error||'Check the values and try saving again.'}
  })
 }
 mode='';printing=false;
 flags=[['oil','Request Oil'],['application_request','Request Application'],['regulatory','Request Regulatory Documents'],['msds','Request MSDS']];
 get editable(){return this.w.auth.hasRole('Sales')&&this.p.status==='Open'&&this.selected?.item.status==='Submitted'&&!this.busy}
 get pending(){return !!this.selected?.requests?.some((r:any)=>!r.received_at)}
 get isFeedback(){return this.tab==='Feedback'}
 get headers(){
  const first=['Sr. No.','Submission Code','Submission Name','Final Code'];
  return this.isFeedback?[...first,'Quote Price','Selling Price','Recommended Dosage','Shipping Status','Item Status','Client Feedback - Last']:
   [...first,'Selling Price','Quote Price','Recommended Dosage',...this.flags.map(f=>f[1]),'Shipping Status','Comments','Olfactory']
 }
 cells(r:any,i:number){
  const x=r.item, first=[i+1,x.id,x.name,r.code];
  const price=(n:any)=>n==null?'—':Number(n).toFixed(2);
  const dosage=price(x.recommended_dosage??this.p.dosage);
  return (this.isFeedback?[...first,price(x.quote),price(x.selling),dosage,x.shipping,x.result,x.feedback]:
   [...first,price(x.selling),price(x.quote),dosage,...this.flags.map(f=>x[f[0]]),x.shipping,x.comments,x.olfactory]).map(v=>String(v??'').trim()||'—')
 }
 exportRows(){excel(this.isFeedback?'Feedback':'Submissions',[this.headers,...this.work.items.map((r:any,i:number)=>this.cells(r,i))])}
 printTable(){this.printing=true;setTimeout(()=>{window.print();this.printing=false},80)}
 launch(mode:string,popup:HTMLDialogElement){
  this.mode=mode;this.error=this.message='';
  const x=this.selected.item;
  this.draft=mode==='sales-sample'?{id:x.id,quantity:0,unit:'g',notes:'',printCode:true,printName:true,printProject:false,sortBy:'Ingredient Code',direction:'Ascending'}:{...x,recommended_dosage:x.recommended_dosage??this.p.dosage};
  popup.showModal()
 }
 get invalid(){
  const d=this.draft;
  if(this.mode==='sales-sample')return !(d.quantity>0);
  if(this.mode==='result')return d.selling<0||(d.result==='Won'&&!(d.selling>0));
  return d.recommended_dosage<0||d.recommended_dosage>100
 }
 save(op:string,popup?:HTMLDialogElement){
  if(this.editing||this.busy||op==='close'&&!confirm('Close project permanently?'))return;
  this.busy=true;this.error='';
  this.http.post('/api/projects/'+this.p.id+'/work/'+op,popup?this.draft:{outcome:this.outcome}).subscribe({
   next:()=>{popup?.close();this.busy=false;this.message=op==='result'?'Feedback saved.':op==='sales-sample'?'Sample requested.':op==='close'?'Project closed.':'Submission updated.';this.open(this.p,true)},
   error:e=>{this.busy=false;this.error=e.error?.error||'Unable to save.'}
  })
 }
}
