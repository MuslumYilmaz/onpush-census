import { Injectable } from '@angular/core';
import { Observable, timer, map } from 'rxjs';

/** Every source here answers asynchronously, 250 ms after it is asked, so a write that depends on it lands outside the click that started it. */
@Injectable({ providedIn: 'root' })
export class DataService {
  readonly delay = 250;
  items$(): Observable<string[]> { return timer(this.delay).pipe(map(() => ['a', 'b', 'c'])); }
  fetch(): Promise<string[]> { return new Promise((resolve) => setTimeout(() => resolve(['a', 'b', 'c']), this.delay)); }
}
