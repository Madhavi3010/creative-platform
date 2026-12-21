import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {Workspace} from '../../core/workspace';

@Component({
    imports: [CommonModule, FormsModule, RouterLink], changeDetection: ChangeDetectionStrategy.Eager,
 templateUrl: 'tools.html'
})
export class ToolsComponent {
 w=inject(Workspace);http=this.w.http;
 page=inject(ActivatedRoute).snapshot.data['title'];
 rows:any[]=[];selected:any;draft:any={};prefs:any={};refs:any={};account:any={role:'Sales'};pass:any={};q:any={};
 msg='';error='';uid=0;rights:string[]=[];section='';search='';
 permissions=['Customer','Customer.Edit','Customer.Delete','Customer.Export'];
 groups=[
 ['Customers & partners','Customer','Customer Locations','Client Contacts','Vendor'],
 ['Formulation','Base','Application','Olfactory','Gustatory Descriptors','CAS','Raw Material','Raw Material Cost','Dilution','Dilution %','Search and Replace','Raw Material Where Used'],
 ['Regulatory & quality','Regulatory Type','Regulatory Descriptors','Allergen Documents Setup','IFRA Class','Hazard Codes','QC Test Method','QC Test Group','QC Specification'],
 ['Regional & finance','Country','Country : State','Currency','Exchange Rate','Unit of Measure','Cost Book','Division'],
 ['Administration','User','User Security','Function Security','User Group','Email Event','Menu Item','Export Data','Import Master Data','System Defaults']];
 live=['Customer','Customer Locations','Client Contacts','User','User Security','Function Security'];
 constructor(){
  if(this.page==='Notes')this.reload();
  if(['Settings','Maintenance'].includes(this.page))this.http.get('/api/lookups').subscribe(x=>this.refs=x);
  if(this.page==='Settings')this.http.get<any>('/api/workspace').subscribe(x=>this.prefs={position:'Middle',filter:'Name',color:'N/A',favourites:[],...x.prefs});
  if(this.page==='Reports')this.http.get<any[]>('/api/projects').subscribe(x=>this.rows=x);
 }
 reload(){this.http.get<any[]>('/api/notes').subscribe(x=>{this.rows=x;this.selected=x[0]})}
 matches(s:string){return s.toLowerCase().includes(this.search.toLowerCase())}
 filtered(){return this.rows.filter(r=>['subject','author','body'].every(k=>String(r[k]||'').toLowerCase().includes((this.q[k]||'').toLowerCase()))&&(!this.q.begin||r.stamp.slice(0,10)>=this.q.begin)&&(!this.q.end||r.stamp.slice(0,10)<=this.q.end))}
 save(path:string,body:any,put=false){
  this.msg=this.error='';
  (put?this.http.put('/api/'+path,body):this.http.post('/api/'+path,body)).subscribe({next:()=>{
   this.msg='Saved successfully.';
   if(path==='preferences')this.w.prefs=structuredClone(this.prefs);
   if(path==='notes'){this.draft={};this.reload()}
   if(path==='accounts'){this.account={role:'Sales'};this.http.get('/api/lookups').subscribe(x=>this.refs=x)}
   if(path==='password')this.pass={};
  },error:()=>this.error='Unable to save. Check the values and your permissions.'})
 }
 toggle(list:string[],v:string){let i=list.indexOf(v);if(i<0)list.push(v);else list.splice(i,1)}
 access(){this.rights=[];const id=this.uid;this.http.get<string[]>('/api/access/'+id).subscribe(x=>{if(id===this.uid)this.rights=x})}
}
