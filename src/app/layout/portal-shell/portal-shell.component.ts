import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import type { DocsManifest } from '../../core/models/portal-manifest.model';
import type { SearchIndexItem } from '../../core/models/search.model';
import { DocsDataService } from '../../core/services/docs-data.service';
import { ThemeService } from '../../core/services/theme.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { SearchModalComponent } from '../../shared/components/search-modal/search-modal.component';

@Component({
  selector: 'zd-portal-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, SearchModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portal-shell.component.html',
  styleUrl: './portal-shell.component.scss',
})
export class PortalShellComponent implements OnInit {
  private readonly docsData = inject(DocsDataService);
  protected readonly themeService = inject(ThemeService);

  readonly manifest = signal<DocsManifest | null>(null);
  readonly searchEntries = signal<SearchIndexItem[]>([]);
  readonly searchOpen = signal(false);
  readonly mobileNavOpen = signal(false);
  readonly collapsedSections = signal<Set<string>>(new Set());

  readonly sections = computed(() => this.manifest()?.sections ?? []);
  readonly metadata = computed(() => this.manifest()?.metadata ?? null);

  ngOnInit(): void {
    this.docsData.getManifest().subscribe({
      next: (data) => this.manifest.set(data),
    });
    this.docsData.getSearchIndex().subscribe({
      next: (entries) => this.searchEntries.set(entries),
    });
  }

  @HostListener('document:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.searchOpen.set(true);
    }
  }

  toggleSection(key: string): void {
    this.collapsedSections.update((set) => {
      const next = new Set(set);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  isSectionCollapsed(key: string): boolean {
    return this.collapsedSections().has(key);
  }

  closeMobileNav(): void {
    this.mobileNavOpen.set(false);
  }
}
