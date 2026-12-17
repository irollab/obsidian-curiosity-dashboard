import { parseLocalDate } from '@/data/topic-repository';
import { collectTopicTasks } from '@/data/topic-tasks';
import type { DashboardModel } from '@/domain/models';
import type { Translator } from '@/i18n/translator';

import type { DashboardHandlers } from '../dashboard-renderer';
import { bindGuardedAction } from '../guarded-action';
import { renderPager } from './pager';
import { renderBrief } from './window-frame';

const PAGE_SIZE = 8;
const FILTERS = ['pending', 'done', 'all'] as const;
export interface TaskFilters {
  filter: typeof FILTERS[number];
  query: string;
  page: number;
}

export async function renderTopicTasks(
  parent: HTMLElement, model: DashboardModel, handlers: DashboardHandlers,
  t: Translator, state: TaskFilters,
): Promise<void> {
  if (!handlers.readTopic || !model.pickableTopics.length) return;
  const section = parent.createEl('section', { cls: 'curiosity-section curiosity-topic-tasks' });
  const { body, figures } = renderBrief(section, t.t('board.title'), 0);
  const message = section.createDiv({ attr: { role: 'status' } });
  message.createSpan({ text: t.t('board.loading') });
  const { rows, skipped } = await collectTopicTasks(
    model.pickableTopics, handlers.readTopic, () => section.isConnected,
  );
  if (!section.isConnected) return;
  message.empty();
  if (skipped.length) {
    const warning = message.createEl('details');
    warning.createEl('summary', { text: t.t('board.skipped', { count: skipped.length }) });
    for (const topic of skipped) warning.createEl('p', { text: topic.path });
  }
  if (!rows.length) {
    message.createEl('p', { text: t.t('board.empty') });
    return;
  }
  const tools = section.createDiv({ cls: 'curiosity-queue-tools' });
  const label = t.t('board.search');
  const search = tools.createEl('input', {
    type: 'search', attr: { placeholder: label, 'aria-label': label },
  });
  search.value = state.query;
  const filters = tools.createDiv({ cls: 'curiosity-queue-modes' });
  const done = rows.filter(row => row.task.checked).length;
  const counts = { done, pending: rows.length - done, all: rows.length };
  body.createSpan({ cls: 'studio-progress',
    text: t.t('studio.progress', { done, total: rows.length }),
  });
  const percent = `${Math.round(100 * done / rows.length)}%`;
  const ring = figures.createSpan({ cls: 'studio-completion-ring', text: percent, attr: { 'aria-hidden': 'true' } });
  ring.style.setProperty('--done', percent);
  const buttons = FILTERS.map(filter => {
    const button = filters.createEl('button', {
      type: 'button', text: `${t.t(`board.${filter}`)} ${counts[filter]}`,
    });
    button.addEventListener('click', () => {
      state.filter = filter;
      update(0);
    });
    return { button, filter };
  });
  const header = section.createDiv({ cls: 'studio-task-head' });
  for (const key of ['studio.task', 'studio.topic', 'queue.due'] as const) {
    header.createSpan({ text: t.t(key) });
  }
  const list = section.createDiv({ cls: 'curiosity-board-list', attr: { 'aria-live': 'polite' } });
  const pager = section.createDiv({ cls: 'curiosity-discover-pager' });
  search.addEventListener('input', () => {
    state.query = search.value;
    update(0);
  });

  function update(page: number): void {
    const query = state.query.trim().toLowerCase();
    for (const { button, filter } of buttons) {
      button.setAttr('aria-pressed', String(filter === state.filter));
    }
    const matches = rows.filter(({ topic, task }) =>
      (state.filter === 'all' || task.checked === (state.filter === 'done')) &&
      [topic.title, topic.issue, task.text].join(' ').toLowerCase().includes(query));
    const pages = Math.ceil(matches.length / PAGE_SIZE);
    state.page = Math.max(0, Math.min(page, pages - 1));
    list.empty();
    if (!matches.length) {
      list.createEl('p', { text: query ? t.t('board.noMatch') : t.t('board.none') });
    }
    const start = state.page * PAGE_SIZE;
    const today = new Date().setHours(0, 0, 0, 0);
    for (const { topic, task } of matches.slice(start, start + PAGE_SIZE)) {
      const row = list.createDiv({ cls: 'curiosity-board-row' });
      const toggle = row.createEl('button', {
        type: 'button', text: task.text,
        cls: `curiosity-task curiosity-write-action${task.checked ? ' is-checked' : ''}`,
        attr: { 'aria-pressed': String(task.checked), 'aria-label': `${topic.title} · ${task.text}` },
      });
      toggle.disabled = model.mobileReadOnly;
      if (model.mobileReadOnly) toggle.setAttr('title', t.t('common.mobileReadonlyMode'));
      else bindGuardedAction(toggle, () => handlers.toggleTask(topic.path, task));
      const source = row.createEl('button', {
        type: 'button', cls: 'curiosity-board-source', text: `#${topic.issue} · ${topic.title}`,
        attr: { title: topic.path },
      });
      source.addEventListener('click', () => void handlers.openPath(topic.path + '#本期执行清单'));
      const deadline = row.createSpan({ text: topic.dueDate ?? t.t('queue.unscheduled') });
      const due = parseLocalDate(topic.dueDate ?? '')?.getTime();
      if (!task.checked && due !== undefined && due <= today) {
        deadline.createSpan({
          cls: 'studio-due', text: t.t(due === today ? 'queue.today' : 'queue.overdue'),
        });
      }
    }
    renderPager(pager, state.page, pages, matches.length, t, update);
  }
  update(state.page);
}
