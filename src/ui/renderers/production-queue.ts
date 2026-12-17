import { parseLocalDate } from '@/data/topic-repository';
import type { TopicRecord } from '@/domain/models';
import type { Translator } from '@/i18n/translator';

import { renderRing, renderTimeline, type QueueRow } from './queue-views';
import { renderPager } from './pager';
import { renderWindowTitlebar } from './window-frame';

const FILTERS = ['all', 'overdue', 'today', 'unscheduled'] as const;
type Filter = typeof FILTERS[number];
const PAGE_SIZE = 6;

export function renderProductionQueue(
  parent: HTMLElement,
  topics: TopicRecord[],
  openPath: (path: string) => Promise<void>,
  t: Translator,
  now = new Date(),
): void {
  const section = parent.createEl('section', {
    cls: 'curiosity-section curiosity-production-queue',
  });
  renderWindowTitlebar(section, t.t('queue.title'));
  if (!topics.length) {
    section.createEl('p', { text: t.t('queue.empty') });
    return;
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const rows: QueueRow[] = topics.map(topic => {
    const due = parseLocalDate(topic.dueDate ?? '')?.getTime();
    const status = due === undefined ? 'unscheduled'
      : due < today ? 'overdue' : due === today ? 'today' : 'upcoming';
    const stage = topic.stage === null ? t.t('common.unset') : t.stageLabel(topic.stage);
    const keywords = [topic.title, topic.issue, stage].join(' ').toLowerCase();
    return { topic, due, status, stage, keywords };
  });
  let selected: Filter = 'all';
  const stats = section.createDiv({ cls: 'curiosity-queue-stats' });
  const filters = FILTERS.map(key => {
    const count = key === 'all' ? rows.length : rows.filter(row => row.status === key).length;
    const button = stats.createEl('button', { type: 'button', attr: { 'data-filter': key } });
    button.createSpan({ text: t.t(`queue.${key}`) });
    button.createEl('strong', { text: String(count) });
    const share = button.createSpan({ cls: 'studio-share', attr: { 'aria-hidden': 'true' } });
    share.style.setProperty('--share', `${rows.length ? count / rows.length * 100 : 0}%`);
    button.addEventListener('click', () => {
      position = 0;
      selected = key;
      update();
    });
    return { key, button };
  });

  const tools = section.createDiv({ cls: 'curiosity-queue-tools' });
  const label = t.t('queue.search');
  const search = tools.createEl('input', {
    type: 'search', attr: { placeholder: label, 'aria-label': label },
  });
  search.value = '';
  search.addEventListener('input', () => { position = 0; update(); });
  const modes = tools.createDiv({ cls: 'curiosity-queue-modes' });
  const views = ['cards', 'list', 'ring', 'timeline'] as const;
  let view: typeof views[number] = 'list';
  let position = 0;
  const buttons = views.map(mode => {
    const button = modes.createEl('button', {
      type: 'button', text: t.t(`queue.${mode}`), attr: { 'aria-pressed': String(mode === view) },
    });
    button.addEventListener('click', () => {
      if (view === mode) return;
      if (mode === 'timeline' || view === 'timeline') position = 0;
      view = mode;
      grid.setAttr('data-view', mode);
      grid.setAttr('aria-live', mode === 'ring' ? 'off' : 'polite');
      update(Math.floor(position / PAGE_SIZE));
      for (const item of buttons) item.setAttr('aria-pressed', String(item === button));
    });
    return button;
  });

  const grid = section.createDiv({ cls: 'curiosity-queue-grid', attr: { 'aria-live': 'polite', 'data-view': view } });
  const showPriority = topics.some(topic => topic.priority !== null);
  if (!showPriority) grid.addClass('studio-no-priority');
  const pager = section.createDiv({ cls: 'curiosity-discover-pager curiosity-queue-pager' });

  function update(page = 0): void {
    for (const { key, button } of filters) button.setAttr('aria-pressed', String(selected === key));
    const query = search.value.trim().toLowerCase();
    const matches = rows.filter(row =>
      (selected === 'all' || row.status === selected) && row.keywords.includes(query));
    grid.empty();
    if (matches.length && view === 'ring') {
      pager.empty();
      const start = position < matches.length ? position : 0;
      renderRing(grid, matches, openPath, t, start, index => { position = index; });
      return;
    }
    position = page * PAGE_SIZE;
    if (view === 'timeline') {
      matches.sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity));
    }
    if (!matches.length) {
      const empty = grid.createDiv({ cls: 'curiosity-queue-empty' });
      empty.createSpan({ text: t.t('queue.noMatches') });
      const reset = empty.createEl('button', { type: 'button', text: t.t('queue.reset') });
      reset.addEventListener('click', () => {
        search.value = '';
        selected = 'all';
        update();
        search.focus();
      });
    }
    if (view === 'list' && matches.length) {
      const header = grid.createDiv({ cls: 'studio-columns' });
      header.createSpan({ text: t.t('createFile.issue') });
      header.createSpan({ text: t.t('createFile.title') });
      header.createSpan({ text: t.t('queue.stage') });
      if (showPriority) header.createSpan({ cls: 'studio-priority', text: t.t('queue.priority') });
      header.createSpan({ cls: 'studio-deadline', text: t.t('queue.due') });
    }
    const visible = matches.slice(position, position + PAGE_SIZE);
    if (matches.length && view === 'timeline') renderTimeline(grid, visible, openPath, t);
    else for (const { topic, status, stage } of visible) {
      const card = grid.createEl('article', {
        cls: 'curiosity-window curiosity-queue-card', attr: { 'data-status': status },
      });
      const kicker = card.createDiv({ cls: 'curiosity-kicker', text: view === 'list' ? `#${topic.issue}` : `ISSUE ${topic.issue}` });
      if (status === 'overdue' || status === 'today') {
        kicker.createSpan({ text: t.t(`queue.${status}`) });
      }
      const button = card.createEl('button', { text: topic.title, type: 'button' });
      button.addEventListener('click', () => void openPath(topic.path));
      if (view === 'list') {
        card.createSpan({ cls: 'studio-stage', text: stage });
        if (showPriority) card.createSpan({ cls: 'studio-priority', text: topic.priority ?? '—' });
        card.createSpan({ cls: 'studio-deadline', text: topic.dueDate ?? t.t('queue.unscheduled') });
      } else card.createEl('p', {
        text: [stage, topic.priority ?? t.t('common.unset'), topic.dueDate ?? t.t('common.unset')].join(' · '),
      });
    }
    renderPager(pager, page, Math.ceil(matches.length / PAGE_SIZE), matches.length, t, update);
  }
  update();
}
