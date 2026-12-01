import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import type {
  EscalationComponentEntry,
  EscalationFlowsCatalog,
  EscalationPermissionEntry,
} from './models/escalation-center.model';
import { EscalationCenterService } from './services/escalation-center.service';

@Component({
  selector: 'zd-escalation-center',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './escalation-center.component.html',
  styleUrl: './escalation-center.component.scss',
})
export class EscalationCenterComponent implements OnInit {
  private readonly service = inject(EscalationCenterService);

  readonly components = signal<EscalationComponentEntry[]>([]);
  readonly flows = signal<EscalationFlowsCatalog | null>(null);
  readonly permissions = signal<EscalationPermissionEntry[]>([]);

  ngOnInit(): void {
    this.service.getComponents().subscribe({ next: (d) => this.components.set(d.components) });
    this.service.getFlows().subscribe({ next: (d) => this.flows.set(d) });
    this.service.getPermissions().subscribe({ next: (d) => this.permissions.set(d.permissions) });
  }
}
