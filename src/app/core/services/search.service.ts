import { Injectable } from '@angular/core';
import type { SearchEntryKind, SearchIndexItem, SearchResultItem } from '../models/search.model';

@Injectable({ providedIn: 'root' })
export class SearchService {
  search(
    entries: readonly SearchIndexItem[],
    rawQuery: string,
    kindFilter: SearchEntryKind | 'all' = 'all',
  ): SearchResultItem[] {
    const query = this.normalize(rawQuery);
    if (!query) {
      return [];
    }

    const terms = query.split(/\s+/).filter((t) => t.length > 0);
    const results: SearchResultItem[] = [];

    for (const item of entries) {
      if (kindFilter !== 'all' && item.kind !== kindFilter) {
        continue;
      }

      const titleNorm = this.normalize(item.title);
      const summaryNorm = this.normalize(item.summary);
      const tagsNorm = this.normalize(item.tags.join(' '));
      const headingsNorm = this.normalize(item.headings.join(' '));
      const bodyNorm = this.normalize(item.body);

      let score = 0;
      let matchedAll = true;

      for (const term of terms) {
        let termScore = 0;
        if (titleNorm.includes(term)) termScore += 12;
        if (tagsNorm.includes(term)) termScore += 8;
        if (headingsNorm.includes(term)) termScore += 6;
        if (summaryNorm.includes(term)) termScore += 5;
        if (bodyNorm.includes(term)) termScore += 2;

        if (termScore === 0) {
          matchedAll = false;
          break;
        }
        score += termScore;
      }

      if (!matchedAll) {
        continue;
      }

      if (titleNorm.startsWith(query)) {
        score += 10;
      }

      results.push({
        item,
        score,
        snippet: this.buildSnippet(item.body || item.summary, terms[0]),
      });
    }

    return results.sort((a, b) => b.score - a.score).slice(0, 25);
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  private buildSnippet(text: string, term: string): string {
    if (!text) {
      return '';
    }
    const normText = this.normalize(text);
    const idx = normText.indexOf(term);
    if (idx < 0) {
      return text.slice(0, 150) + (text.length > 150 ? '...' : '');
    }
    const start = Math.max(0, idx - 55);
    const end = Math.min(text.length, idx + 115);
    const prefix = start > 0 ? '...' : '';
    const suffix = end < text.length ? '...' : '';
    return `${prefix}${text.slice(start, end).trim()}${suffix}`;
  }
}
