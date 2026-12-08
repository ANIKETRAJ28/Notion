import StarterKit from '@tiptap/starter-kit';

import { BlockContainer } from './block-container.extension';
import { BlockControlsExtension } from './block-controls.extension';
import { BlockGroup } from './block-group.extension';
import { BlockKeyboard } from './block-keyboard.extension';
import { BulletListItem } from './bullet-list-item.extension';
import { Callout } from './callout.extension';
import { BlockCode } from './code-block.extension';
import { Divider } from './divider.extension';
import { Document } from './document.extension';
import { BlockHeading } from './heading.extension';
import { BlockImage } from './image.extension';
import { NumberedListItem } from './numbered-list-item.extension';
import { BlockParagraph } from './paragraph.extension';
import { Quote } from './quote.extension';
import { SlashCommand } from './slash-command.extension';
import { TodoListItem } from './todo-list-item.extension';
import { BlockUniqueID } from './unique-id.extension';

export const editorExtensions = [
  StarterKit.configure({
    document: false,
    paragraph: false,
    heading: false,

    bulletList: false,
    orderedList: false,
    listItem: false,
    listKeymap: false,

    blockquote: false,
    codeBlock: false,
    horizontalRule: false,
    trailingNode: false,
  }),

  Document,
  BlockGroup,
  BlockContainer,

  BlockParagraph,
  BlockHeading,
  BulletListItem,
  NumberedListItem,
  TodoListItem,
  Quote,
  BlockCode,
  Divider,
  Callout,
  BlockImage,

  SlashCommand,
  BlockKeyboard,
  BlockUniqueID,
  BlockControlsExtension,
];
