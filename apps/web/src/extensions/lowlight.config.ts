import plaintext from 'highlight.js/lib/languages/plaintext';
import { common, createLowlight } from 'lowlight';

export const lowlight = createLowlight(common);

lowlight.register('plaintext', plaintext);
