import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import { CommonModule, formatDate } from '@angular/common';
import {ActivatedRoute,Router,RouterLink} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {Workspace} from '../../core/workspace';
import {excel} from '../../core/export';

@Component({
    imports: [CommonModule, FormsModule, RouterLink], templateUrl: 'admin.html', changeDetection: ChangeDetectionStrategy.Eager,
 styleUrls: ['admin.css']
})
export class AdminComponent{
 w=inject(Workspace);router=inject(Router);route=inject(ActivatedRoute);
 home=this.route.snapshot.data['home'];
 rows:any[]=[];choice:any;loading=false;error='';divisions:string[]=[];
 status='New';division='';key='Name';q='';purpose=this.route.snapshot.data['purpose']||'Project Manager';
 columns=['Project','Name','Project Date','Status','Division','Customer Short Name','Customer Name','Creators','Approval'];
 modules=[
 ['Messages','/messages','M2 5h20v14H2zM2 5l10 8 10-8'],
 ['Project Manager','/projects','M3 5h7l2 3h9v12H3zM3 10h18'],
 ['New Project','/projects/new','M5 3h14v18H5zM8 12h8M12 8v8'],
 ['Dashboard','/dashboard','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
 ['Collection','/collection','M4 4h5v16H4zM12 5l5-1 4 15-5 1z'],
 ['Evaluation','/admin/evaluation','M3 6l2 2 4-5M12 6h9M3 16l2 2 4-5M12 16h9'],
 ['Formula Manager','/admin/formulas','M8 3h8M10 3v7L4 20h16l-6-10V3M8 14h8'],
 ['Sample Manager','/admin/samples','M8 3h8v4H8zM9 7l-3 5v9h12v-9l-3-5M6 14h12'],
 ['Application Manager','','M3 5h18v14H3zM3 10h18M9 10v9'],
 ['Shipping Manager','/shipping','M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10'],
 ['Customer Service','/customer-service','M3 16v-5a9 9 0 0 1 18 0v6q0 5-9 5M3 11h4v7H3zM17 11h4v7h-4z'],
 ['Inventory Manager','','M3 4h18v6H3zM5 10v11h14V10M10 14h4'],
 ['Maintenance','/maintenance','M3 6h7m4 0h7M3 18h11m4 0h3M10 4h4v4h-4zM14 16h4v4h-4z'],
 ['Reports','/reports','M3 3v18h19M8 16v-5M13 16V5M18 16V8']
 ];
 constructor(){
  if(this.home){this.w.load();this.load()}
  else{
   this.route.queryParamMap.subscribe(x=>{this.q=x.get('q')||'';this.status=x.get('status')||(this.q?'All':this.purpose==='Project Manager'?'New':'Open');this.select()});
   this.load()
  }
 }
 load(){
  this.loading=true;this.error='';
  this.w.http.get<any[]>('/api/service-projects').subscribe({next:r=>{
    this.rows=r;this.divisions=[...new Set(r.map(x=>x.division).filter(Boolean))];this.select();this.loading=false
   },error:()=>{this.loading=false;this.error='Project list unavailable.'}})
 }
 cells(r:any){return [String(r.id).padStart(6,'0'),r.name,r.created?formatDate(r.created,'dd/MM/yyyy','en-US'):r.brief_date,r.status,r.division,r.short_name,r.customer,r.creators,r.approved?'Approved':r.status==='New'?'Pending':'—'].map(x=>String(x||'—'))}
 stages=['New','Open','Closed'];
 count(status:string){return this.rows.filter(r=>r.status===status).length}
 get pending(){return this.rows.filter(r=>r.status==='New'&&!r.approved).sort((a,b)=>(a.client_date||'9999').localeCompare(b.client_date||'9999')).slice(0,4)}
 visible(){return this.rows.filter(r=>(this.status==='All'||r.status===this.status)&&(this.division===''||this.division===r.division)&&(this.purpose!=='Formula Manager'||r.project_type==='Matching')&&(this.key==='Name'?r.name+' '+r.customer+' '+r.id:this.cells(r)[this.columns.indexOf(this.key)]).toLowerCase().includes(this.q.trim().toLowerCase()))}
 select(){this.choice=this.visible()[0]}
 open(r:any,edit=false){if(r)this.router.navigate(['/projects',r.id,...(edit?['allocation']:[])])}
 export(){excel('Project Manager',[this.columns,...this.visible().map(x=>this.cells(x))])}
}
