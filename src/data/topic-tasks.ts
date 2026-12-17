import { parseChecklistSection } from '@/domain/checklist';
import type { ChecklistTask, TopicRecord } from '@/domain/models';

import { compareTopics } from './topic-repository';

export interface TopicTask {
  topic: TopicRecord;
  task: ChecklistTask;
}

export async function collectTopicTasks(
  topics: TopicRecord[],
  read: (path: string) => Promise<string>,
  active: () => boolean,
): Promise<{ rows: TopicTask[]; skipped: TopicRecord[] }> {
  const ordered = [...topics].sort(compareTopics);
  const rows: TopicTask[] = [];
  const skipped: TopicRecord[] = [];
  // Bound concurrent cached reads and stop scheduling batches when the tab is replaced.
  for (let start = 0; start < ordered.length && active(); start += 6) {
    const batch = ordered.slice(start, start + 6);
    const results = await Promise.allSettled(batch.map(async topic =>
      parseChecklistSection(await read(topic.path))));
    results.forEach((result, i) => {
      const topic = batch[i]!;
      if (result.status === 'rejected') skipped.push(topic);
      else for (const task of result.value) rows.push({ topic, task });
    });
  }
  return { rows, skipped };
}
