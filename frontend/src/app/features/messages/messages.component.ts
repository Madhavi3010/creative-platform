import {HttpClient} from '@angular/common/http';
import {Workspace} from '../../core/workspace';
import { Component,inject,signal } from '@angular/core';
import { NgFor,NgIf } from '@angular/common';
import { ApiService } from '../../core/api.service';
@Component({standalone:true,imports:[NgFor,NgIf],template:`<div class="title-card"><div><div class="eyebrow">COMMUNICATION</div><h1>Messages</h1><p>Notifications and requests for your account.</p></div></div><section class="panel"><div class="panel-head"><h2>Inbox</h2></div><p class="muted" *ngIf="error()">{{error()}}</p><div class="message" *ngFor="let m of messages()"><button class="btn outline" *ngIf="!m.read_at" (click)="read(m)">Mark read</button> <b>{{m.subject || m.title}}</b><p>{{m.body || m.message}}</p></div><div class="empty" *ngIf="!messages().length">No messages available.</div></section>`})
export class MessagesComponent{w=inject(Workspace);http=inject(HttpClient);read(m:any){this.http.post('/api/messages/'+m.id+'/read',{}).subscribe(()=>{m.read_at=true;this.w.load()})}private api=inject(ApiService);messages=signal<any[]>([]);error=signal('');constructor(){this.api.messages().subscribe({next:x=>this.messages.set(x),error:()=>this.error.set('Messaging API is not connected yet.')});}}
