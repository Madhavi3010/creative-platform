import {ThemeComponent} from '../../core/theme.component';

import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
@Component({
    imports: [ThemeComponent, FormsModule], template: `<div class="login-page"><app-theme/><form class="login-card" (ngSubmit)="login()"><h1>CREATIVE</h1><p>Sign in to manage your sample workflows.</p><label>User ID<input name="username" required [(ngModel)]="username" autocomplete="username" /></label><label>Password<input name="password" [type]="show?'text':'password'" required [(ngModel)]="password" autocomplete="current-password" /></label><button class="text-btn" type="button" (click)="show=!show">{{show?'Hide':'Show'}} password</button>@if (error()) {<div class="alert" >{{error()}}</div>}<button class="btn primary full" [disabled]="busy()">{{busy() ? 'Signing in…' : 'Log In'}}</button><small>Use the credentials provided by your administrator.</small></form></div>`, changeDetection: ChangeDetectionStrategy.Eager,
 styles: [`.login-page{min-height:100vh;display:grid;place-items:center;background:#f0f2ff}.login-card{width:min(420px,90vw);background:#fff;padding:42px;border-radius:20px;box-shadow:0 22px 70px #25245b19;display:grid;gap:15px}.login-logo{font-size:36px;color:#5b5fef}.login-card h1{margin:0}.login-card p{color:#7b8499;margin:0 0 8px}.login-card small{color:#838ba0;text-align:center}.full{width:100%}`]
})
export class LoginComponent {private auth=inject(AuthService);private router=inject(Router);show=false;username='';password='';busy=signal(false);error=signal('');login(){this.busy.set(true);this.error.set('');this.auth.login(this.username,this.password).subscribe({next:()=>this.router.navigateByUrl('/'),error:()=>{this.error.set('Sign in failed. Check your credentials or API connection.');this.busy.set(false);}});}}
