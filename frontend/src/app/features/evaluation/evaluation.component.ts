import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {Workspace} from '../../core/workspace';
import {excel} from '../../core/export';

@Component({
    imports: [CommonModule, FormsModule, RouterLink], templateUrl: 'evaluation.html', changeDetection: ChangeDetectionStrategy.Eager,
 styleUrls: ['evaluation.css']
})
export class EvaluationComponent {
 ws=inject(Workspace); http=this.ws.http; route=inject(ActivatedRoute);
 home=this.route.snapshot.data['home']; id=Number(this.route.snapshot.paramMap.get('id'));
 url='/api/projects/'+this.id;
 p:any; w:any; queue:any[]=[]; rows:any[]=[]; filters:any={}; selected=new Set<number>();
 tab='Project'; sub='Details'; lookup=false; history=false; dirty=false; busy=false;
 error=''; message=''; query=''; status=''; division=''; divisions:string[]=[]; field='name'; showAllergens=false;
 tabs=['Project','Evaluation','Submissions','Post Submissions'];
 columns=['name','code','final_code','type','price','creator','olfactory','application','book','currency'];
 labels=['Formula name','Formula code','Final code','Formula type','Selling price','Creator','Olfactory','Application','Cost book','Currency'];
 constructor(){
  if(this.id){
   this.http.get(this.url).subscribe({next:p=>this.p=p,error:this.fail});
   this.load();
  }else this.http.get<any[]>('/api/service-projects',{params:{assigned:true}}).subscribe({next:r=>{this.queue=r.map(x=>({...x,customerName:x.customer,projectType:x.project_type,deadline:x.internal_date}));this.divisions=[...new Set(r.map(x=>x.division).filter(Boolean))]},error:this.fail});
 }
 fail=(e:any)=>{this.busy=false;this.error=e.error?.error||'Unable to complete this step. Check access and field values.'};
 get projects(){return this.queue.filter(x=>(!this.division||x.division===this.division)&&(!this.status||x.status===this.status||(this.status==='Submitted'&&x.submitted))&&String(x[this.field]??'').toLowerCase().includes(this.query.toLowerCase()))}
 get released(){return this.w.items.some((r:any)=>r.item.shipping==='Requested'||r.item.shipping==='Shipped'||r.item.shipping==='Drop')}
 get finals(){return this.rows.filter(x=>x.decision==='Finalize')}
 get ready(){return this.finals.length>0&&this.finals.every(x=>x.submission_id)&&!this.rows.some(x=>x.decision==='Rework')&&!this.released}
 get catalogue(){return this.w.formulas.filter((f:any)=>this.columns.every(k=>!this.filters[k]||String(f[k]??'').toLowerCase().includes(this.filters[k].toLowerCase()))&&
  (this.filters.min==null||f.price>=this.filters.min)&&(this.filters.max==null||f.price<=this.filters.max))}
 load(){
  this.http.get<any>(this.url+'/work').subscribe({error:this.fail,next:w=>{
   this.busy=false;this.w=w;w.items??=[];w.details??={};
   w.formulas=(w.formulas||[]).map((f:any)=>({code:f.id,...f.catalogue,...f}));
   const old=this.rows;
   this.rows=(w.evaluations||[]).map((e:any)=>{
    const item=w.items.find((r:any)=>r.item.id===e.submission_id)?.item;
    const draft=old.find(r=>r.id===e.id);
    return {...e,f:w.formulas.find((f:any)=>f.id===e.formula_id),name:item?.name??draft?.name,comments:item?.comments??draft?.comments??e.notes};
   });
   if(this.released)this.tab='Post Submissions';
  }});
 }
 post(op:string,data:any={},next=this.tab){
  if(this.busy)return;
  this.busy=true;this.error=this.message='';
  this.http.post(this.url+(op==='start'?'/start':'/work/'+op),data).subscribe({error:this.fail,next:()=>{
   this.dirty=false;this.tab=next;this.message=({'start':'Project opened','evaluate':'Evaluation saved','submit-item':'Item submitted','submit-project':'Project submitted · Shipping requested'} as any)[op];this.load();
  }});
 }
 has(f:any){return this.rows.some(x=>x.formula_id===f.id)}
 add(){
  for(const f of this.w.formulas)if(this.selected.has(f.id)&&!this.has(f))
   this.rows.push({formula_id:f.id,f,decision:'',price:f.price,dosage:this.w.dosage,application:f.application||this.w.application,olfactory:f.olfactory});
  this.selected.clear();this.lookup=false;this.dirty=true;this.message='';
 }
 save(){
  const rows=this.rows.filter(x=>!x.submission_id);
  if(rows.some(x=>!x.decision||x.price==null||x.price<0||x.dosage==null||x.dosage<0||x.dosage>100)){
   this.error='Enter a decision, nonnegative price and dosage from 0 to 100 for each row.';return;
  }
  this.post('evaluate',{rows:rows.map(({formula_id,decision,price,dosage,notes,application,olfactory})=>({formula_id,decision,price,dosage,notes,application,olfactory}))});
 }
 submit(x:any){
  if(this.finals.some(y=>x!==y&&y.name?.trim()===x.name.trim())){this.error='Use a different client name for each item.';return}
  this.post('submit-item',{id:x.id,name:x.name,comments:x.comments});
 }
 exportData(collection=false){
  const keys=collection?this.columns:['id','name','brief_date','status','division','short_name','customerName','creators','projectType','deadline'];
  excel(collection?'Collection':'Evaluation',[collection?this.labels:keys,...(collection?this.catalogue:this.projects).map((x:any)=>keys.map(k=>String(x[k]??'')))]);
 }
}
