// Shared services and base classes for the pattern fixtures. Not components.
import { Injectable, signal } from '@angular/core';
import { Observable, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DataService {
  items$: Observable<string[]> = of([]);
  current = 1;
  list: string[] = [];
  count = () => 2;
  total = signal(0);
  load(cb: (v: string[]) => void) {}
  store(v: unknown) {}
  get(id: string): Observable<string> { return of(id); }
  size() { return this.list.length; }
  upper(v: string) { return v.toUpperCase(); }
  bump() { this.current++; }
  add(x: string) { this.list.push(x); }
}

export class IconService { readonly home = 'home'; }

export class ShareService {
  #choice = signal('a');
  readonly choice = this.#choice.asReadonly();
  pick(v: string) { this.#choice.set(v); }
}

export class UserService {
  userState = signal({ admin: false });
  isAdmin() { return this.userState().admin; }
}

export class SearchService {
  constructor(private http: any) {}
  search(q: string): Observable<string[]> { return this.http.get(q); }
}

export class PlatformService {
  device = '';
  constructor() { this.device = 'web'; }
}

export class OverlayService { overlayRef: any = { detach() {} }; }

export class StateService {
  announcement = signal('');
  counter = signal(0);
}

export class SettingsService { tileset = signal('a'); }

export class ApiService {
  fetch(): Promise<string[]> { return Promise.resolve([]); }
}

export abstract class BaseSync {
  caption = '';
  protected setCaption(v: string) { this.caption = v; }
}

export abstract class BaseAsync {
  entries: number[] = [];
  protected load(src: any) { src.subscribe((v: number[]) => { this.entries = v; }); }
}

export const TEMPLATE_CONST = `<p>dynamic</p>`;
export const META = { selector: 'app-meta', template: `<p>meta</p>` };
