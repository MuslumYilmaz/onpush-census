// Pattern-level runtime proof for the OnPush readiness report. Each scenario is one component class in three variants
// (Eager, OnPush, OnPush plus the fix the report names). A test clicks "start", waits past the asynchronous write, reads
// the rendered value, and for the OnPush variant clicks "poke" (a plain template event) and reads again.
import { test, expect, type Page } from '@playwright/test';

const SCENARIOS = [
  { id: 'p1', title: '1. field written in a subscribe callback', expectStale: true, hasFixed: true },
  { id: 'p2', title: '2. field written inside an RxJS operator', expectStale: true, hasFixed: true },
  { id: 'p3', title: '3. field written after an await', expectStale: true, hasFixed: true },
  { id: 'p4', title: '4. field written in a .then callback', expectStale: true, hasFixed: true },
  { id: 'p5', title: '5. parent mutates an object bound to a child', expectStale: true, hasFixed: true, poke: false },
  { id: 'p7', title: '7. field written in a timer', expectStale: true, hasFixed: true },
  { id: 'p8', title: '8. effect writing a plain field', expectStale: true, hasFixed: true },
  { id: 'p9', title: '9. writeValue() in a ControlValueAccessor', expectStale: true, hasFixed: true, poke: false },
  { id: 'p10', title: '10. async-piped observable assigned in ngAfterViewInit', expectStale: true, hasFixed: true, noStart: true },
  { id: 'p10b', title: '10b. markForCheck() inside ngAfterViewInit (not a fix)', expectStale: true, hasFixed: false, noStart: true, onlyOnPush: true },
  { id: 'p10c', title: '10c. not counted: field written in ngAfterContentInit', expectStale: false, hasFixed: false, noStart: true },
  { id: 'p11', title: '11. hand-added listener', expectStale: true, hasFixed: true },
  { id: 'p12', title: '12. write into a child through a view query', expectStale: true, hasFixed: true, poke: false },
  { id: 'p13', title: '13. componentRef.instance written after creation', expectStale: true, hasFixed: true, poke: false },
  { id: 'p14', title: '14. ApplicationRef.tick() after a write', expectStale: true, hasFixed: true },
  { id: 'p15', title: '15. not counted: form status read next to [formGroup] (a signal since Angular 19)', expectStale: false, hasFixed: false },
  { id: 'p15b', title: '15b. form value read, no form directive in the view', expectStale: true, hasFixed: false, onlyOnPush: true },
  { id: 'p15c', title: '15c. form status read, no form directive in the view', expectStale: true, hasFixed: false, onlyOnPush: true },
  { id: 'p16', title: '16. not counted: signal set in the same callback', expectStale: false, hasFixed: false, onlyOnPush: true },
] as const;

const SETTLE_MS = 900; // every asynchronous write lands 250 ms after start

async function readValue(page: Page, id: string) { return ((await page.getByTestId(`${id}-value`).textContent()) ?? '').trim(); }

for (const s of SCENARIOS) {
  const variants = 'onlyOnPush' in s && s.onlyOnPush ? ['onpush'] : ['eager', 'onpush', ...(s.hasFixed ? ['fixed'] : [])];
  for (const v of variants) {
    test(`${s.title} [${v}]`, async ({ page }) => {
      await page.goto('/');
      const id = `${s.id}-${v}`;
      const before = 'noStart' in s && s.noStart ? '0' : await readValue(page, id);
      // scenarios without a start button write during the first check; a "nudge" is a template event outside every scenario
      await page.getByTestId('noStart' in s && s.noStart ? 'nudge' : `${id}-start`).click();
      await page.waitForTimeout(SETTLE_MS);
      const after = await readValue(page, id);
      const stale = after === before;
      if (v === 'onpush' && s.expectStale) {
        expect(stale, `${id}: stale after the asynchronous write (still "${after}")`).toBe(true);
        if (!('poke' in s && s.poke === false)) {
          await page.getByTestId(`${id}-poke`).click();
          await expect(page.getByTestId(`${id}-value`), `${id}: rendered after a template event`).not.toHaveText(before);
        }
      } else {
        expect(stale, `${id}: fresh after the asynchronous write (was "${before}", now "${after}")`).toBe(false);
      }
    });
  }
}
