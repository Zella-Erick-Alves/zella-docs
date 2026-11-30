import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PortalShellComponent } from './layout/portal-shell/portal-shell.component';

@Component({
  selector: 'zd-root',
  standalone: true,
  imports: [PortalShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
