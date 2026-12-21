import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import { CommonModule, formatDate } from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {Workspace} from '../../core/workspace';
import {excel} from '../../core/export';
@Component({
    imports: [CommonModule, FormsModule, RouterLink], changeDetection: ChangeDetectionStrategy.Eager,
 templateUrl: 'messages.html'
})
export class MessagesComponent{
 w=inject(Workspace);http=this.w.http;rows:any[]=[];view:any[]=[];selected:any;
 senders:string[]=[];kinds:string[]=[];date='All';begin='';end='';sender='';kind='';show=false;error='';checked=new Set<number>();
 constructor(){this.load()}
 load(){this.error='';this.http.get<any[]>('/api/messages').subscribe({next:r=>{
 this.rows=r;this.senders=[...new Set(r.map(x=>x.sender))];this.kinds=[...new Set(r.map(x=>x.kind))];this.filter();this.w.load()
 },error:()=>this.error='Could not load messages.'})}
 filter(){
  this.checked.clear();
  this.view=this.rows.filter(x=>{
   const d=formatDate(x.created_at,'yyyy-MM-dd','en-US');
   return (this.show||!x.read_at)&&(!this.sender||this.sender===x.sender)&&(!this.kind||this.kind===x.kind)&&
   (this.date==='All'||((!this.begin||d>=this.begin)&&(!this.end||d<=this.end)))
  });
  this.selected=this.view[0]
 }
 toggle(id:number){if(this.checked.has(id))this.checked.delete(id);else this.checked.add(id)}
 all(){this.checked=this.checked.size===this.view.length?new Set():new Set(this.view.map(x=>x.id))}
 batch(archive:boolean){
  const ids=this.checked.size?[...this.checked]:[this.selected.id];
  if(archive&&!confirm('Remove '+ids.length+' message(s) from your inbox?'))return;
  this.http.post('/api/messages/batch?archive='+archive,ids).subscribe({next:()=>this.load(),error:()=>this.error='Update failed.'})
 }
 export(){excel('Messages',[['Date','Time','From','Type','Subject','Message'],...this.view.map(x=>[formatDate(x.created_at,'dd/MM/yyyy','en-US'),formatDate(x.created_at,'HH:mm','en-US'),x.sender,x.kind,x.subject||'',x.body||''])])}
}
