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
 stage(r:any){return r.outcome==='Abandoned'?'Cancelled':r.status==='Open'&&r.submitted?'Submitted':r.status}
 code(r:any){return String(r.id).padStart(6,'0')}
 values(r:any){return [this.code(r),r.name,r.created?formatDate(r.created,'dd/MM/yyyy','en-US'):r.brief_date,this.stage(r),r.division,r.short_name,r.customer,r.creators].map(x=>String(x||''))}
 visible(){return this.rows.filter(r=>(!this.division||this.division===r.division)&&(this.status==='All'||this.stage(r)===this.status)&&this.values(r)[this.cols.indexOf(this.by)].toLowerCase().includes(this.q.trim().toLowerCase()))}
 reset(){this.choice=this.visible()[0]}
 export(){excel('Project Lookup',[this.cols,...this.visible().map(x=>this.values(x))])}
 open(r:any,refresh=false){
 if(!r||this.busy)return;
 this.error='';this.busy=true;
 this.http.get<any>('/api/projects/'+r.id+'/work').subscribe({next:x=>{
 this.p=r;this.work=x;r.status=x.status;r.outcome=x.outcome;this.lookup=false;this.busy=false;
 if(!refresh){this.tab='Project';this.sub='Details';this.outcome='';this.history=false}
 },error:()=>{this.busy=false;this.error='Cannot open this project.'}})
 }
 save(op:string,item?:any){
 if(this.busy||op==='close'&&!confirm('Close project permanently?'))return;
 this.busy=true;this.error='';
 this.http.post('/api/projects/'+this.p.id+'/work/'+op,item?{id:item.id,result:item.result,selling:item.selling,feedback:item.feedback}:{outcome:this.outcome}).subscribe({next:()=>{this.busy=false;this.open(this.p,true)},error:e=>{this.busy=false;this.error=e.error?.error||'Unable to save.'}})
 }
}
