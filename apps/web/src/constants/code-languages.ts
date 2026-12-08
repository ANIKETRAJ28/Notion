import { lowlight } from '../extensions/lowlight.config';

const LANGUAGE_LABELS: Record<string, string> = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  java: 'Java',
  cpp: 'C++',
  c: 'C',
  csharp: 'C#',
  css: 'CSS',
  xml: 'HTML / XML',
  json: 'JSON',
  sql: 'SQL',
  bash: 'Bash',
  shell: 'Shell',
  go: 'Go',
  rust: 'Rust',
  ruby: 'Ruby',
  php: 'PHP',
  markdown: 'Markdown',
  yaml: 'YAML',
  plaintext: 'Plain text',
};

export const CODE_LANGUAGES = lowlight
  .listLanguages()
  .filter((language) => language !== 'plaintext')
  .map((language) => ({
    value: language,
    label: LANGUAGE_LABELS[language] ?? language.charAt(0).toUpperCase() + language.slice(1),
  }))
  .sort((a, b) => a.label.localeCompare(b.label));
