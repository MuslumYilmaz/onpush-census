export abstract class BaseList {
  entries: number[] = [];
  protected load(src: any) { src.subscribe((v: number[]) => { this.entries = v; }); }
}
