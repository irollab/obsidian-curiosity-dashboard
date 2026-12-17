import { setIcon } from 'obsidian';
import ridge from '../../../assets/ridge.webp';
import type { DashboardModel } from '@/domain/models';
import type { Translator } from '@/i18n/translator';

import type { DashboardHandlers, DashboardTab } from '../dashboard-renderer';
import { renderAppearance } from './appearance';
import { bindGuardedAction } from '../guarded-action';
import { enableOverflowMarquee } from '../overflow-marquee';

export function renderHero(
  parent: HTMLElement,
  model: DashboardModel,
  handlers: DashboardHandlers,
  t: Translator,
  activeTab: DashboardTab = 'overview',
): void {
  if (model.backgroundUrl !== null) {
    parent.style.setProperty('--curiosity-background', cssBackgroundUrl(model.backgroundUrl));
  }
  // Vault 图片优先，内置山景和图标离线可用。
  if (model.logoUrl !== null) {
    parent.style.setProperty('--curiosity-logo', cssBackgroundUrl(model.logoUrl));
  }

  parent.style.setProperty('--studio-art', cssBackgroundUrl(ridge));
  const menu = parent.createDiv({
    cls: 'curiosity-menu-bar',
    attr: { 'aria-label': t.t('hero.menuAria') },
  });
  menu.createEl('h1', {
    text: t.t(activeTab === 'overview' ? 'studio.home' : `studio.${activeTab}`),
  });
  const date = menu.createSpan({
    cls: 'studio-date',
    text: new Intl.DateTimeFormat(t.locale, { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date()),
  });
  setIcon(date.createSpan(), 'calendar-days');
  const idea = actionButton(
    menu,
    t.t('idea.captureHeading'),
    () => void handlers.captureIdea(),
    'curiosity-hero-idea curiosity-write-action',
  );
  if (model.mobileReadOnly) {
    idea.disabled = true;
    idea.setAttr('title', t.t('common.mobileReadonlyMode'));
  }
  idea.setAttr('aria-label', t.t('idea.captureHeading'));
  if (!model.mobileReadOnly) idea.setAttr('title', t.t('idea.captureHeading'));
  setIcon(idea.createSpan(), 'plus');
  if (handlers.theme) renderAppearance(parent, menu, handlers.theme, t);

  const hero = parent.createEl('header', { cls: 'curiosity-hero' });
  const body = hero.createDiv({ cls: 'curiosity-hero-body' });
  body.createSpan({ cls: 'studio-motto', text: t.t('hero.title') });

  if (model.focus.kind === 'none') {
    body.createEl('p', { cls: 'curiosity-hero-message', text: t.t('hero.noFocus') });
    const actions = body.createDiv({ cls: 'curiosity-hero-actions' });
    if (!model.mobileReadOnly) {
      const pick = model.pickableTopics.some(topic => topic.stage !== null);
      actionButton(actions, pick ? t.t('hero.switchLabel') : t.t('action.createTopicCard'),
        () => void (pick ? handlers.openWorkPicker() : handlers.createTopic()), 'curiosity-primary');
    }
    actionButton(actions, t.t('hero.openSettings'), () => handlers.openSettings());
    return;
  }

  if (model.focus.kind === 'multiple') {
    body.createEl('h2', { cls: 'curiosity-hero-state-title', text: t.t('hero.multipleTitle') });
    body.createEl('p', {
      cls: 'curiosity-hero-message',
      text: t.t('hero.multipleMessage'),
    });
    const conflicts = body.createEl('ul', { cls: 'curiosity-focus-conflicts' });
    for (const topic of model.focus.topics) {
      const item = conflicts.createEl('li');
      actionButton(item, topic.title, () => void handlers.openPath(topic.path));
    }
    return;
  }

  const topic = model.focus.topic;
  const stage = model.focus.kind === 'ready' ? topic.stage : null;
  const issue = body.createDiv({ cls: 'curiosity-issue-pill' });
  issue.createSpan({ text: t.t('hero.issuePill', { issue: topic.issue }) });
  if (stage !== null) issue.createSpan({ cls: 'studio-stage', text: t.stageLabel(stage) });
  body.createEl('h2', { cls: 'curiosity-current-title', text: topic.title });

  const facts = body.createDiv({ cls: 'curiosity-hero-facts' });
  if (stage === null) factCard(facts, t.t('hero.currentStageLabel'), t.t('stage.unknown'), 'is-invalid');
  // 下一步：清单优先——取本期清单第一个未勾选项（跟随真实进度，避免手动 next_action 陈旧）；
  // 清单全部勾选或无清单时，才回退手动 next_action；都没有才显示未设置。
  const firstPendingTask = model.tasks.find((task) => !task.checked)?.text ?? null;
  const nextAction = firstPendingTask ?? topic.nextAction;
  factCard(facts, t.t('hero.nextActionLabel'), nextAction ?? t.t('hero.nextActionUnset'), 'is-next');

  const actions = body.createDiv({ cls: 'curiosity-hero-actions' });
  const scriptPath = topic.scriptPath;
  if (scriptPath !== null) {
    actionButton(
      actions,
      t.t('hero.openScript'),
      () => void handlers.openPath(scriptPath),
      'curiosity-primary',
    );
  } else {
    const createScript = actionButton(
      actions,
      t.t('action.createScript'),
      () => void handlers.createScript(topic),
      'curiosity-primary curiosity-write-action',
    );
    if (model.mobileReadOnly) {
      createScript.disabled = true;
      createScript.setAttr('title', t.t('hero.mobileReadonlyCreateScript'));
      createScript.setAttr('aria-label', t.t('hero.createScriptDisabledAria'));
    }
  }
  actionButton(actions, t.t('hero.viewTopic'), () => void handlers.openPath(topic.path));

  renderFocusSwitcher(body, actions, model, handlers, t);
}

function renderFocusSwitcher(
  parent: HTMLElement,
  actions: HTMLElement,
  model: DashboardModel,
  handlers: DashboardHandlers,
  t: Translator,
): void {
  // 只显示"其他"候选：当前焦点已在 Hero 主体展示，无需重复。
  const others = model.focusCandidates.filter((candidate) => !candidate.isActive);
  if (others.length === 0) return;
  if (others.length > 2 && !model.mobileReadOnly && model.pickableTopics.length) {
    actionButton(actions, t.t('hero.switchLabel'), () => void handlers.openWorkPicker(), 'studio-pick');
    return;
  }

  const switcher = parent.createDiv({ cls: 'curiosity-focus-switcher' });
  switcher.createSpan({ cls: 'curiosity-focus-switcher-label', text: t.t('hero.switchLabel') });
  const chips = switcher.createDiv({ cls: 'curiosity-focus-chips' });
  for (const candidate of others) {
    const chip = chips.createEl('button', {
      cls: 'curiosity-focus-chip curiosity-write-action',
      type: 'button',
    });
    // track 是 content-box 裁剪层：padding 留在 button 上不参与裁剪，
    // 滚动文字在 track 内被裁断，左右 padding 始终保持留白。
    const track = chip.createSpan({ cls: 'curiosity-focus-chip-track' });
    const label = track.createSpan({
      cls: 'curiosity-focus-chip-label',
      text: t.t('hero.focusChip', { issue: candidate.issue, title: candidate.title }),
    });
    enableOverflowMarquee(track, label);
    if (model.mobileReadOnly) {
      chip.disabled = true;
      chip.setAttr('title', t.t('common.mobileReadonlyMode'));
    } else {
      bindGuardedAction(chip, () => handlers.switchFocus(candidate.path));
    }
  }
}

function factCard(parent: HTMLElement, label: string, value: string, variant: string): void {
  const card = parent.createDiv({ cls: `curiosity-fact-card ${variant}` });
  card.createSpan({ cls: 'curiosity-fact-label', text: label });
  card.createEl('strong', { cls: 'curiosity-fact-value', text: value });
}

function actionButton(
  parent: HTMLElement,
  label: string,
  action: () => void,
  className = '',
): HTMLButtonElement {
  const button = parent.createEl('button', { cls: className, text: label, type: 'button' });
  button.addEventListener('click', action);
  return button;
}

function cssBackgroundUrl(url: string): string {
  const escaped = url
    .replaceAll('\\', '%5C')
    .replaceAll('"', '%22')
    .replaceAll("'", '%27')
    .replaceAll('(', '%28')
    .replaceAll(')', '%29')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
  return `url("${escaped}")`;
}
