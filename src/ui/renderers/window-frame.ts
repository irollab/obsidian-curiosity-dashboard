import type { DashboardModel } from '@/domain/models';
import type { Translator } from '@/i18n/translator';

export function renderBrief(section: HTMLElement, title: string, tone: 0 | 1 | 2) {
  const brief = section.createDiv({ cls: 'studio-brief' });
  brief.dataset.tone = String(tone);
  const body = brief.createDiv({ cls: 'studio-brief-body' });
  body.createEl('h2', { cls: 'studio-brief-title', text: title });
  const figures = brief.createDiv({ cls: 'studio-figures' });
  return { body, figures };
}

export function renderWindowTitlebar(
  parent: HTMLElement,
  title: string,
  options: { titleId?: string; meta?: string } = {},
): void {
  const bar = parent.createDiv({ cls: 'curiosity-titlebar' });
  const titleEl = bar.createEl('h2', { cls: 'curiosity-window-title', text: title });
  if (options.titleId !== undefined) titleEl.setAttr('id', options.titleId);
  if (options.meta !== undefined) {
    bar.createSpan({ cls: 'curiosity-window-issue', text: options.meta });
  }
}

// 焦点选题（ready/invalid-stage）的标题栏元数据；无焦点时返回空对象，标题栏不渲染期数。
// 各 section 标题栏统一复用，避免每个 renderer 重复实现取焦点选题的逻辑。
export function focusMeta(model: DashboardModel, t: Translator): { meta?: string } {
  const focus = model.focus;
  const topic = focus.kind === 'ready' || focus.kind === 'invalid-stage' ? focus.topic : null;
  return topic === null
    ? {}
    : { meta: t.t('mission.issue', { issue: topic.issue, title: topic.title }) };
}
