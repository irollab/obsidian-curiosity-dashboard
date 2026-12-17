import type { TopicRecord } from '@/domain/models';
import { STAGES } from '@/domain/stages';
import type { Translator } from '@/i18n/translator';

export interface QueueRow {
  topic: TopicRecord;
  due: number | undefined;
  status: 'overdue' | 'today' | 'upcoming' | 'unscheduled';
  stage: string;
  keywords: string;
}

type Open = (path: string) => Promise<void>;

function dateLabel(row: QueueRow, t: Translator): string {
  if (!row.topic.dueDate) return t.t('queue.unscheduled');
  if (row.due === undefined) return t.t('queue.invalid');
  return row.topic.dueDate;
}

export function renderTimeline(parent: HTMLElement, rows: QueueRow[], open: Open, t: Translator): void {
  const timeline = parent.createDiv({ cls: 'curiosity-schedule' });
  timeline.createEl('p', { text: t.t('queue.schedule') });
  for (const row of rows) {
    const { topic, status } = row;
    const entry = timeline.createDiv({ cls: 'curiosity-deadline', attr: { 'data-status': status } });
    const date = entry.createDiv({ cls: 'curiosity-deadline-date' });
    date.createEl('strong', { text: dateLabel(row, t) });
    if (status === 'today' || status === 'overdue') date.createSpan({ text: t.t(`queue.${status}`) });
    const work = entry.createDiv({ cls: 'curiosity-deadline-work' });
    const button = work.createEl('button', { type: 'button', text: `#${topic.issue} · ${topic.title}` });
    button.addEventListener('click', () => void open(topic.path));
    if (topic.nextAction) work.createSpan({ text: topic.nextAction });
    const track = entry.createDiv({ cls: 'curiosity-deadline-stages' });
    if (topic.stage === null) track.createSpan({ text: t.t('stage.unknown') });
    else for (const stage of STAGES) {
      track.createSpan({
        text: t.stageLabel(stage), attr: { 'aria-current': stage === topic.stage ? 'step' : 'false' },
      });
    }
  }
}

// Keep only the front arc mounted. Even very large queues have at most seven cards.
export function renderRing(
  parent: HTMLElement, rows: QueueRow[], open: Open, t: Translator,
  initial: number, onSelect: (index: number) => void,
): void {
  const count = rows.length;
  const ring = parent.createDiv({ cls: 'curiosity-ring' });
  const stage = ring.createDiv({
    cls: 'curiosity-orbit', attr: { role: 'group', 'aria-label': t.t('queue.ring'), tabindex: '0' },
  });
  const title = ring.createDiv({ cls: 'curiosity-orbit-title', attr: { 'aria-live': 'polite' } });
  const controls = ring.createDiv({ cls: 'curiosity-orbit-controls' });
  const previous = controls.createEl('button', { type: 'button', text: t.t('queue.prev') });
  const summary = controls.createSpan();
  const next = controls.createEl('button', { type: 'button', text: t.t('queue.next') });
  previous.disabled = next.disabled = count === 1;
  if (count > 1) ring.createEl('p', { text: t.t('queue.hint') });

  let current = initial;
  let drag: { id: number; x: number; delta: number } | null = null;
  let suppressClick = false;
  const cards = new Map<number, HTMLButtonElement>();
  const wrap = (index: number): number => ((index % count) + count) % count;
  const visible = Math.min(count, 7);
  const left = Math.floor((visible - 1) / 2);

  function select(index: number): void {
    current = wrap(index);
    onSelect(current);
    summary.empty();
    summary.createSpan({ text: `${current + 1} / ${count}` });
    title.empty();
    title.createSpan({ text: rows[current]!.topic.title });
    const active = new Set<number>();
    for (let offset = -left; offset < visible - left; offset++) {
      const id = wrap(current + offset);
      active.add(id);
      const row = rows[id]!;
      const { topic } = row;
      let card = cards.get(id);
      if (!card) {
        card = stage.createEl('button', { cls: 'curiosity-orbit-card', type: 'button' });
        card.createSpan({ text: `#${topic.issue}  ·  ${row.stage}` });
        card.createEl('strong', { text: topic.title });
        card.createSpan({ text: dateLabel(row, t) });
        card.addEventListener('click', event => {
          if (suppressClick && event.detail !== 0) return;
          if (current === id) void open(topic.path);
          else {
            select(id);
            stage.focus({ preventScroll: true });
          }
        });
        cards.set(id, card);
      }
      const label = [topic.title, row.stage, dateLabel(row, t)].join(' · ');
      card.setAttr('aria-label', current === id ? `${t.t('queue.open')} · ${label}` : label);
      card.setAttr('aria-current', String(offset === 0));
      card.setAttr('tabindex', offset === 0 ? '0' : '-1');
      card.setAttr('title', topic.title);
      if (Math.abs(offset) > 1) card.setAttr('data-edge', offset > 0 ? 'right' : 'left');
      else card.removeAttribute('data-edge');
      card.style.setProperty('--position', String(offset));
      card.style.setProperty('--depth', String(Math.abs(offset)));
    }
    for (const [id, card] of cards) {
      if (!active.has(id)) {
        card.remove();
        cards.delete(id);
      }
    }
  }
  select(current);
  previous.addEventListener('click', () => select(current - 1));
  next.addEventListener('click', () => select(current + 1));
  stage.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target === stage) {
      void open(rows[current]!.topic.path);
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    stage.focus({ preventScroll: true });
    select(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  if (count < 2) return;
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, delta: 0 };
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    drag.delta = event.clientX - drag.x;
    if (Math.abs(drag.delta) < 7 && !suppressClick) return;
    suppressClick = true;
    stage.setPointerCapture(event.pointerId);
    stage.style.setProperty('--drag', `${Math.max(-100, Math.min(100, drag.delta))}px`);
  });
  function finish(event: PointerEvent): void {
    if (!drag || drag.id !== event.pointerId) return;
    const delta = drag.delta;
    drag = null;
    stage.style.setProperty('--drag', '0px');
    if (event.type === 'pointerup' && Math.abs(delta) >= 32) select(current - Math.sign(delta));
  }
  stage.addEventListener('pointerup', finish);
  stage.addEventListener('pointercancel', finish);
  stage.addEventListener('lostpointercapture', finish);
}
