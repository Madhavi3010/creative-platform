import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {RouterLink} from '@angular/router';
import {Workspace} from '../../core/workspace';

@Component({
    imports: [CommonModule, RouterLink], changeDetection: ChangeDetectionStrategy.Eager,
 template: `
<div class="lead"><div><div class="eyebrow">SALES / HOME</div><h1>Welcome, {{w.auth.user()?.displayName}}</h1></div>
<span class="muted">{{today|date:'EEEE, d MMMM yyyy'}}</span></div>
<div class="sales-grid">
  @for (m of modules; track m; let i = $index) {
    <a [routerLink]="m[1]">
      <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path [attr.d]="m[3]"/></svg>
      @if (i<2) {
        <strong>{{i===0?w.unread:w.pending}} {{i===0?'unread':'pending'}}</strong>
      }</div>
      <h2>{{m[0]}} <span>↗</span></h2><p>{{m[2]}}</p>
    </a>
  }</div>`
})
export class SalesComponent{
 w=inject(Workspace);today=new Date();
 constructor(){this.w.load()}
 modules=[
 ['Messages','/messages','Read project and shipping updates','M2 5h20v14H2zM2 5l10 8 10-8M2 19l7-8M22 19l-7-8'],
 ['Project Manager','/projects','Find and track your projects','M3 5h7l2 3h9v5M3 5v15h9M18 13a3 3 0 1 0 .1 0M20 19l3 3'],
 ['New Project','/projects/new','Create a customer request','M8 4H4v18h16V4h-4M8 2h8v5H8zM12 11v7M9 14.5h6'],
 ['Customer Service','/customer-service','Review submissions and record feedback','M3 14v-3a9 9 0 0 1 18 0v6q0 5-9 5M3 11h4v7H3zM17 11h4v7h-4z'],
 ['Reports','/reports','Review project status by customer','M3 3v18h19M8 16v-5M13 16V5M18 16V8']
 ];
}
