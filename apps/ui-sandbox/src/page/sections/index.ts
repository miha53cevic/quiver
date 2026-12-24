// Every section of the sandbox, in the page's order. Each names the @quiver/ui files it shows (`covers`):
// test/coverage.test.ts fails when a primitive file is in no section's list, so a new primitive needs a place here.
import type { ComponentType } from 'react';
import { ButtonSpecimens, IconButtonSpecimens } from './Button.tsx';
import { ErrorBoundarySpecimens, TopBarSpecimens } from './Chrome.tsx';
import { ChipSpecimens, ChoiceSpecimens, SegmentedSpecimens, StepperSpecimens, SwitchSpecimens } from './Controls.tsx';
import {
  BannerSpecimens,
  CopyCommandSpecimens,
  EmptySpecimens,
  ProgressBarSpecimens,
  ProgressSpecimens,
  SkeletonSpecimens,
  StatusBarSpecimens,
} from './Feedback.tsx';
import { ChipSelectSpecimens, FieldSpecimens, SelectSpecimens, TextAreaSpecimens } from './Inputs.tsx';
import { CountSpecimens, FileStatusSpecimens, KbdSpecimens, TagSpecimens, TextLinkSpecimens } from './Labels.tsx';
import {
  DisclosureSpecimens,
  ListRowSpecimens,
  RecentListSpecimens,
  TabSpecimens,
  WindowTabsSpecimens,
} from './Lists.tsx';
import { MenuSpecimens } from './Menus.tsx';
import { MotionSpecimens, RollSpecimens } from './Motion.tsx';
import { HoverCardSpecimens, ModalSpecimens, TooltipSpecimens } from './Overlays.tsx';
import { LightboxSpecimens, ResizerSpecimens } from './Panes.tsx';
import { CardSpecimens, MessageSpecimens } from './Surfaces.tsx';
import { ClearDataSpecimens, KeyListSpecimens, SettingRowSpecimens } from './Settings.tsx';
import {
  ColorScale,
  ElevationScale,
  HeightScale,
  LayerScale,
  RadiusScale,
  SpaceScale,
  TintScale,
  TypeScale,
} from './tokens/Scales.tsx';

export interface SandboxSection {
  /** Its anchor (#g-button): what the side list jumps to and the URL names */
  id: string;
  title: string;
  /** Primitives, or the design tokens */
  group: 'Primitives' | 'Tokens';
  /** The @quiver/ui files it shows, by name in src/ (test/coverage.test.ts reads these; the filter matches them) */
  covers: string[];
  View: ComponentType;
}

const primitive = (id: string, title: string, covers: string[], View: ComponentType): SandboxSection => ({
  id,
  title,
  group: 'Primitives',
  covers,
  View,
});
const token = (id: string, title: string, View: ComponentType): SandboxSection => ({
  id,
  title,
  group: 'Tokens',
  covers: ['styles/tokens.css'],
  View,
});

