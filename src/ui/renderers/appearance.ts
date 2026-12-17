import { DEFAULT_APPEARANCE, PALETTES, type Appearance, type Palette } from '@/domain/appearance';
import type { Translator } from '@/i18n/translator';

export interface ThemeControls {
  current: Appearance;
  save?: (appearance: Appearance) => Promise<void>;
}

export function renderAppearance(
  shell: HTMLElement, menu: HTMLElement, controls: ThemeControls, t: Translator,
): void {
  let saved = controls.current;
  let draft = saved;
  let saving = false;
  const trigger = menu.createEl('button', {
    cls: 'curiosity-theme-trigger', type: 'button', text: t.t('theme.title'),
    attr: { 'aria-expanded': 'false' },
  });
  const panel = menu.createDiv({
    cls: 'curiosity-theme-panel', attr: { role: 'region', 'aria-label': t.t('theme.title') },
  });
  panel.hidden = true;
  const header = panel.createDiv({ cls: 'curiosity-theme-header' });
  header.createEl('strong', { text: t.t('theme.title') });
  const cancel = header.createEl('button', { type: 'button', text: t.t('theme.cancel') });
  const colors = panel.createDiv({ cls: 'curiosity-theme-colors' });
  const swatches = (Object.keys(PALETTES) as Palette[]).map(key => {
    const button = colors.createEl('button', { type: 'button', text: t.t(`theme.${key}`) });
    button.style.setProperty('--swatch', PALETTES[key].accent);
    button.addEventListener('click', () => preview({ ...draft, palette: key }));
    return { key, button };
  });
  const ranges = (['opacity', 'speed', 'strength'] as const).map(key => {
    const text = key === 'opacity' ? t.t('theme.opacity') : t.t(`flow.${key}`);
    const label = panel.createDiv({ cls: 'curiosity-theme-opacity' });
    label.createSpan({ text });
    const output = label.createEl('output');
    const slider = label.createEl('input', {
      type: 'range', attr: { min: '0', max: '100', step: '1', 'aria-label': text },
    });
    slider.addEventListener('input', () => preview({ ...draft, [key]: Number(slider.value) }));
    return { key, slider, output };
  });
  const follow = panel.createEl('label', { cls: 'curiosity-follow' });
  const pointer = follow.createEl('input', { type: 'checkbox' });
  follow.createSpan({ text: t.t('flow.pointer') });
  pointer.addEventListener('change', () => preview({ ...draft, followPointer: pointer.checked }));
  const reduced = shell.ownerDocument?.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');
  shell.addEventListener('pointermove', event => {
    if (!draft.speed || !draft.strength || !draft.followPointer || reduced?.matches) return;
    const hero = (event.target as Element).closest<HTMLElement>('.curiosity-hero');
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    hero.style.setProperty('--flow-x', `${(event.clientX - rect.left) / rect.width * 100}%`);
    hero.style.setProperty('--flow-y', `${(event.clientY - rect.top) / rect.height * 100}%`);
  });
  const sample = panel.createDiv({ cls: 'curiosity-theme-sample' });
  sample.createSpan({ text: t.t('theme.preview') });
  const status = panel.createDiv({ attr: { role: 'status' } });
  const actions = panel.createDiv({ cls: 'curiosity-theme-actions' });
  const reset = actions.createEl('button', { type: 'button', text: t.t('theme.reset') });
  reset.addEventListener('click', () => preview(DEFAULT_APPEARANCE));

  function preview(value: Appearance): void {
    draft = value;
    shell.setAttr('data-palette', value.palette);
    shell.setAttr('data-glass-opacity', String(value.opacity));
    const palette = PALETTES[value.palette];
    shell.style.setProperty('--curiosity-cyan', palette.accent);
    shell.style.setProperty('--curiosity-blue', palette.primary);
    shell.style.setProperty('--curiosity-bg', palette.background);
    shell.style.setProperty('--curiosity-glass-opacity', String(value.opacity / 100));
    shell.style.setProperty('--curiosity-glass-card-bg', `rgba(${value.palette === 'paper' ? '255, 255, 255' : '24, 27, 40'}, ${value.opacity / 100})`);
    const moving = value.speed > 0 && value.strength > 0;
    shell.setAttr('data-flow', moving ? (value.followPointer ? 'pointer' : 'auto') : 'off');
    shell.style.setProperty('--flow-duration', `${32 - value.speed * 0.26}s`);
    shell.style.setProperty('--flow-alpha', String(value.strength / 100));
    pointer.checked = value.followPointer;
    for (const { key, slider, output } of ranges) {
      slider.value = String(value[key]);
      output.value = key === 'speed' && !value.speed ? t.t('flow.off') : `${value[key]}%`;
    }
    for (const { key, button } of swatches) button.setAttr('aria-pressed', String(key === value.palette));
  }

  function close(): void {
    if (saving) return;
    preview(saved);
    panel.hidden = true;
    trigger.setAttr('aria-expanded', 'false');
    trigger.focus();
  }

  trigger.addEventListener('click', () => {
    if (!panel.hidden) return close();
    panel.hidden = false;
    trigger.setAttr('aria-expanded', 'true');
    status.empty();
    if (!controls.save) status.createSpan({ text: t.t('theme.readonly') });
    cancel.focus();
  });
  cancel.addEventListener('click', close);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  });
  const save = controls.save;
  if (save) {
    const apply = actions.createEl('button', { type: 'button', text: t.t('theme.save') });
    apply.addEventListener('click', async () => {
      if (saving) return;
      const fields = [apply, reset, pointer, cancel, ...ranges.map(item => item.slider), ...swatches.map(item => item.button)];
      saving = true;
      for (const field of fields) field.disabled = true;
      try {
        await save(draft);
        saved = draft;
      } catch {
        status.empty();
        status.createSpan({ text: t.t('theme.error') });
        return;
      } finally {
        saving = false;
        for (const field of fields) field.disabled = false;
      }
      close();
    });
  }
  preview(saved);
}
