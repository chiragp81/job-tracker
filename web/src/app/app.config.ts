import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { API_URL } from './core/api-url';
import { authInterceptor } from './core/auth/auth.interceptor';
import { JobsRepository } from './core/jobs/jobs.repository';
import { SessionJobsRepository } from './core/jobs/session-jobs.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: API_URL, useValue: environment.apiUrl },
    { provide: JobsRepository, useClass: SessionJobsRepository },
  ],
};
