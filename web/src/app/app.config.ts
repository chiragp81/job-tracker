import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { JobsRepository } from './core/jobs/jobs.repository';
import { LocalJobsRepository } from './core/jobs/local-jobs.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: JobsRepository, useClass: LocalJobsRepository },
  ],
};
