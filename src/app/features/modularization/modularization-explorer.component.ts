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
  ModularizationCatalog,
  ModularizationConsumer,
} from './models/modularization.model';
import { ModularizationService } from './services/modularization.service';

@Component({
  selector: 'zd-modularization-explorer',
  standalone: true,
  imports: [RouterLink, IconComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modularization-explorer.component.html',
  styleUrl: './modularization-explorer.component.scss',
})
export class ModularizationExplorerComponent implements OnInit {
  private readonly service = inject(ModularizationService);

  readonly catalog = signal<ModularizationCatalog | null>(null);
  readonly consumers = signal<ModularizationConsumer[]>([]);
  readonly query = signal('');

  readonly filteredItems = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.catalog()?.items ?? [];
    if (!q) return list;
    return list.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.claim.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.impactAreas.join(' ').toLowerCase().includes(q),
    );
  });

  ngOnInit(): void {
    this.service.getCatalog().subscribe({ next: (d) => this.catalog.set(d) });
    this.service.getConsumers().subscribe({ next: (d) => this.consumers.set(d.consumers) });
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
