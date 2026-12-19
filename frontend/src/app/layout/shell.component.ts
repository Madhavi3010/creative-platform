import {ThemeComponent} from '../core/theme.component';
import {Location} from '@angular/common';
import {Workspace} from '../core/workspace';
import {Component,inject} from '@angular/core';
import {Router,RouterLink,RouterLinkActive,RouterOutlet} from '@angular/router';
import {CommonModule} from '@angular/common';
import {AuthService} from '../core/auth.service';
@Component({standalone:true,imports:[ThemeComponent,RouterLink,RouterLinkActive,RouterOutlet,CommonModule],template:`
<div class="app-layout" (keydown.escape)="menu=false;fav=false">
<button class="shade" *ngIf="menu" (click)="menu=false" aria-label="Close menu"></button>
<aside class="sidebar" [class.shown]="menu" (click)="menu=false">
<a class="brand" routerLink="/"><svg viewBox="0 0 40 40" width="38" fill="none" stroke="white" stroke-width="1.6"><ellipse *ngFor="let a of angles" cx="20" cy="12" rx="5" ry="10" [attr.transform]="'rotate('+a+' 20 20)'"/></svg>Creative</a>
<ng-container *ngFor="let group of groups">
<div class="sidebar-caption">{{group.label}}</div>
<ng-container *ngFor="let link of group.links">
<a *ngIf="allowed(link.roles)" [routerLink]="link.url" routerLinkActive="active" [routerLinkActiveOptions]="{exact:link.url==='/'}">
<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path [attr.d]="link.icon"/></svg>{{sales && link.url==='/'?'Home':(sales || auth.hasRole('Admin')) && link.url==='/projects'?'Project Manager':link.title}}</a>
</ng-container></ng-container>
<a routerLink="/maintenance" routerLinkActive="active" *ngIf="w.can('Customer')">Maintenance</a>
<a routerLink="/reports" routerLinkActive="active">Reports</a>
<a *ngIf="sales" routerLink="/projects/new">＋ New Project</a><a *ngIf="sales" routerLink="/dashboard">Dashboard</a><div class="sidebar-spacer"></div>
<button class="text-btn" (click)="auth.logout();router.navigateByUrl('/login')">Sign out</button>
</aside>
<main class="main"><header class="topbar">
<button class="menu" (click)="menu=!menu" aria-label="Toggle menu">☰</button>
<form class="searchbar" (submit)="$event.preventDefault(); search(q.value)">
<svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
<input #q type="search" placeholder="Search projects or customers" aria-label="Search projects or customers"></form>
<div class="top-actions"><button class="text-btn" aria-label="Back" (click)="loc.back()">←</button><button class="text-btn" aria-label="Forward" (click)="loc.forward()">→</button>
<a routerLink="/">Home</a><button class="text-btn" aria-label="Favourites" (click)="fav=!fav">★</button>
<a routerLink="/notes">Notes</a><a routerLink="/settings">Settings</a>
<div class="fav-menu" *ngIf="fav"><a *ngFor="let m of w.favourites" [routerLink]="m[1]">{{m[0]}}</a><a routerLink="/settings">Manage favourites</a></div><a routerLink="/messages" aria-label="Inbox"><svg width="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M5 17h14l-1-5q0-9-6-9t-6 9zM10 20q2 2 4 0"/></svg></a>
<app-theme/><div class="avatar">{{initials}}</div><div class="user-meta"><b>{{auth.user()?.displayName}}</b><small>{{role}}</small></div></div>
</header><section class="content"><router-outlet (activate)="fav=false"/></section></main></div>`})
export class ShellComponent {
 w=inject(Workspace);loc=inject(Location);fav=false;constructor(){this.w.load()}
 auth=inject(AuthService);router=inject(Router);menu=false;today=new Date();
 sales=this.auth.user()?.roles.join()==='Sales';
 angles=[0,45,90,135,180,225,270,315];
 initials=this.auth.user()?.displayName.split(' ').map(x=>x[0]).slice(0,2).join('');
 role=this.auth.user()?.roles.join(' · ');
 search(q:string){this.router.navigate(['/projects'],{queryParams:{q:q.trim()}})}
 allowed(roles:any){return !roles||this.auth.hasRole(...roles)}
 groups:any[]=[
 {label:'Workspace',links:[
 {title:'Overview',url:'/',icon:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'},
 {title:'My queue',roles:['Admin','Evaluator','Perfumer','Shipper','Sampler'],url:'/queue',icon:'M3 6l2 2 4-5M12 6h9M3 16l2 2 4-5M12 16h9'},
 {title:'Projects',url:'/projects',icon:'M2 6h8l2 3h10v11H2zM2 9h11'},
 {title:'Messages',url:'/messages',icon:'M3 4h18v14H9l-6 4zM8 9h8M8 13h5'}]},
 {label:'Studio',links:[
 {title:'Collection',url:'/collection',roles:['Evaluator','Perfumer','Admin'],icon:'M4 4h5v16H4zM12 5l5-1 4 15-5 1z'},
 {title:'Customer service',url:'/customer-service',roles:['Sales','Admin'],icon:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7'},
 {title:'Samples',url:'/samples',roles:['Sampler','Shipper'],icon:'M8 3h8M10 3v7L4 20h16l-6-10V3M8 14h8'},
 {title:'Shipping',url:'/shipping',roles:['Shipper'],icon:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10'}]}];
}
