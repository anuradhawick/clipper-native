// The app's icons, drawn — never typed. Each Material name the app uses maps
// to one Lucide icon constant (an SVG data-URI string) from nsh-icon-lucide,
// drawn by nsh-icon's <Icon> through the image pipeline: the same vector on
// every platform. The icon font is gone because typed ligature icons cannot
// be cross-platform — macOS's text stack renders the Material family's glyphs
// blank (ligature substitution never applies at the app level), which also
// left blank-but-measured runs stealing hit-testing. The mapping lives here,
// in one table; an unmapped name draws CircleQuestionMark on purpose — a
// visible "unmapped" signal, not a plausible-looking icon that hides the gap.
import { Icon } from "nsh-icon";
import {
  Bookmark,
  Broom,
  BroomSparkles,
  Check,
  ChevronDown,
  CircleQuestionMark,
  Copy,
  EllipsisVertical,
  Expand,
  ExternalLink,
  EyeOff,
  File,
  Folder,
  FolderArchive,
  FolderOpen,
  Image,
  Moon,
  Monitor,
  NotebookPen,
  Paperclip,
  Pause,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  SearchX,
  Settings,
  SquarePen,
  StickyNote,
  Sun,
  Tag,
  Trash,
  X,
} from "nsh-icon-lucide";
import { TextStyle } from "nsh";

export interface MaterialIconProps {
  /** The icon's name (attach_file, notes, …) — the Material name the app uses. */
  name: string;
  /** Tailwind classes for the glyph (text-lg, block, …). */
  class?: string;
  /** Inline style over the classes; `fontSize` is the icon's size in points. */
  style?: TextStyle;
}

/** Material name → the Lucide icon that draws it. */
const DRAWN: Record<string, string> = {
  add: Plus,
  attach_file: Paperclip,
  bookmark: Bookmark,
  check: Check,
  clear_all: Broom, // Material's clear-all is a broom; Eraser looks wrong
  close: X,
  computer: Monitor,
  content_copy: Copy,
  dark_mode: Moon,
  delete: Trash, // Trash2 is deprecated (renamed to trash) — use Trash
  delete_sweep: BroomSparkles, // keeps the two delete actions visually distinct
  edit: SquarePen,
  edit_note: NotebookPen,
  expand_more: ChevronDown,
  folder: Folder,
  folder_copy: Folder, // not Copy — a copy glyph made the nav button read as a copy action
  folder_open: FolderOpen,
  label: Tag,
  light_mode: Sun,
  more_vert: EllipsisVertical,
  notes: StickyNote,
  open_in_new: ExternalLink,
  pause: Pause,
  play_arrow: Play,
  qr_code: QrCode,
  qr_code_2: QrCode,
  refresh: RefreshCw,
  save: Save,
  search: Search,
  search_off: SearchX,
  sell: Tag,
  settings: Settings,
  visibility_off: EyeOff,
  zoom_out_map: Expand,
  // The files page's own names, beyond the brief's table:
  file_open: File, // this Lucide version has no FileOpen; File is the document glyph
  folder_zip: FolderArchive,
  image: Image,
  insert_drive_file: File,
};

export function MaterialIcon(props: MaterialIconProps) {
  // `fontSize` is the size the call sites set; TextStyle widens it to em/%
  // strings, which <Icon>'s point size does not take — a number or the default.
  const fontSize = props.style?.fontSize;
  return (
    <Icon
      icon={DRAWN[props.name] ?? CircleQuestionMark}
      size={typeof fontSize === "number" ? fontSize : 24}
      class={props.class}
    />
  );
}