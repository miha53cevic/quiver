import { FileCode } from './FileCode.tsx';

export function CodePane() {
  return (
    <main
      data-part='code-pane'
      className='flex min-h-0 min-w-0 flex-1 flex-col bg-background [&_[data-part=ruler]]:pb-16'
    >
      <FileCode />
    </main>
  );
}
