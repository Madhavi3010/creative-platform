import {Workspace} from '../../core/workspace';
import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {AuthService} from '../../core/auth.service';
import {ApiService} from '../../core/api.service';

@Component({
    imports: [CommonModule, FormsModule, RouterLink], changeDetection: ChangeDetectionStrategy.Eager,
 templateUrl: './detail.html'
})
export class ProjectDetailComponent {
 auth=inject(AuthService);
 api=inject(ApiService);
 http=inject(HttpClient);
 id=Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
 url='/api/projects/'+this.id+'/work';
 p:any={}; w:any={}; refs:any={}; error=''; busy=false;
 d:any={items:[{}],book:inject(Workspace).prefs.book||1,pricing:'Manual',quoteMarkup:0,saleMarkup:0,unit:'g',printCode:true};
 tab='Ingredients'; printType=''; printRow:any;
 constructor(){
  this.api.project(this.id).subscribe(x=>this.p=x);
  this.http.get('/api/lookups').subscribe(x=>this.refs=x);
  this.load();
 }
 load(){this.http.get(this.url).subscribe({next:x=>{this.w=x;this.busy=false},error:()=>{this.busy=false;this.error='Unable to access project workflow.'}})}
 run(op:string,id?:number){
  if(this.busy)return;
  this.busy=true;this.error='';
  const call=op==='start'?this.api.start(this.id):this.http.post(this.url+'/'+op,{...this.d,id});
  call.subscribe({next:()=>{this.d.name='';this.load()},error:e=>{this.busy=false;this.error=e.error?.error||'Check permissions and project status.';window.scrollTo(0,0)}});
 }
 total(){return this.d.items.reduce((sum:number,x:any)=>sum+Number(x.percent||0),0)}
 print(row:any,type:string){this.printType=type;this.printRow=row;setTimeout(()=>window.print(),50)}
}
