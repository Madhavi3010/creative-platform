import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {forkJoin} from 'rxjs';
import {ApiService} from '../../core/api.service';
import { HttpClient } from '@angular/common/http';

@Component({
    imports: [CommonModule, FormsModule, RouterLink], changeDetection: ChangeDetectionStrategy.Eager,
 templateUrl: 'allocation.html'
})
export class AllocationComponent{
 api=inject(ApiService);http=inject(HttpClient);id=Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
 url='/api/projects/'+this.id+'/work';
 refs:any={};p:any;work:any;form:any={};error='';message='';busy=false;dirty=false;
 tab='Resource Allocation';tabs=['Project','Regulatory Requirements / Application Type','Description','Attachments','Resource Allocation'];
 constructor(){this.load()}
 people(role:string){return (this.refs.people||[]).filter((x:any)=>x.role===role)}
 get valid(){const f=this.form;return this.work?.status==='New'&&f.projectManagerId&&f.evaluatorId&&f.shipperId&&(!this.work.matching||f.perfumerId)&&(f.cost==null||f.cost>=0)}
 load(){
  this.busy=true;this.error='';
  forkJoin({refs:this.api.lookups(),project:this.api.project(this.id),work:this.http.get<any>(this.url)}).subscribe({
   next:({refs,project,work})=>{
    this.refs=refs;this.p=project;this.work=work;
    const user=(role:string)=>work.team?.find((r:any)=>r.role===role)?.user_id??null;
    this.form={projectManagerId:work.manager,evaluatorId:user('Evaluator'),perfumerId:work.matching?user('Perfumer'):null,shipperId:user('Shipper'),internalDeadline:work.internalDeadline||null,cost:work.allocationCost??null};
    this.busy=this.dirty=false;
   },error:()=>{this.busy=false;this.error='Unable to load project and resources.'}
  })
 }
 send(approve:boolean){
  if(this.busy||!this.valid||(approve&&(this.dirty||this.work.approved)))return;
  this.busy=true;this.message=this.error='';
  const action=approve?this.http.post(this.url+'/approve',{}):this.api.allocate(this.id,{...this.form,internalDeadline:this.form.internalDeadline||null});
  action.subscribe({next:()=>{this.message=approve?'Approved. The evaluator can now start this project.':'Allocation saved. Review the team and approve.';this.load()},error:e=>{this.busy=false;this.error=e.error?.error||'Check resource roles and project status.'}})
 }
}
