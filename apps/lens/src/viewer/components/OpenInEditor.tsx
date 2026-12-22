import { SquareArrowOutUpRight } from 'lucide-react';
import { EDITOR_NAMES } from '@quiver/tools/editorIds';
import { useLens } from '../store.ts';
import { openInEditor } from '../actions/editor.ts';
import { IconButton } from '@quiver/ui/IconButton.tsx';

/** The code card's Open in editor: only once an editor is picked (Settings → General). */
export function OpenInEditor() {
  const editor = useLens((state) => state.editor);
  if (!editor) return null;
  return (
    <IconButton
      id='open-in-editor'
      size='xs'
      label={'Open in ' + EDITOR_NAMES[editor]}
      shortcut='E'
      onClick={() => void openInEditor()}
    >
      <SquareArrowOutUpRight size={14} />
    </IconButton>
  );
}
