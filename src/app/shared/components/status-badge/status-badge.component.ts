import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'zd-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly customLabel = input<string | undefined>(undefined);

  readonly tone = computed(() => {
    switch (this.status()) {
      case 'verified':
      case 'approved':
        return 'success';
      case 'partial':
      case 'partially-implemented':
      case 'mixed':
        return 'warn';
      case 'proposed':
        return 'info';
      case 'pending-review':
        return 'danger';
      case 'superseded':
      default:
        return 'neutral';
    }
  });

  readonly label = computed(() => {
    if (this.customLabel()) {
      return this.customLabel()!;
    }
    switch (this.status()) {
      case 'verified':
        return 'Verificado no código';
      case 'approved':
        return 'Aprovado';
      case 'partial':
        return 'Parcial / Com lacunas';
      case 'partially-implemented':
        return 'Parcialmente implementado';
      case 'proposed':
        return 'Proposto (não aprovado)';
      case 'pending-review':
        return 'Revisão pendente';
      case 'superseded':
        return 'Substituído / Histórico';
      case 'mixed':
        return 'Status divergente';
      default:
        return this.status();
    }
  });
}
