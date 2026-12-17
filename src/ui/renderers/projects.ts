import type { Inspection, Project, ProjectAccess } from '@/adapters/local-projects';
import type { Translator } from '@/i18n/translator';

import { bindGuardedAction } from '../guarded-action';
import { renderWindowTitlebar } from './window-frame';

export function renderProjects(parent: HTMLElement, access: ProjectAccess, t: Translator): () => void {
  const section = parent.createEl('section', { cls: 'curiosity-section curiosity-projects' });
  renderWindowTitlebar(section, t.t('project.title'));
  const toolbar = section.createDiv({ cls: 'curiosity-project-tools' });
  const hint = toolbar.createSpan({ text: t.t('project.local') });
  const refresh = toolbar.createEl('button', { type: 'button', text: t.t('project.refresh') });
  const add = toolbar.createEl('button', { type: 'button', text: t.t('project.add') });
  const form = section.createDiv({ cls: 'curiosity-project-form' });
  const input = form.createEl('input', {
    type: 'text', attr: { 'aria-label': t.t('project.path'), placeholder: t.t('project.path') },
  });
  const label = form.createEl('label');
  const git = label.createEl('input', { type: 'checkbox' });
  label.createSpan({ text: t.t('project.trust') });
  input.addEventListener('input', () => { git.checked = false; });
  const save = form.createEl('button', { type: 'button', text: t.t('project.pin') });
  const error = section.createDiv({ cls: 'curiosity-project-error', attr: { role: 'alert' } });
  const grid = section.createDiv({ cls: 'curiosity-project-grid' });
  let projects = access.list();
  let stopped = false;
  let busy = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let targets: Array<{ path: string; status: HTMLElement }> = [];

  function report(message = ''): void {
    error.empty();
    if (message) error.createSpan({ text: message });
  }
  function commit(next: Project[]): boolean {
    try {
      access.store(next);
    } catch {
      report(t.t('project.storage'));
      return false;
    }
    projects = next;
    report();
    rebuild();
    return true;
  }
  function showForm(visible: boolean): void {
    form.hidden = !visible;
    add.setAttr('aria-expanded', String(visible));
  }
  add.addEventListener('click', () => {
    showForm(Boolean(form.hidden));
    if (!form.hidden) input.focus();
  });
  bindGuardedAction(save, async () => {
    const requested = input.value.trim();
    const trusted = git.checked;
    const path = await access.resolve(requested).catch(() => null);
    if (stopped || input.value.trim() !== requested || git.checked !== trusted) return;
    if (!path) return report(t.t('project.invalid'));
    const existing = projects.find(item => item.path === path);
    if (existing && (!trusted || existing.git)) return report(t.t('project.duplicate'));
    const next = existing
      ? projects.map(item => item === existing ? { path, git: true } : item)
      : [...projects, { path, git: trusted }];
    if (commit(next)) {
      input.value = '';
      git.checked = false;
      showForm(false);
    }
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) save.click();
  });

  async function poll(): Promise<void> {
    if (busy || stopped || !targets.length) return;
    clearTimeout(timer);
    busy = true;
    refresh.disabled = true;
    const batch = targets;
    try {
      if (section.isConnected && !section.ownerDocument?.hidden && section.getClientRects().length) {
        for (const { path, status } of batch) {
          if (stopped || batch !== targets) break;
          const result = await access.inspect(path).catch(() => 'failed' as const);
          if (stopped || batch !== targets) break;
          renderStatus(status, result, t);
        }
        if (batch === targets && !stopped) {
          hint.empty();
          hint.createSpan({ text: t.t('project.updated', { time: new Date().toLocaleTimeString() }) });
        }
      }
    } finally {
      busy = false;
      refresh.disabled = !targets.length;
      if (!stopped && targets.length) timer = setTimeout(poll, batch === targets ? 60000 : 0);
    }
  }

  function rebuild(): void {
    clearTimeout(timer);
    targets = [];
    grid.empty();
    for (const item of projects) {
      const card = grid.createDiv({ cls: 'curiosity-project-card' });
      const name = item.path.split(/[\\/]/).at(-1) || item.path;
      const header = card.createDiv({ cls: 'curiosity-project-tools' });
      const open = header.createEl('button', {
        type: 'button', text: name, cls: 'curiosity-project-link',
        attr: { title: item.path, 'aria-label': t.t('project.open', { name }) },
      });
      bindGuardedAction(open, async () => {
        report();
        await access.open(item.path).catch(() => report(t.t('project.openFailed')));
      });
      const remove = header.createEl('button', {
        type: 'button', text: t.t('project.remove'), attr: { 'aria-label': t.t('project.unpin', { name }) },
      });
      remove.addEventListener('click', () => {
        if (commit(projects.filter(other => other !== item)) && !projects.length) showForm(true);
      });
      card.createSpan({ cls: 'curiosity-project-path', text: item.path, attr: { title: item.path } });
      const monitor = card.createEl('button', {
        cls: 'curiosity-monitor-toggle', type: 'button',
        text: t.t(item.git ? 'project.stop' : 'project.configure'),
      });
      monitor.addEventListener('click', () => {
        if (item.git) {
          commit(projects.map(other => other === item ? { ...other, git: false } : other));
        } else {
          report();
          showForm(true);
          input.value = item.path;
          git.checked = false;
          git.focus();
        }
      });
      if (item.git) {
        const status = card.createDiv({ cls: 'curiosity-project-status' });
        status.createSpan({ text: t.t('project.checking') });
        targets.push({ path: item.path, status });
      }
    }
    refresh.hidden = targets.length === 0;
    hint.empty();
    hint.createSpan({ text: t.t('project.local') });
    void poll();
  }
  refresh.addEventListener('click', () => void poll());
  showForm(!projects.length);
  rebuild();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

function renderStatus(parent: HTMLElement, status: Inspection, t: Translator): void {
  parent.empty();
  if (typeof status === 'string') {
    parent.createSpan({ text: t.t(`project.${status}`), cls: 'is-warning' });
    return;
  }
  parent.createEl('strong', { text: status.branch });
  if (status.tracking) parent.createSpan({ text: t.t('project.sync', status.tracking) });
  const counts = ['staged', 'modified', 'untracked', 'conflicts'] as const;
  if (counts.every(key => !status[key])) parent.createSpan({ text: t.t('project.clean'), cls: 'is-clean' });
  for (const key of counts) {
    if (status[key]) parent.createSpan({
      text: t.t(`project.${key}`, { count: status[key] }),
      cls: key === 'conflicts' ? 'is-warning' : 'is-changed',
    });
  }
}
