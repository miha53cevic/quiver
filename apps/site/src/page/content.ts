// Every word and picture of the page, in one place. Plain words: what an app does and what it doesn't, no praise, no
// numbers or quotes nobody measured or said (this app's CLAUDE.md).

/** Where GitHub Pages serves the site. Only a shared link's preview needs it whole: every other path is relative. */
export const SITE_URL = 'https://miha53cevic.github.io/quiver/';
export const REPO_URL = 'https://github.com/miha53cevic/quiver';
export const DESCRIPTION =
  'Three tools for working with a coding agent: agree on the plan before it writes code, read what it changed, and tidy up the branches it leaves.';

export interface Shot {
  /** Its file: shots/pictures/<id>.webp, taken by shots/ */
  id: string;
  title: string;
  text: string;
  alt: string;
  /** The part a phone's crop keeps in view: x and y, as CSS places an object */
  focus: string;
}

export interface AppInfo {
  /** Its folder under apps/, and its name as it's written */
  name: string;
  verb: string;
  title: string;
  text: string;
  /** Under its install command: what gets installed, and a limit worth knowing first */
  note: string;
  shots: Shot[];
}

export const APPS: AppInfo[] = [
  {
    name: 'floorplan',
    verb: 'Plan',
    title: 'Agree on the plan before any code is written',
    text: 'Type /floorplan and what you want. Your agent looks through the code and writes its plan as a page, which opens in your browser.',
    note: 'A command and a skill for your agent. Plans stay in your repository, in a folder git ignores.',
    shots: [
      {
        id: 'floorplan-questions',
        title: 'Answer its questions',
        text: 'The agent asks where it isn’t sure, says what it would pick, and what each choice costs.',
        alt: 'floorplan showing a plan with two questions, both answered',
        focus: '0% 30%',
      },
      {
        id: 'floorplan-comment',
        title: 'Comment on any part',
        text: 'Click a paragraph, a table row or a drawing and write what’s wrong with it. The agent changes the plan and the page updates.',
        alt: 'floorplan with a comment being written on one row of a table',
        focus: '45% 100%',
      },
      {
        id: 'floorplan-build',
        title: 'Build it when you’re ready',
        text: 'The agent is told to leave your code alone until you press Build it.',
        alt: 'floorplan asking whether to build this plan',
        focus: '50% 60%',
      },
    ],
  },
  {
    name: 'lens',
    verb: 'Review',
    title: 'Read what your agent changed',
    text: 'Open your uncommitted changes, a branch, a few commits or a pull request. lens never edits your code.',
    note: 'A Mac app and a command. Folding works on TypeScript and JavaScript; other files show as a normal diff.',
    shots: [
      {
        id: 'lens-folded',
        title: 'The routine lines are folded',
        text: 'Imports, comments, guards and logging shrink to one line each. Click one to open it.',
        alt: 'lens showing a diff with imports and guards folded to one line',
        focus: '88% 40%',
      },
      {
        id: 'lens-review',
        title: 'Your agent reviews it too',
        text: 'Run /lens-review and possible bugs, risks and questions show up under the lines they’re about.',
        alt: 'lens showing a possible bug under line 27 of share.ts',
        focus: '45% 70%',
      },
      {
        id: 'lens-ask',
        title: 'Ask about the code',
        text: 'Your agent answers next to the file, and links the lines it’s talking about.',
        alt: 'lens with a question about a share link and the agent’s answer',
        focus: '100% 20%',
      },
    ],
  },
  {
    name: 'sprig',
    verb: 'Tidy up',
    title: 'See what’s left in the repository',
    text: 'After a few agents have worked in it, a repository has branches, worktrees and stashes you didn’t make. sprig shows all of them in one window.',
    note: 'A Mac app. It doesn’t commit or open pull requests; your agent or your terminal does that.',
    shots: [
      {
        id: 'sprig-graph',
        title: 'Every branch on one graph',
        text: 'See what’s merged, what sits on top of what, and what was deleted on GitHub but is still on your Mac.',
        alt: 'sprig showing the commit graph of a small project',
        focus: '20% 20%',
      },
      {
        id: 'sprig-drop',
        title: 'Drag a branch onto another',
        text: 'Then pick rebase, merge or fast-forward.',
        alt: 'sprig asking what to do with feat/share-list dropped on main',
        focus: '100% 0%',
      },
      {
        id: 'sprig-cleanup',
        title: 'Clean up what’s done',
        text: 'Merged branches come ticked. One with commits that exist nowhere else doesn’t, and says so.',
        alt: 'sprig listing two branches to clean up',
        focus: '55% 60%',
      },
    ],
  },
];

/** What a visitor should know before installing: the term, then the line under it */
export const NEEDS: [term: string, text: string][] = [
  ['A Mac with Apple silicon', 'There are no builds for Intel Macs, Windows or Linux.'],
  [
    'A coding agent',
    'floorplan and lens have no AI of their own. They come with skills for Claude Code, and for agents that read ~/.agents/skills.',
  ],
  ['git', 'To see pull requests in sprig, also the GitHub CLI, signed in.'],
  ['No Apple signature', 'The apps aren’t signed, so a script installs them. You can read it in the repository first.'],
  ['Free and open source', 'All three are under the AGPL-3.0.'],
  ['Take one or all', 'Each app installs, updates and works without the others.'],
];
