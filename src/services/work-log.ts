import dayjs from 'dayjs';
import { DbClient } from '@/src/db/client';
import { MS_PER_SECOND } from '@/src/utils/constants';

export abstract class WorkLogService {
  static countWork(): WorkCounts {
    const rows = DbClient.requireSqliteInstance()
      .query<WorkCountRow, []>(
        `SELECT status, COUNT(*) AS total FROM tasks
         WHERE status IN ('in_progress', 'completed')
         GROUP BY status`
      )
      .all();
    const counts: WorkCounts = { inProgress: 0, completed: 0 };
    for (const row of rows) {
      if (row.status === 'in_progress') {
        counts.inProgress = row.total;
      } else {
        counts.completed = row.total;
      }
    }
    return counts;
  }

  static listWork(offset: number, limit: number): WorkItem[] {
    const rows = DbClient.requireSqliteInstance()
      .query<WorkRow, [number, number]>(
        `SELECT id, title, status, priority, COALESCE(parent_task_id, epic_id) AS parent_id, updated_at
         FROM tasks
         WHERE status IN ('in_progress', 'completed')
         ORDER BY status = 'in_progress' DESC, updated_at DESC, id DESC
         LIMIT ? OFFSET ?`
      )
      .all(limit, offset);
    return rows.map((row) => {
      return {
        id: row.id,
        title: row.title,
        status: row.status,
        priority: row.priority,
        parentId: row.parent_id,
        updatedAt: dayjs(row.updated_at * MS_PER_SECOND).toDate(),
      };
    });
  }
}

export type WorkStatus = 'in_progress' | 'completed';

export interface WorkCounts {
  inProgress: number;
  completed: number;
}

export interface WorkItem {
  id: string;
  title: string;
  status: WorkStatus;
  priority: number;
  parentId: string | null;
  updatedAt: Date;
}

interface WorkCountRow {
  status: WorkStatus;
  total: number;
}

interface WorkRow {
  id: string;
  title: string;
  status: WorkStatus;
  priority: number;
  parent_id: string | null;
  updated_at: number;
}
