// What the bar's buttons do. The model (model/status.ts) names an action; this is where it runs.

import type { NoticeActionId, StatusActionId } from '../../model/status.ts';
import type { BarStatus } from '@quiver/ui/StatusBar.tsx';
import { openSettings } from '../../actions/dialogs.ts';
import { refresh } from '../../actions/session.ts';
import { dismissNotice, retryServer } from '../../actions/status.ts';
import { openReview } from '../../actions/agentReview.ts';
import { askSetOpen } from '../../ask/rail.ts';
import { openRuns } from '../../actions/agentRuns.ts';

/** Where the status leads (the item is the button), or what is done to it (an item after it, or ×) */
type StatusAction = Pick<BarStatus, 'run' | 'tip' | 'action' | 'dismiss'>;

export const STATUS_ACTIONS: Record<StatusActionId, StatusAction> = {
  retry: { action: { label: 'Retry', primary: true, run: retryServer } },
  dismiss: { dismiss: dismissNotice },
  openAsk: { run: () => askSetOpen(true), tip: 'Open Ask' },
  openRuns: { run: openRuns, tip: 'Show the runs' },
};

export const NOTICE_ACTIONS: Record<NoticeActionId, () => void> = {
  // the review, a newer one loaded; or before there's one, the header's dropdown, which says what to do
  openReview: openReview,
  // the code moved on: take it as it is now
  refresh: () => void refresh(),
  // Settings lists each problem, with the field and why
  openSettings: () => openSettings('config'),
  // the TypeScript switch, and the hint of what it runs
  openCodeSettings: () => openSettings('code'),
};
