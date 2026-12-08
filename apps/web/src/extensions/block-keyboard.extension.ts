import { Extension } from '@tiptap/core';

import { backspaceBlock } from '../commands/backspace-block.command';
import { deleteAtomicBlock } from '../commands/delete-atomic-block.command';
import { enterBlock } from '../commands/enter-block.command';
import { exitCodeBlock } from '../commands/exit-code-block.command';
import { indentBlock } from '../commands/indent-block.command';
import { outdentBlock } from '../commands/outdent-block.command';
import { BLOCKKEYBOARD, CODEBLOCK } from '../constants/block-variable';

export const BlockKeyboard = Extension.create({
  name: BLOCKKEYBOARD,

  priority: 1000,

  addKeyboardShortcuts() {
    const handleWordBackspace = () => {
      const { state, view } = this.editor;
      return backspaceBlock(state, view.dispatch);
    };

    return {
      Enter: () => {
        const { state, view } = this.editor;
        return enterBlock(state, view.dispatch);
      },

      Backspace: () => {
        const { state, view } = this.editor;
        if (deleteAtomicBlock(state, view.dispatch)) {
          return true;
        }
        return backspaceBlock(state, view.dispatch);
      },

      Delete: () => {
        const { state, view } = this.editor;
        return deleteAtomicBlock(state, view.dispatch);
      },

      'Ctrl-Backspace': handleWordBackspace,

      'Alt-Backspace': handleWordBackspace,

      Tab: () => {
        if (this.editor.isActive(CODEBLOCK)) {
          return false;
        }
        const { state, view } = this.editor;
        indentBlock(state, view.dispatch);
        return true;
      },

      'Shift-Tab': () => {
        if (this.editor.isActive(CODEBLOCK)) {
          return false;
        }
        const { state, view } = this.editor;
        outdentBlock(state, view.dispatch);
        return true;
      },

      'Shift-Enter': () => {
        const { state, view } = this.editor;
        if (!this.editor.isActive(CODEBLOCK)) {
          return false;
        }
        return enterBlock(state, view.dispatch);
      },

      'Mod-Enter': () => {
        const { state, view } = this.editor;
        return exitCodeBlock(state, view.dispatch);
      },

      // 'Mod-Alt-1': () => {
      //   const { state, view } = this.editor;

      //   return transformBlock({
      //     type: HEADING,
      //     attrs: { level: 1 },
      //   })(state, view.dispatch);
      // },

      // 'Mod-Alt-0': () => {
      //   const { state, view } = this.editor;

      //   return transformBlock({
      //     type: PARAGRAPH,
      //   })(state, view.dispatch);
      // },

      // 'Mod-Alt-2': () => {
      //   const { state, view } = this.editor;

      //   return transformBlock({
      //     type: CALLOUT,
      //   })(state, view.dispatch);
      // },

      // 'Mod-Alt-3': () => {
      //   const { state, view } = this.editor;

      //   return transformBlock({
      //     type: CODEBLOCK,
      //   })(state, view.dispatch);
      // },

      // 'Mod-Alt-4': () => {
      //   const { state, view } = this.editor;

      //   return transformBlock({
      //     type: DIVIDER,
      //   })(state, view.dispatch);
      // },

      // 'Mod-Alt-5': () => {
      //   const { state, view } = this.editor;

      //   return transformBlock({
      //     type: IMAGE,
      //   })(state, view.dispatch);
      // },
    };
  },
});
