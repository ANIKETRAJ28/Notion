import type { JSONContent } from '@tiptap/core';

export type EditorDocument = JSONContent;

export type DocumentSaveStatus = 'saved' | 'unsaved' | 'saving' | 'error' | 'conflict';
