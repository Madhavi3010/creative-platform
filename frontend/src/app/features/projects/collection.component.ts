import {Component,inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ApiService} from '../../core/api.service';
@Component({standalone:true,imports:[CommonModule,FormsModule],template:`
<div class="lead"><h1>Collection</h1></div>
<section class="panel"><h2>Finalized formulas</h2>
<input type="search" placeholder="Search by name or final code" aria-label="Filter formulas" [(ngModel)]="q">
<table><thead><tr><th>Code</th><th>Formula</th><th>Status</th></tr></thead>
<tbody><tr *ngFor="let f of results()"><td>{{f.finalCode}}</td><td>{{f.name}}</td><td>{{f.status}}</td></tr></tbody></table>
<p *ngIf="!results().length">{{message}}</p></section>`})
export class CollectionComponent {
 rows:any[]=[];q='';message='Loading…';
 constructor(){inject(ApiService).collection().subscribe({next:x=>{this.rows=x;this.message='No matching formulas'},error:()=>this.message='Unable to load the collection.'})}
 results(){return this.rows.filter(f=>(f.name+' '+f.finalCode).toLowerCase().includes(this.q.trim().toLowerCase()))}
}
