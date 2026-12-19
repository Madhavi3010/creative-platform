import { Injectable, computed, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { User, Role } from './models';

@Injectable({providedIn:'root'})
export class AuthService {
  private http = inject(HttpClient);
  session = signal<{token:string; user:User} | null>(null);
  user = computed(() => this.session()?.user ?? null);
  loggedIn = computed(() => !!this.session()?.token);
  hasRole(...roles: Role[]) { return !!this.user()?.roles.some(r=>roles.includes(r)); }
  login(username:string,password:string) { return this.http.post<{token:string;user:User}>('/api/auth/login',{username,password}).pipe(tap(s=>{this.session.set(s);})); }
  logout() { this.session.set(null); }
}
