import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ModuleCatalogItem } from './models/module-catalog.model';
import { DocsDataService } from '../../core/services/docs-data.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'zd-modules-explorer',
  standalone: true,
  imports: [RouterLink, IconComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modules-explorer.component.html',
  styleUrl: './modules-explorer.component.scss',
})
export class ModulesExplorerComponent implements OnInit {
  private readonly docsData = inject(DocsDataService);

  readonly modules = signal<ModuleCatalogItem[]>([]);
  readonly filter = signal('');
  readonly selectedId = signal<string>('');

  readonly filteredModules = computed(() => {
    const q = this.filter().trim().toLowerCase();
    if (!q) {
      return this.modules();
    }
    return this.modules().filter((m) =>
      JSON.stringify(m).toLowerCase().includes(q),
    );
  });

  readonly selected = computed(() => {
    const list = this.filteredModules();
    if (list.length === 0) {
      return null;
    }
    return list.find((m) => m.id === this.selectedId()) ?? list[0];
  });

  ngOnInit(): void {
    this.docsData.getModulesCatalog().subscribe({
      next: (data) => {
        this.modules.set(data);
        if (data.length > 0 && !this.selectedId()) {
          this.selectedId.set(data[0].id);
        }
      },
    });
  }

  onFilter(event: Event): void {
    this.filter.set((event.target as HTMLInputElement).value);
  }
}
