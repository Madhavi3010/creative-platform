import {Injectable,inject} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {AuthService} from './auth.service';

@Injectable({providedIn:'root'})
export class Workspace {
 http=inject(HttpClient); auth=inject(AuthService);
 prefs:any={}; unread=0; pending=0; permissions:string[]=[];
 modules=[
  ['Messages','/messages'],['Project Manager','/projects'],['New Project','/projects/new','Sales','Admin'],
  ['Customer Service','/customer-service','Sales','Admin'],['Reports','/reports'],
  ['Collection','/collection','Evaluator','Admin','Perfumer'],['Evaluation','/evaluation','Evaluator'],
  ['Formula Manager','/queue','Perfumer'],['Sample Manager','/samples','Shipper','Sampler'],
  ['Shipping Manager','/shipping','Shipper'],['Maintenance','/maintenance'],['Notes','/notes']
 ];
 get available(){return this.modules.filter(([name,url,...roles])=>name==='Maintenance'?this.can('Customer'):!roles.length||roles.some(r=>this.auth.user()?.roles.some(x=>x===r)))}
 get favourites(){return this.available.filter(m=>this.prefs.favourites?.includes(m[0]))}
 can(key:string){return this.auth.hasRole('Admin')||this.permissions.includes(key)}
 load(){
  this.permissions=[];this.prefs={};this.pending=this.unread=0;
  this.http.get<any>('/api/workspace').subscribe(x=>{
   this.prefs=x.prefs||{};this.unread=x.unread;this.pending=x.pending;this.permissions=x.permissions||[];
  })
 }
}
