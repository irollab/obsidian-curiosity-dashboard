import { expect, it, vi } from 'vitest';

import { TopicRepository } from '@/data/topic-repository';
import { collectTopicTasks } from '@/data/topic-tasks';
import type { DashboardModel } from '@/domain/models';
import { createTranslator } from '@/i18n/translator';
import { VaultMutationService } from '@/mutations/vault-mutation-service';
import type { DashboardHandlers } from '@/ui/dashboard-renderer';
import { renderTopicTasks, type TaskFilters } from '@/ui/renderers/topic-tasks';
import { FakeElement, findAll, findByText } from '../support/fake-dom';
import { FakeVaultGateway } from '../support/fake-vault-gateway';

const note = '## 本期执行清单\n- [ ] 剪辑\n- [x] 写稿\n## 想法\n- [ ] 不收录';
function setup(size = 2) {
  const vault = new FakeVaultGateway();
  for (let i = 1; i <= size; i++) {
    const path = `topics/${i}.md`;
    vault.files.set(path, note);
    vault.metadata.set(path, {
      type: '选题', issue: i, title: `选题${i}`, due_date: i === 2 ? '2026-12-10' : null,
    });
  }
  const pickableTopics = new TopicRepository(vault, 'topics').pickableTopics();
  const service = new VaultMutationService(vault);
  const openPath = vi.fn(async () => undefined);
  const toggleTask = vi.fn(service.toggleTask.bind(service));
  const readTopic = vi.fn(vault.read.bind(vault));
  const filters: TaskFilters = { filter: 'pending', query: '', page: 0 };
  async function render(mobileReadOnly = false) {
    const root = new FakeElement();
    await renderTopicTasks(root as unknown as HTMLElement, { pickableTopics, mobileReadOnly } as DashboardModel,
      { openPath, toggleTask, readTopic } as unknown as DashboardHandlers, createTranslator('zh'), filters);
    return root;
  }
  return { vault, render, toggleTask, openPath, pickableTopics, readTopic };
}

it('opens the original heading and toggles only the matching note even with duplicate text', async () => {
  const { vault, render, toggleTask, openPath } = setup();
  const root = await render();
  expect(findByText(root, '不收录')).toBeUndefined();
  findByText(root, '#2 · 选题2')!.click();
  expect(openPath).toHaveBeenCalledWith('topics/2.md#本期执行清单');
  findByText(root, '剪辑')!.click();
  await toggleTask.mock.results[0]!.value;
  expect(vault.files.get('topics/2.md')).toContain('[x] 剪辑');
  expect(vault.files.get('topics/1.md')).toBe(note);
  expect(findByText(await render(), '待办 1')).toBeDefined();
});

it('preserves search after refresh and rejects a task edited elsewhere', async () => {
  const { render, vault, toggleTask } = setup();
  const root = await render();
  findAll(root, el => el.type === 'search')[0]!.input('选题1');
  expect(findByText(root, '#2 · 选题2')).toBeUndefined();
  vault.files.set('topics/1.md', note.replace('剪辑', '发布'));
  findByText(root, '剪辑')!.click();
  await expect(toggleTask.mock.results[0]!.value).rejects.toThrow('Task changed');
  const refreshed = await render();
  expect(findByText(refreshed, '#2 · 选题2')).toBeUndefined();
  expect(findByText(refreshed, '发布')).toBeDefined();
});

it('keeps readable topics visible, paginates results and disables mobile edits', async () => {
  const { render, vault, toggleTask } = setup(10);
  vault.files.delete('topics/1.md');
  const root = await render(true);
  expect(findByText(root, '1 篇笔记读取失败，查看路径')).toBeDefined();
  findByText(root, '下一页')!.click();
  expect(findAll(root, el => el.text === '剪辑')).toHaveLength(1);
  findByText(root, '已完成 9')!.click();
  expect(findByText(root, '写稿')!.disabled).toBe(true);
  findByText(root, '写稿')!.click();
  expect(toggleTask).not.toHaveBeenCalled();
});

it('stops starting reads when the task panel is no longer connected', async () => {
  const { pickableTopics, readTopic } = setup(32);
  await collectTopicTasks(pickableTopics, readTopic, () => readTopic.mock.calls.length === 0);
  expect(readTopic).toHaveBeenCalledTimes(6);
});
