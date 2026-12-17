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
  const label = panel.createEl('label', { cls: 'curiosity-theme-opacity' });
  label.createSpan({ text: t.t('theme.opacity') });
  const output = label.createEl('output');
  const slider = label.createEl('input', {
    type: 'range', attr: { min: '0', max: '100', step: '1', 'aria-label': t.t('theme.opacity') },
  });
  slider.addEventListener('input', () => preview({ ...draft, opacity: Number(slider.value) }));
  const sample = panel.createDiv({ cls: 'curiosity-theme-sample' });
  sample.createSpan({ text: t.t('theme.preview') });
  const status = panel.createDiv({ attr: { role: 'status' } });
  const actions = panel.createDiv({ cls: 'curiosity-theme-actions' });
  const reset = actions.createEl('button', { type: 'button', text: t.t('theme.reset') });
  reset.addEventListener('click', () => preview(DEFAULT_APPEARANCE));

  function preview(value: Appearance): void {
    draft = value;
    const palette = PALETTES[value.palette];
    shell.style.setProperty('--curiosity-cyan', palette.accent);
    shell.style.setProperty('--curiosity-blue', palette.primary);
    shell.style.setProperty('--curiosity-bg', palette.background);
    shell.style.setProperty('--curiosity-glass-opacity', String(value.opacity / 100));
    shell.style.setProperty('--curiosity-glass-card-bg', `rgba(24, 27, 40, ${value.opacity / 100})`);
    slider.value = String(value.opacity);
    output.value = `${value.opacity}%`;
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
      const fields = [apply, reset, slider, cancel, ...swatches.map(item => item.button)];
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
