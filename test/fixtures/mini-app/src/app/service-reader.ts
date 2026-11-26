import { Component, inject } from '@angular/core';
import { DataService } from './data.service';
@Component({ selector: 'app-service-reader', template: `{{ data.current }} {{ data.count() }}` })
export class ServiceReaderComponent { data = inject(DataService); }