export const SECTIONS: SandboxSection[] = [
  primitive('g-button', 'Button', ['Button.tsx'], ButtonSpecimens),
  primitive('g-icon-button', 'IconButton', ['IconButton.tsx'], IconButtonSpecimens),
  primitive('g-segmented', 'Segmented', ['Segmented.tsx'], SegmentedSpecimens),
  primitive('g-stepper', 'Stepper', ['Stepper.tsx'], StepperSpecimens),
  primitive('g-switch', 'Switch', ['Switch.tsx'], SwitchSpecimens),
  primitive('g-chip', 'Chip', ['Chip.tsx'], ChipSpecimens),
  primitive('g-choice', 'Choice', ['Choice.tsx'], ChoiceSpecimens),
  primitive('g-field', 'Field', ['Field.tsx'], FieldSpecimens),
  primitive('g-textarea', 'TextArea', ['TextArea.tsx'], TextAreaSpecimens),
  primitive('g-select', 'Select', ['Select.tsx'], SelectSpecimens),
  primitive('g-chip-select', 'ChipSelect', ['ChipSelect.tsx'], ChipSelectSpecimens),
  primitive('g-menu', 'Menu', ['Menu.tsx', 'ThemeMenu.tsx'], MenuSpecimens),
  primitive('g-tag', 'Tag', ['Tag.tsx'], TagSpecimens),
  primitive('g-count', 'Count', ['Count.tsx'], CountSpecimens),
  primitive('g-status', 'FileStatus', ['FileStatus.tsx'], FileStatusSpecimens),
  primitive('g-kbd', 'Kbd', ['Kbd.tsx'], KbdSpecimens),
  primitive('g-text-link', 'TextLink', ['TextLink.tsx'], TextLinkSpecimens),
  primitive('g-tab', 'Tab', ['Tab.tsx', 'tabSort.ts'], TabSpecimens),
  primitive('g-window-tabs', 'WindowTabs', ['WindowTabs.tsx'], WindowTabsSpecimens),
  primitive('g-list-row', 'ListRow', ['ListRow.tsx'], ListRowSpecimens),
  primitive('g-recent-list', 'RecentList', ['RecentList.tsx'], RecentListSpecimens),
  primitive('g-disclosure', 'Disclosure', ['Disclosure.tsx'], DisclosureSpecimens),
  primitive('g-hover-card', 'HoverCard', ['HoverCard.tsx'], HoverCardSpecimens),
  primitive('g-tooltip', 'Tooltip', ['Tip.tsx'], TooltipSpecimens),
  primitive('g-modal', 'Modal', ['Modal.tsx'], ModalSpecimens),
  primitive('g-lightbox', 'Lightbox', ['Lightbox.tsx'], LightboxSpecimens),
  primitive('g-copy-command', 'CopyCommand, CopiedLabel', ['CopyCommand.tsx'], CopyCommandSpecimens),
  primitive('g-progress-bar', 'Progress', ['Progress.tsx'], ProgressBarSpecimens),
  primitive('g-progress', 'ProgressRing, Spinner', ['ProgressRing.tsx', 'Spinner.tsx'], ProgressSpecimens),
  primitive('g-skeleton', 'Skeleton, Pending', ['Skeleton.tsx'], SkeletonSpecimens),
  primitive('g-status-bar', 'StatusBar', ['StatusBar.tsx'], StatusBarSpecimens),
  primitive('g-banner', 'Banner', ['Banner.tsx'], BannerSpecimens),
  primitive('g-empty', 'Empty', ['Empty.tsx'], EmptySpecimens),
  primitive('g-card', 'Card', ['Card.tsx'], CardSpecimens),
  primitive('g-message', 'Message', ['Message.tsx'], MessageSpecimens),
  primitive('g-setting-row', 'SettingRow, SettingsNav', ['SettingRow.tsx'], SettingRowSpecimens),
  primitive('g-clear-data', 'Clear saved data', ['ClearData.tsx', 'clear.ts'], ClearDataSpecimens),
  primitive('g-key-list', 'KeyList', ['KeyList.tsx'], KeyListSpecimens),
  primitive('g-resizer', 'Resizer', ['Resizer.tsx'], ResizerSpecimens),
  primitive('g-bars', 'TopBar, Brand, Swatch', ['TopBar.tsx', 'Brand.tsx', 'Swatch.tsx'], TopBarSpecimens),
  primitive('g-error-boundary', 'ErrorBoundary', ['ErrorBoundary.tsx'], ErrorBoundarySpecimens),
  primitive('g-motion', 'Motion', ['motion.ts'], MotionSpecimens),
  primitive('g-roll', 'Roll, Ticker', ['Roll.tsx', 'Ticker.tsx'], RollSpecimens),
  token('g-type', 'Type', TypeScale),
  token('g-space', 'Space', SpaceScale),
  token('g-radius', 'Radius', RadiusScale),
  token('g-heights', 'Control heights', HeightScale),
  token('g-color', 'Colors', ColorScale),
  token('g-tint', 'Tints', TintScale),
  token('g-elevation', 'Elevation', ElevationScale),
  token('g-layers', 'Layers', LayerScale),
];

/** The sections a filter leaves: by title, or by a file a section covers ("swatch" finds the top bar's). */
export function matching(query: string, sections = SECTIONS): SandboxSection[] {
  const words = query.trim().toLowerCase();
  if (!words) return sections;
  return sections.filter((section) =>
    [section.title, ...section.covers].some((text) => text.toLowerCase().includes(words)),
  );
}
