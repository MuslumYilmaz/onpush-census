import { Component } from '@angular/core';
import { DataService } from './data.service';
@Component({ selector: 'app-async', templateUrl: './async.html' })
export class AsyncComponent {
  items: string[] = [];
  constructor(private data: DataService) {}
  ngOnInit() { this.data.items$.subscribe((v) => { this.items = v; }); }
}
