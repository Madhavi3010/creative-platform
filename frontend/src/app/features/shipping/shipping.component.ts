import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute} from '@angular/router';
import {Workspace} from '../../core/workspace';
import {excel} from '../../core/export';

@Component({
    imports: [CommonModule, FormsModule], templateUrl: 'shipping.html', changeDetection: ChangeDetectionStrategy.Eager,
 styleUrls: ['shipping.css']
})
export class ShippingComponent {
 ws=inject(Workspace);route=inject(ActivatedRoute);
 sampling=this.route.snapshot.data['sampling']||(!this.route.snapshot.url.length&&this.ws.auth.hasRole('Sampler')&&!this.ws.auth.hasRole('Shipper'));
 title=this.sampling?'Sample Manager':'Shipping Manager';
 rows:any[]=[];selected:any;draft:any={};mode='';busy=false;error='';message='';
 status='Open';query='';field='All fields';begin='';end='';letter='Internal';printing=false;
 headers=this.sampling?['Request #','Request date','Formula','Name','Final code','Request by','Required quantity','Sample quantity','Status','Sample size','Print count','Project','Customer code','Customer name','Sample notes']:
 ['Request #','Request date','Project','Project name','Customer name','Submission code','Submission name','Final code','Request by','Docket #','Docket date','Courier name','Status','Sample'];
 constructor(){this.load()}
 get visible(){
  const i=this.headers.indexOf(this.field);
  return this.rows.filter(r=>(!this.status||r.status===this.status)&&(!this.begin||r.day>=this.begin)&&(!this.end||(r.day&&r.day<=this.end))&&
   (i<0?r.cells.join(' '):r.cells[i]).toLowerCase().includes(this.query.trim().toLowerCase()));
 }
 get current(){return this.visible.includes(this.selected)?this.selected:null}
 fail=(e:any)=>{this.busy=false;this.error=e.error?.error||'Could not complete this action. Refresh and check the request.'};
 load(){
  this.error='';this.busy=true;this.mode='';
  this.ws.http.get<any[]>('/api/shipping-queue',{params:{sampling:!!this.sampling}}).subscribe({error:this.fail,next:rows=>{
   this.rows=rows.map(r=>{
    const s=r.sample,h=r.shipment;
    r.status=this.sampling?s.status:r.shipping==='Shipped'?'Closed':'Open';
    r.day=r.requested?.slice(0,10)||'';
    const date=r.day.split('-').reverse().join('/');
    const pid=String(r.pid).padStart(6,'0');
    r.cells=(this.sampling?[s.id,date,r.formula,r.product,r.code,r.sender,s.quantity+' '+s.unit,s.made,r.status,s.size,s.print_count,pid,r.customerCode,r.customer,s.notes]:
    [r.id,date,pid,r.project,r.customer,r.id,r.name,r.code,r.sender,h?.docket,h?.dispatch_date,h?.courier,r.status,s?.status||'Not requested']).map(x=>String(x??'—'));
    return r;
   });
   this.selected=this.visible.find(r=>r.id===this.selected?.id)||this.visible[0];this.busy=false;
  }});
 }
 reset(){this.begin=this.end=this.query='';this.status='Open';this.field='All fields';this.mode='';this.selected=this.visible[0]}
 open(r:any,mode:string){
  this.selected=r;this.mode=mode;this.message=this.error='';
  const s=r.sales;
  this.draft={quantity:s?.quantity,unit:s?.unit||'g',notes:s?.notes||'',printCode:s?.print_code??true,printName:s?.print_name??true,
   printProject:s?.print_project??false,sortBy:s?.sort_by||'Ingredient Code',direction:s?.direction||'Ascending',
   made:r.sample?.quantity,status:'Open',requestId:s&&!s.received_at?s.id:null};
 }
 get valid(){
  const d=this.draft;
  return this.mode==='request'?d.quantity>0:this.mode==='make'?d.made>0&&d.status==='Closed':
   this.mode==='dispatch'&&d.docket?.trim()&&d.courier?.trim()&&d.date&&d.status==='Closed';
 }
 save(){
  if(this.busy||!this.valid)return;
  const r=this.selected,op=this.mode;
  this.busy=true;this.error='';
  this.ws.http.post('/api/projects/'+r.pid+'/work/'+op,{...this.draft,id:r.id}).subscribe({error:this.fail,next:()=>{
   this.message=r.name+' · '+(op==='request'?'Sent to Sample Manager':op==='make'?'Sample closed. Ready for shipping.':'Shipment closed. Sales can now record feedback.');
   this.load();
  }});
 }
 export(){excel(this.title,[this.headers,...this.visible.map(r=>r.cells)])}
 print(){this.printing=true;setTimeout(()=>{window.print();this.printing=false},0)}
}
