import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { EndpointModuleCatalogItem } from './models/endpoint-catalog.model';
import { DocsDataService } from '../../core/services/docs-data.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'zd-endpoints-catalog',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './endpoints-catalog.component.html',
  styleUrl: './endpoints-catalog.component.scss',
})
export class EndpointsCatalogComponent implements OnInit {
  private readonly docsData = inject(DocsDataService);

  readonly endpoints = signal<EndpointModuleCatalogItem[]>([]);
  readonly filter = signal('');

  readonly filtered = computed(() => {
    const q = this.filter().trim().toLowerCase();
    if (!q) {
      return this.endpoints();
    }
    return this.endpoints().filter((ep) => JSON.stringify(ep).toLowerCase().includes(q));
  });

  ngOnInit(): void {
    this.docsData.getEndpointsCatalog().subscribe({
      next: (data) => this.endpoints.set(data),
    });
  }

  onFilter(event: Event): void {
    this.filter.set((event.target as HTMLInputElement).value);
  }
}
