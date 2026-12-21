import {Component, Injectable, inject, signal, DOCUMENT, ChangeDetectionStrategy} from '@angular/core';


@Injectable({providedIn:'root'})
class Theme {
  private root=inject(DOCUMENT).documentElement;
  private key='creative.theme';
  dark=signal(false);
  constructor(){
    try { this.dark.set(localStorage.getItem(this.key)==='dark'); } catch { /* Embedded previews may block storage. */ }
    this.apply();
  }
  toggle(){
    this.dark.update(current=>!current);
    this.apply();
    try { localStorage.setItem(this.key,this.dark()?'dark':'light'); } catch { /* Retain in memory. */ }
  }
  private apply(){this.root.classList.toggle('dark',this.dark())}
}

@Component({selector:'app-theme',standalone:true,changeDetection: ChangeDetectionStrategy.Eager,
template:`
<button class="theme-toggle" type="button" role="switch" aria-label="Dark mode"
 [attr.aria-checked]="theme.dark()" [title]="theme.dark()?'Switch to light mode':'Switch to dark mode'" (click)="theme.toggle()">
 <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
 <path [attr.d]="theme.dark()?'M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z':'M12 7a5 5 0 1 1-.01 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5'"/>
 </svg>{{theme.dark()?'Dark':'Light'}}<span class="theme-track"></span>
</button>`})
export class ThemeComponent {theme=inject(Theme)}
