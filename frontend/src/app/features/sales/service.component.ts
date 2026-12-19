import {Component,inject} from '@angular/core';
import {CommonModule,formatDate} from '@angular/common';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {Workspace} from '../../core/workspace';
import {excel} from '../../core/export';
@Component({standalone:true,imports:[CommonModule,FormsModule,RouterLink],templateUrl:'service.html'})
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
 feedback(r:any){this.message='';this.error='';this.selected=r;this.draft={...r.item}}
 code(r:any){return String(r.id).padStart(6,'0')}
 values(r:any){return [this.code(r),r.name,r.created?formatDate(r.created,'dd/MM/yyyy','en-US'):r.brief_date,r.status,r.division,r.short_name,r.customer,r.creators].map(x=>String(x||''))}
 visible(){return this.rows.filter(r=>(!this.division||this.division===r.division)&&this.matches(r)&&this.values(r)[this.cols.indexOf(this.by)].toLowerCase().includes(this.q.trim().toLowerCase()))}
 reset(){this.choice=this.visible()[0]}
 export(){excel('Project Lookup',[this.cols,...this.visible().map(x=>this.values(x))])}
 open(r:any,refresh=false){
 if(!r||this.busy)return;
 this.error='';this.busy=true;
 this.http.get<any>('/api/projects/'+r.id+'/work').subscribe({next:x=>{
 this.p=r;this.work=x;r.status=x.status;r.outcome=x.outcome;this.lookup=false;this.busy=false;
 this.draft=null;this.selected=x.items?.find((a:any)=>a.item.id===this.selected?.item.id)||x.items?.find((a:any)=>a.item.shipping==='Shipped')||x.items?.[0];
 if(!refresh){this.message='';this.tab='Project';this.sub='Details';this.outcome='';this.history=false}
 },error:()=>{this.busy=false;this.error='Cannot open this project.'}})
 }
 save(op:string,item?:any){
 if(this.busy||op==='close'&&!confirm('Close project permanently?'))return;
 this.busy=true;this.error='';
 this.http.post('/api/projects/'+this.p.id+'/work/'+op,item?{id:item.id,result:item.result,selling:item.selling,feedback:item.feedback}:{outcome:this.outcome}).subscribe({next:()=>{this.busy=false;this.message=op==='result'?'Feedback saved.':'Project closed.';this.open(this.p,true)},error:e=>{this.busy=false;this.error=e.error?.error||'Unable to save.'}})
 }
}
