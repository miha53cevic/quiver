// The reader's switches (Types and definitions, Build previews, the agent), and what the preview frames tell the page.

import { update } from '../store.ts';
import { hideLspHover } from './lsp.ts';
import { stampWatcher } from './views.ts';
import { check } from '../../ui/poll.ts';
import { askWatcher } from '../ask/rail.ts';
import { api, noteDone, tracked } from './status.ts';
import type { AgentId, AgentPicks } from '../../cli-app/agents/types.ts';
import type { PrCliId } from '../../cli-app/prcli/types.ts';

/** How tall a preview's frame may grow to fit its screen */
const FRAME_MIN = 120;
const FRAME_MAX = 900;

/** The switch: TypeScript on the code (actions/lsp.ts). Turned off, a card that's open goes. */
export function setTypescriptLsp(on: boolean): Promise<boolean> {
  return tracked(
    { id: 'typescript-lsp', label: 'Saving Types and definitions…', failed: "Couldn't save Types and definitions" },
    async () => {
      await api('POST /api/settings', { body: { typescriptLsp: on } });
      if (!on) hideLspHover();
      update((state) => ({ data: { ...state.data, typescriptLsp: on }, lspStatus: on ? state.lspStatus : null }));
      // the server starts on the stamp's ask: the bar says so now, not at the next poll
      if (on) void check(stampWatcher.id);
      noteDone(
        on ? 'Types and definitions on' : 'Types and definitions off',
        on ? 'hover a name, or ⌘-click it' : undefined,
      );
    },
  );
}

/** The switch: review mode asks the agent for previews and sequences (the CLI reads ~/.lens/settings.json). */
export function setBuildPreviews(on: boolean): Promise<boolean> {
  return tracked(
    { id: 'build-previews', label: 'Saving Build previews…', failed: "Couldn't save Build previews" },
    async () => {
      await api('POST /api/settings', { body: { buildPreviews: on } });
      update((state) => ({ data: { ...state.data, buildPreviews: on } }));
      noteDone(
        on ? 'Build previews on' : 'Build previews off',
        on ? 'your agent draws them on its next review' : undefined,
      );
    },
  );
}

/** The agent lens runs itself to write the review and answer Ask questions; null: the reader's own, through the skills. */
export function setAgent(agent: AgentId | null): Promise<boolean> {
  return tracked({ id: 'agent', label: 'Saving the agent…', failed: "Couldn't save the agent" }, async () => {
    await api('POST /api/settings', { body: { agent } });
    update((state) => ({ data: { ...state.data, agent } }));
    // the review's run and the rail's agent follow the pick: the bar and the rail say so now
    void check(stampWatcher.id);
    void check(askWatcher.id);
    noteDone('Agent saved');
  });
}

/** The model or effort the picked agent's next runs take; null: its own default. */
export function setAgentPick(agent: AgentId, picks: AgentPicks): Promise<boolean> {
  const name = 'model' in picks ? 'model' : 'effort';
  return tracked(
    { id: 'agent-' + name, label: `Saving the ${name}…`, failed: `Couldn't save the ${name}` },
    async () => {
      await api('POST /api/settings', { body: { agentOptions: { [agent]: picks } } });
      update((state) => ({
        data: {
          ...state.data,
          agentOptions: { ...state.data.agentOptions, [agent]: { ...state.data.agentOptions[agent], ...picks } },
        },
      }));
      noteDone(name === 'model' ? 'Model saved' : 'Effort saved', 'the agent takes it on its next run');
    },
  );
}

/** What the reader tells the agent in every review and answer, whoever runs it. */
export function setInstructions(instructions: string): Promise<boolean> {
  return tracked(
    { id: 'instructions', label: 'Saving the instructions…', failed: "Couldn't save the instructions" },
    async () => {
      await api('POST /api/settings', { body: { instructions } });
      update((state) => ({ data: { ...state.data, instructions } }));
      noteDone('Instructions saved', 'your agent follows them on its next review or answer');
    },
  );
}

/** The pick: the CLI lens asks about pull requests (prcli/), or git alone. A refresh uses it. */
export function setPrCli(prCli: PrCliId | null): Promise<boolean> {
  return tracked({ id: 'pr-cli', label: 'Saving Pull requests…', failed: "Couldn't save Pull requests" }, async () => {
    await api('POST /api/settings', { body: { prCli } });
    update((state) => ({ data: { ...state.data, prCli } }));
    noteDone('Pull requests saved');
  });
}

/** The switch: review mode asks the agent for its main stories as pseudocode, each a drawing in the review panel. */
export function setPseudocode(on: boolean): Promise<boolean> {
  return tracked({ id: 'pseudocode', label: 'Saving Algorithms…', failed: "Couldn't save Algorithms" }, async () => {
    await api('POST /api/settings', { body: { pseudocode: on } });
    update((state) => ({ data: { ...state.data, pseudocode: on } }));
    noteDone(on ? 'Algorithms on' : 'Algorithms off', on ? 'your agent writes them on its next review' : undefined);
  });
}

/**
 * A message from a preview's frame (its script is lens's, review/previews.ts): its height. Only a
 * preview frame of this page is heard.
 */
export function onPreviewMessage(event: MessageEvent): void {
  const message = event.data as { lens?: unknown; type?: unknown; height?: unknown } | null;
  if (!message || message.lens !== true) return;
  const frame = [...document.querySelectorAll<HTMLIFrameElement>('iframe')].find(
    (candidate) => candidate.contentWindow === event.source,
  );
  // a frame that fills (an expanded preview's) keeps its dialog's height
  if (!frame || frame.dataset.fill !== undefined) return;
  if (message.type === 'size' && typeof message.height === 'number') {
    frame.style.height = Math.round(Math.min(FRAME_MAX, Math.max(FRAME_MIN, message.height))) + 'px';
  }
}
