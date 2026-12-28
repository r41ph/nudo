import { markdownToHast, type HastNode } from 'satteri';

export function parseMarkdown(source: string): HastNode[] {
  const root = markdownToHast(source);
  if (root.type !== 'root') throw new Error('Expected a Markdown document');
  return root.children as HastNode[];
}

export function textOf(node: HastNode): string {
  if (node.type === 'text') return node.value;
  if (!('children' in node)) return '';
  return (node.children as HastNode[]).map(textOf).join('');
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
