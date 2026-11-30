import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { SourceReference } from '../../../core/models/source-reference.model';
import { DocsDataService } from '../../../core/services/docs-data.service';
import { IconComponent } from '../icon/icon.component';
import { DateBrPipe } from '../../pipes/date-br.pipe';

@Component({
  selector: 'zd-evidence-panel',
  standalone: true,
  imports: [IconComponent, DateBrPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './evidence-panel.component.html',
  styleUrl: './evidence-panel.component.scss',
})
export class EvidencePanelComponent {
  readonly sources = input<SourceReference[]>([]);
  private readonly docsData = inject(DocsDataService);
  readonly manifest = this.docsData.manifest;

  commitUrl(path: string): string | null {
    return this.docsData.getSourceCommitUrl(path);
  }
}
