import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'zdDateBr',
  standalone: true,
})
export class DateBrPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    const isoDateMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
    if (isoDateMatch) {
      return `${isoDateMatch[3]}/${isoDateMatch[2]}/${isoDateMatch[1]}`;
    }
    return value;
  }
}
