import { InjectionToken } from '@angular/core';

/** Base address of the API, without a trailing slash. Empty when there is no API. */
export const API_URL = new InjectionToken<string>('API_URL');
