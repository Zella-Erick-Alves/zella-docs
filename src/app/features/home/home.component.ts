import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { DocsManifest } from '../../core/models/portal-manifest.model';
import { DocsDataService } from '../../core/services/docs-data.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { DateBrPipe } from '../../shared/pipes/date-br.pipe';

@Component({
  selector: 'zd-home',
  standalone: true,
  imports: [RouterLink, IconComponent, StatusBadgeComponent, DateBrPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
  private readonly docsData = inject(DocsDataService);
  private readonly manifest = signal<DocsManifest | null>(null);
  readonly meta = computed(() => this.manifest()?.metadata ?? null);

  ngOnInit(): void {
    this.docsData.getManifest().subscribe({
      next: (m) => this.manifest.set(m),
    });
  }
}
