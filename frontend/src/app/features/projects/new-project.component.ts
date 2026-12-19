import {Component,inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {Router,RouterLink} from '@angular/router';
import {ApiService} from '../../core/api.service';
import {Workspace} from '../../core/workspace';
@Component({standalone:true,imports:[FormsModule,RouterLink,CommonModule],templateUrl:'new.html'})
export class NewProjectComponent{
 api=inject(ApiService);router=inject(Router);w=inject(Workspace);
 model:any={name:'',dosage:0,volume:null,description:''};
 refs:any={};busy=false;error='';tab=0;customer:any;location:any;contact:any;
 tabs=['Project','Regulatory Requirements / Application Type','Description','Attachments','Resource Allocation'];
 d:any={'Date of Brief':new Date().toISOString().slice(0,10),Currency:'INR','First Order Unit':'kg','Per Years Unit':'kg','Sample Unit':'ml','Base Unit':'g'};
 flags=['Need To Evaluated Sample?','Client Base Provided?','Oil Sample Provided?','GC Analysis Required for Oil Sample?','Other Client Sample Provided?'];
 constructor(){this.api.lookups().subscribe({next:x=>this.refs=x,error:()=>this.error='Could not load masters.'})}
 choose(){
  this.customer=this.refs.customers.find((x:any)=>x.id===this.model.customerId);
  const p=this.customer.profile||{};
  this.location=p.locations?.[0]||p;this.contact=p.contacts?.[0]||p;
  this.d.Currency=p.Currency||'INR';this.d['End Use Country']=this.location.Country||p.Country||'';
 }
 file(e:Event){this.d.files=Array.from((e.target as HTMLInputElement).files||[],f=>f.name)}
 save(){
  this.busy=true;
  this.model.details={...this.d,location:this.location.Location,contact:this.contact.Name,code:this.customer.code};
  this.api.createProject(this.model).subscribe({next:r=>this.router.navigate(['/projects',r.id]),error:e=>{this.error=e.error?.error||'Check project fields.';this.busy=false}})
 }
}
