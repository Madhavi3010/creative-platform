import {Workspace} from '../../core/workspace';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink,ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Project } from '../../core/models';

@Component({
    imports: [CommonModule, FormsModule, RouterLink], changeDetection: ChangeDetectionStrategy.Eager,
 template: `
<div class="lead"><div><h1>{{title}}</h1><p>{{home?'Track your fragrance projects from brief to delivery.':'Find a project and open its workflow.'}}</p></div>
@if (auth.hasRole('Sales')) {
  <a routerLink="/projects/new" class="btn primary">＋ New project</a>
}</div>
@if (failed) {
  <div class="alert">Projects could not be loaded. <button class="btn" (click)="load()">Retry</button></div>
}
@if (home && auth.hasRole('Sales')) {
  <div class="quick">@for (m of w.available.slice(0,5); track m) {
    <a [routerLink]="m[1]">{{m[0]}} @if (m[0]==='Messages'||m[0]==='Project Manager') {
      <strong>{{m[0]==='Messages'?w.unread:w.pending}}</strong>
    }</a>
  }</div>
}
@if (home) {
  <div class="metrics">
    @for (tag of tags; track tag; let i = $index) {
      <button (click)="filter=tag" [class.picked]="filter===tag" [attr.aria-pressed]="filter===tag">
        <span class="symbol"><svg width="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="icons[i]"/></svg></span>
        <span>{{i?tag:'Total'}} projects<strong>{{loading?'–':count(tag)}}</strong></span></button>
      }</div>
    }
    <div [class.board]="home">
      <section class="panel project-list" [attr.data-highlight]="w.prefs.color">
        <div class="panel-head"><h2>{{filter==='All'?'All':filter}} projects</h2>
        <select aria-label="Project status" [(ngModel)]="filter">@for (s of tags; track s) {
          <option [value]="s">{{s==='All'?'All statuses':s}}</option>
        }</select></div>
        @if (!home) {
          <input type="search" aria-label="Filter projects" placeholder="Filter by project, customer or ID" [(ngModel)]="query">
        }
        <div class="table-wrap"><table><thead><tr><th>Project name</th><th>Customer</th><th>Type</th><th>Status</th><th></th></tr></thead><tbody>
        @for (p of visible(); track p) {
          <tr><td><a class="project-name" [routerLink]="['/projects',p.id]"><span class="tile">{{p.name.slice(0,1)}}</span><span>{{p.name}}<small>PRJ-{{p.id|number:'3.0-0'}}</small></span></a></td><td>{{p.customerName}}</td><td>{{p.projectType}}</td><td><span class="pill" [attr.data-status]="p.status">{{p.status}}</span></td><td><a [routerLink]="['/projects',p.id]" [attr.aria-label]="'Open '+p.name">›</a></td></tr>
        }
        @if (!visible().length) {
          <tr><td colspan="5" class="empty">{{loading?'Loading projects…':failed?'Data unavailable':'No matching projects'}}</td></tr>
        }
      </tbody></table></div>
      @if (home) {
        <a class="all-link" routerLink="/projects">View all projects →</a>
      }
    </section>
    @if (home) {
      <div><section class="panel"><h2>Project mix</h2>
      <div class="ring" [style.background]="ring"><div><b>{{rows.length}}</b>Projects</div></div>
      @for (t of types; track t; let i = $index) {
        <div class="legend"><i [class.light]="i%2"></i>{{t}}<b>{{total(t)}}</b></div>
      }</section>
      <a [routerLink]="auth.hasRole('Sales')?'/projects':'/queue'" class="queue-card"><span>{{auth.hasRole('Sales')?'Project Manager':'My queue'}}</span><b>Review pending work →</b></a></div>
    }
  </div>`
})
export class HomeComponent {
 w=inject(Workspace);auth=inject(AuthService);api=inject(ApiService);route=inject(ActivatedRoute);
 title=this.route.snapshot.data['title']||'Overview';home=this.title==='Overview'||this.title==='Dashboard';
 rows:Project[]=[];loading=true;failed=false;query='';filter='All';tags=['All','New','Open','Closed'];
 icons=['M2 5h8l2 3h10v12H2zM2 9h19','M12 3a9 9 0 1 0 .1 0M8 12h8M12 8v8','M12 3a9 9 0 1 0 .1 0M12 7v5l4 2','M12 3a9 9 0 1 0 .1 0M8 12l3 3 5-6'];
 types=['Matching','Collection'];
 constructor(){this.route.queryParamMap.subscribe(params=>this.query=params.get('q')||'');this.load()}
 load(){this.failed=false;this.loading=true;this.api.projects().subscribe({next:v=>{this.w.load();this.rows=[...v].sort((a,b)=>b.id-a.id);this.loading=false},error:()=>{this.loading=false;this.failed=true}})}
 total(t:string){return this.rows.filter(x=>x.projectType===t).length}
 get ring(){return this.rows.length?'conic-gradient(#6554df '+100*this.total('Matching')/this.rows.length+'%,#c8c0ff 0)':'#ececf5'}
 count(s:string){return this.rows.filter(p=>s==='All'||p.status===s).length}
 visible(){return this.rows.filter(p=>(this.filter==='All'||this.filter===p.status)&&[p.name,p.customerName,p.id,'PRJ-'+String(p.id).padStart(3,'0')].join(' ').toLowerCase().includes(this.query.trim().toLowerCase())).slice(0,this.home?6:undefined)}
}
