import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'zd-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.scss',
})
export class IconComponent {
  readonly name = input.required<string>();
  readonly size = input<number>(16);
}
