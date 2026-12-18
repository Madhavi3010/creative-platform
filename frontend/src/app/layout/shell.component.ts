import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgFor, NgIf } from '@angular/common';
import { AuthService } from '../core/auth.service';
@Component({standalone:true,imports:[RouterLink,RouterLinkActive,RouterOutlet,NgFor,NgIf],template:`
<div class="app-layout">
 <aside class="sidebar">
  <a class="brand" routerLink="/"><span class="brand-mark">✦</span> Creative <span class="brand-dot">●</span></a>
  <div class="sidebar-caption">WORKFLOW</div>
  <a routerLink="/" [routerLinkActiveOptions]="{exact:true}" routerLinkActive="active">⌂ <span>Home</span></a>
  <a routerLink="/queue" routerLinkActive="active">☷ <span>My queue</span></a>
  <a routerLink="/projects" routerLinkActive="active">▤ <span>Projects</span></a>
  <a *ngIf="auth.hasRole('Sales')" routerLink="/projects/new" routerLinkActive="active">⊕ <span>New project</span></a>
  <a routerLink="/collection" routerLinkActive="active">◈ <span>Collection</span></a>
  <a routerLink="/customer-service" routerLinkActive="active">◎ <span>Customer Service</span></a>
  <div class="sidebar-caption">OPERATIONS</div>
  <a *ngIf="auth.hasRole('Evaluator')" routerLink="/queue" routerLinkActive="active">◇ <span>Evaluation</span></a>
  <a *ngIf="auth.hasRole('Perfumer')" routerLink="/queue" routerLinkActive="active">⚗ <span>Formula Manager</span></a>
  <a *ngIf="auth.hasRole('Shipper','Sampler')" routerLink="/samples" routerLinkActive="active">▣ <span>Samples & shipping</span></a>
  <a routerLink="/shipping" routerLinkActive="active">⇧ <span>Shipping Manager</span></a>
  <a routerLink="/application-manager" routerLinkActive="active">▦ <span>Application Manager</span></a>
  <a routerLink="/inventory" routerLinkActive="active">▥ <span>Inventory</span></a>
  <a routerLink="/dashboard" routerLinkActive="active">▧ <span>Dashboard</span></a>
  <a routerLink="/reports" routerLinkActive="active">▤ <span>Reports</span></a>
  <a *ngIf="auth.hasRole('Admin')" routerLink="/maintenance" routerLinkActive="active">⚙ <span>Maintenance</span></a>
  <div class="sidebar-caption">COMMUNICATION</div>
  <a routerLink="/messages" routerLinkActive="active">✉ <span>Messages</span></a>
  <div class="sidebar-spacer"></div><div class="sidebar-foot">Internal office system · v0.1</div>
 </aside>
 <main class="main">
  <header class="topbar"><div class="top-search">⌕ <input aria-label="Search projects" placeholder="Search projects, customers or formulas" disabled title="Global search pending API" /></div>
   <div class="top-actions"><span class="date">Creative workspace</span><a routerLink="/messages" aria-label="Messages">♧</a><div class="avatar">{{ initials() }}</div><div class="user-meta"><b>{{auth.user()?.displayName}}</b><small>{{auth.user()?.roles?.join(', ')}}</small></div><button class="text-btn" (click)="logout()">Sign out</button></div>
  </header><section class="content"><router-outlet /></section><footer>© 2026 Creative Platform · Internal use only</footer>
 </main>
</div>`})
export class ShellComponent {auth=inject(AuthService);private router=inject(Router);initials(){return (this.auth.user()?.displayName || 'U').split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase();} logout(){this.auth.logout();this.router.navigateByUrl('/login');}}
