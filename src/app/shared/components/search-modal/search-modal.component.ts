import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import type {
  SearchEntryKind,
  SearchFilterTab,
  SearchIndexItem,
} from '../../../core/models/search.model';
import { SearchService } from '../../../core/services/search.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'zd-search-modal',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './search-modal.component.html',
  styleUrl: './search-modal.component.scss',
})
export class SearchModalComponent {
  readonly open = input.required<boolean>();
  readonly entries = input.required<SearchIndexItem[]>();
  readonly closed = output<void>();

  private readonly searchService = inject(SearchService);
  private readonly router = inject(Router);
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('inputRef');

  readonly query = signal('');
  readonly kindFilter = signal<SearchEntryKind | 'all'>('all');
  readonly activeIndex = signal(0);

  readonly tabs: SearchFilterTab[] = [
    { label: 'Todos', value: 'all' },
    { label: 'Páginas', value: 'page' },
    { label: 'Módulos', value: 'module' },
    { label: 'ADRs', value: 'adr' },
    { label: 'Endpoints', value: 'endpoint' },
  ];

  readonly results = computed(() =>
    this.searchService.search(this.entries(), this.query(), this.kindFilter()),
  );

  constructor() {
    effect(() => {
      if (this.open()) {
        setTimeout(() => this.inputRef()?.nativeElement.focus(), 20);
      } else {
        this.query.set('');
        this.activeIndex.set(0);
      }
    });
  }

  onQueryInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.query.set(val);
    this.activeIndex.set(0);
  }

  onKeydown(event: KeyboardEvent): void {
    const items = this.results();
    if (event.key === 'Escape') {
      this.closed.emit();
    } else if (event.key === 'ArrowDown' && items.length > 0) {
      event.preventDefault();
      this.activeIndex.update((i) => (i + 1) % items.length);
    } else if (event.key === 'ArrowUp' && items.length > 0) {
      event.preventDefault();
      this.activeIndex.update((i) => (i - 1 + items.length) % items.length);
    } else if (event.key === 'Enter' && items.length > 0) {
      event.preventDefault();
      const selected = items[this.activeIndex()];
      if (selected) {
        this.selectResult(selected.item.route);
      }
    }
  }

  selectResult(route: string): void {
    this.closed.emit();
    void this.router.navigateByUrl(route);
  }
}
