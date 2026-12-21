import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { expect, it } from 'vitest';
import { routes } from './app.routes';

it('redirects a signed-out visit to the login screen', async () => {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()]
  });
  const harness = await RouterTestingHarness.create('/projects');
  expect(harness.routeNativeElement?.querySelector('input[type="password"]')).toBeTruthy();
});
