import type { DashboardModel, TopicRecord } from '@/domain/models';
import type { Translator } from '@/i18n/translator';

import type { DashboardHandlers } from '../dashboard-renderer';
import { bindGuardedAction } from '../guarded-action';
import { renderPager } from './pager';
import { renderBrief } from './window-frame';

// 待评估卡过多时翻页，每页条数。
const PROMOTE_PAGE_SIZE = 10;

// 「立项」tab：列出无阶段（尚未进入流水线）的待评估选题，提供「立项」一键升入流水线并设为当前作品。
// 这些卡在别处没有入口，作品选择器也已把它们过滤掉（切过去会落「未知阶段」）。
export function renderPromoteDeck(
  parent: HTMLElement,
  model: DashboardModel,
  handlers: DashboardHandlers,
  t: Translator,
): void {
  const section = parent.createEl('section', { cls: 'curiosity-section curiosity-promote' });
  const { body, figures } = renderBrief(section, t.t('studio.pending'), 1);

  const pending = model.pickableTopics
    .filter((topic) => topic.stage === null)
    .sort((left, right) => right.issue - left.issue);

  const total = figures.createEl('strong', { attr: { role: 'status' }, text: String(pending.length) });
  if (pending.length === 0) {
    section.createEl('p', { cls: 'curiosity-promote-empty', attr: { role: 'status' }, text: t.t('promote.empty') });
    return;
  }

  const tools = section.createDiv({ cls: 'curiosity-queue-tools' });
  const label = t.t('studio.find');
  const search = tools.createEl('input', {
    type: 'search', attr: { placeholder: label, 'aria-label': label },
  });
  search.value = '';
  const order = tools.createEl('button', { cls: 'studio-order', type: 'button' });
  let ascending = false;
  if (!model.mobileReadOnly) body.createEl('p', { cls: 'studio-help', text: t.t('studio.promoteHint') });
  const list = section.createEl('ul', { cls: 'curiosity-pending-list' });
  const pager = section.createDiv({ cls: 'curiosity-discover-pager curiosity-promote-pager' });

  let page = 0;
  const renderPage = (): void => {
    const query = search.value.trim().toLowerCase();
    const matches = pending.filter(topic => !query || `#${topic.issue} ${topic.title}`.toLowerCase().includes(query));
    if (ascending) matches.reverse();
    order.empty();
    order.createSpan({ text: t.t(ascending ? 'studio.ascending' : 'studio.descending') });
    total.empty();
    total.createSpan({ text: String(matches.length) });
    total.setAttr('aria-label', t.t('discover.pendingTitle', { count: matches.length }));
    const totalPages = Math.max(1, Math.ceil(matches.length / PROMOTE_PAGE_SIZE));
    if (page >= totalPages) page = totalPages - 1;
    list.empty();
    if (!matches.length) list.createEl('li', { cls: 'curiosity-promote-empty', text: t.t('queue.noMatches') });
    const start = page * PROMOTE_PAGE_SIZE;
    for (const topic of matches.slice(start, start + PROMOTE_PAGE_SIZE)) {
      renderPendingItem(list, topic, model, handlers, t);
    }
    renderPager(pager, page, totalPages, matches.length, t, (next) => {
      page = next;
      renderPage();
    });
  };
  order.addEventListener('click', () => {
    ascending = !ascending;
    page = 0;
    renderPage();
  });
  search.addEventListener('input', () => { page = 0; renderPage(); });
  renderPage();
}

function renderPendingItem(
  list: HTMLElement,
  topic: TopicRecord,
  model: DashboardModel,
  handlers: DashboardHandlers,
  t: Translator,
): void {
  const item = list.createEl('li', { cls: 'curiosity-pending-item' });
  item.createSpan({ cls: 'curiosity-pending-issue', text: t.t('hero.issuePill', { issue: topic.issue }) });
  const open = item.createEl('button', {
    cls: 'curiosity-pending-title', type: 'button', text: topic.title, attr: { title: topic.path },
  });
  open.addEventListener('click', () => void handlers.openPath(topic.path));
  const promote = item.createEl('button', {
    cls: 'curiosity-write-action curiosity-pending-promote',
    text: t.t('action.promote'),
    type: 'button',
  });
  promote.disabled = model.mobileReadOnly;
  if (model.mobileReadOnly) {
    promote.setAttr('title', t.t('common.mobileReadonlyMode'));
  } else {
    bindGuardedAction(promote, () => handlers.promoteTopic(topic.path));
  }
}
