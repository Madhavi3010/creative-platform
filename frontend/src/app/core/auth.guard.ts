import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';
export const authenticated: CanActivateFn = () => inject(AuthService).loggedIn() || inject(Router).createUrlTree(['/login']);
export const roleGuard = (roles:Role[]): CanActivateFn => () => inject(AuthService).hasRole(...roles) || inject(Router).createUrlTree(['/']);
