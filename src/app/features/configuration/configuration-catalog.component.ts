import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon/icon.component';
import type {
  ApiConfigurationsCatalog,
  ConfigCatalogTab,
  EnvironmentMatrixRow,
  WebEnvironmentsCatalog,
} from './models/configuration-catalog.model';
import { ConfigurationCatalogService } from './services/configuration-catalog.service';

@Component({
  selector: 'zd-configuration-catalog',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './configuration-catalog.component.html',
  styleUrl: './configuration-catalog.component.scss',
})
export class ConfigurationCatalogComponent implements OnInit {
  private readonly service = inject(ConfigurationCatalogService);

  readonly activeTab = signal<ConfigCatalogTab>('web');
  readonly query = signal('');
  readonly webCatalog = signal<WebEnvironmentsCatalog | null>(null);
  readonly apiCatalog = signal<ApiConfigurationsCatalog | null>(null);
  readonly matrixRows = signal<EnvironmentMatrixRow[]>([]);

  readonly filteredWebKeys = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.webCatalog()?.keys ?? [];
    if (!q) return list;
    return list.filter(
      (k) =>
        k.key.toLowerCase().includes(q) ||
        k.responsibility.toLowerCase().includes(q) ||
        k.sensitivity.includes(q),
    );
  });

  readonly filteredApiKeys = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.apiCatalog()?.keys ?? [];
    if (!q) return list;
    return list.filter(
      (k) =>
        k.key.toLowerCase().includes(q) ||
        k.category.toLowerCase().includes(q) ||
        k.section.toLowerCase().includes(q),
    );
  });

  ngOnInit(): void {
    this.service.getWebEnvironments().subscribe({ next: (d) => this.webCatalog.set(d) });
    this.service.getApiConfigurations().subscribe({ next: (d) => this.apiCatalog.set(d) });
    this.service.getMatrix().subscribe({ next: (d) => this.matrixRows.set(d.matrix) });
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
