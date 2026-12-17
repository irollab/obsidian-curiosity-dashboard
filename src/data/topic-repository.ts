import type { FocusCandidate, TopicRecord } from '@/domain/models';
import { normalizeStage } from '@/domain/stages';
import type { Frontmatter, VaultGateway } from '@/ports/vault-gateway';

export class TopicRepository {
  private snapshot: TopicRecord[] | null = null;

  constructor(
    private readonly vault: VaultGateway,
    private readonly topicDir: string,
  ) {}

  all(): TopicRecord[] {
    if (this.snapshot !== null) return this.snapshot;
    const directory = normalizePath(this.topicDir);
    const prefix = directory.length === 0 ? '' : `${directory}/`;

    this.snapshot = this.vault
      .listMarkdownPaths()
      .map(normalizePath)
      .filter((path) => path.startsWith(prefix))
      .map((path) => this.toTopic(path))
      .filter((topic): topic is TopicRecord => topic !== null);
    return this.snapshot;
  }

  productionQueue(): TopicRecord[] {
    return this.all()
      .filter((topic) => topic.status === '已立项' && !topic.homepageFocus)
      .sort(compareTopics);
  }

  thisWeek(now = new Date()): TopicRecord[] {
    const [start, end] = localWeekRange(now);

    return this.all()
      .filter((topic) => {
        if (topic.stage === '复盘' || topic.dueDate === null) return false;
        const due = parseLocalDate(topic.dueDate);
        return due !== null && due >= start && due <= end;
      })
      .sort(compareTopics);
  }

  focusCandidates(
    currentFocusPath: string | null,
    recentPaths: readonly string[] = [],
  ): FocusCandidate[] {
    // 候选 = 已进入制作流程的活跃选题（有阶段且非复盘终态）。
    // 当前焦点排最前并标记 active；其余按"最近用过"(recentPaths 顺序)优先，再按期数倒序。
    const recency = new Map(recentPaths.map((path, index) => [path, index]));
    const unseen = Number.MAX_SAFE_INTEGER;
    return this.all()
      .filter((topic) => topic.stage !== null && topic.stage !== '复盘')
      .map((topic): FocusCandidate => ({
        path: topic.path,
        issue: topic.issue,
        title: topic.title,
        stage: topic.stage,
        isActive: topic.path === currentFocusPath,
      }))
      .sort((left, right) => {
        if (left.isActive !== right.isActive) return left.isActive ? -1 : 1;
        const leftRank = recency.get(left.path) ?? unseen;
        const rightRank = recency.get(right.path) ?? unseen;
        if (leftRank !== rightRank) return leftRank - rightRank;
        return right.issue - left.issue;
      });
  }

  pickableTopics(): TopicRecord[] {
    // 弹窗作品选择器用：全部选题按期数倒序，便于从最新项目里挑。
    return [...this.all()].sort((left, right) => right.issue - left.issue);
  }

  private toTopic(path: string): TopicRecord | null {
    const frontmatter = this.vault.getFrontmatter(path);
    if (frontmatter?.type !== '选题') return null;

    const basename = path.split('/').at(-1)?.replace(/\.md$/i, '');
    if (basename === undefined) return null;
    const issue = topicIssue(frontmatter, basename);
    if (issue === null) return null;

    return {
      path,
      basename,
      title: stringValue(frontmatter.title) ?? titleFromBasename(basename),
      issue,
      status: stringValue(frontmatter.status) ?? '',
      stage: normalizeStage(frontmatter.stage),
      priority: stringValue(frontmatter.priority),
      dueDate: stringValue(frontmatter.due_date),
      nextAction: stringValue(frontmatter.next_action),
      homepageFocus: frontmatter.homepage_focus === true,
      scriptPath: pathValue(frontmatter.script_path),
      assetPath: pathValue(frontmatter.asset_path),
      reviewPath: pathValue(frontmatter.review_path),
    };
  }
}

function normalizePath(path: string): string {
  return path.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function pathValue(value: unknown): string | null {
  const path = stringValue(value);
  return path === null ? null : normalizePath(path);
}

function topicIssue(frontmatter: Frontmatter, basename: string): number | null {
  if (typeof frontmatter.issue === 'number' && isValidIssue(frontmatter.issue)) {
    return frontmatter.issue;
  }
  const value = Number.parseInt(basename.match(/^(\d+)/)?.[1] ?? '', 10);
  return isValidIssue(value) ? value : null;
}

function isValidIssue(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function titleFromBasename(basename: string): string {
  return basename.replace(/^\d+(?:期)?(?:[-_\s]+)?/, '');
}

export function compareTopics(left: TopicRecord, right: TopicRecord): number {
  const leftDue = left.dueDate === null ? null : parseLocalDate(left.dueDate);
  const rightDue = right.dueDate === null ? null : parseLocalDate(right.dueDate);
  if (leftDue === null && rightDue !== null) return 1;
  if (leftDue !== null && rightDue === null) return -1;
  const dueOrder = (leftDue?.valueOf() ?? 0) - (rightDue?.valueOf() ?? 0);
  if (dueOrder !== 0) return dueOrder;
  const issueOrder = left.issue - right.issue;
  if (issueOrder !== 0) return issueOrder;
  return left.path < right.path ? -1 : left.path > right.path ? 1 : 0;
}

function localWeekRange(now: Date): [Date, Date] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));

  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return [start, end];
}

export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : null;
}
