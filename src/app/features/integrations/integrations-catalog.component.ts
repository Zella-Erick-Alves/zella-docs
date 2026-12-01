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
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import type {
  ExternalIntegrationsCatalog,
  IntegrationsCatalogTab,
  MediatorCatalog,
  TransactionCatalog,
} from './models/integrations-catalog.model';
import { IntegrationsCatalogService } from './services/integrations-catalog.service';

@Component({
  selector: 'zd-integrations-catalog',
  standalone: true,
  imports: [RouterLink, IconComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './integrations-catalog.component.html',
  styleUrl: './integrations-catalog.component.scss',
})
export class IntegrationsCatalogComponent implements OnInit {
  private readonly service = inject(IntegrationsCatalogService);

  readonly activeTab = signal<IntegrationsCatalogTab>('integrations');
  readonly query = signal('');
  readonly stateFilter = signal<string>('all');
  readonly catalog = signal<ExternalIntegrationsCatalog | null>(null);
  readonly mediator = signal<MediatorCatalog | null>(null);
  readonly transactions = signal<TransactionCatalog | null>(null);

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const state = this.stateFilter();
    const list = this.catalog()?.integrations ?? [];
    return list.filter((item) => {
      if (state !== 'all' && item.state !== state) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.externalSystem.toLowerCase().includes(q) ||
        item.ownerModule.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.configKeys.join(' ').toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.service.getIntegrations().subscribe({ next: (d) => this.catalog.set(d) });
    this.service.getMediatorCatalog().subscribe({ next: (d) => this.mediator.set(d) });
    this.service.getTransactionCatalog().subscribe({ next: (d) => this.transactions.set(d) });
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
