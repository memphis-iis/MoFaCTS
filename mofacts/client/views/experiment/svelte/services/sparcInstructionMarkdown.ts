import { Marked, type TokenizerAndRendererExtension } from 'marked';
import katex from 'katex';
import { sanitizeSparcRichHtml } from './sparcRichHtml';

type MathExpression = { source: string; display: boolean };

/** Parse math before Markdown consumes backslash delimiters. Code tokens and raw
 * HTML are still owned by Marked; this is not a whole-document regex rewrite. */
function mathExtension(level: 'block' | 'inline', reserve: (math: MathExpression) => string): TokenizerAndRendererExtension {
  const name = `sparcMath${level}`;
  return {
    name, level,
    start(source) { return source.search(level === 'block' ? /(?:^|\n) {0,3}\\\[/ : /\\[([]/); },
    tokenizer(source) {
      if (this.lexer.state.inRawBlock) return;
      const opening = source.match(level === 'block' ? /^ {0,3}\\\[/ : /^\\[([]/);
      if (!opening) return;
      const display = opening[0].endsWith('[');
      const closing = display ? '\\]' : '\\)';
      const end = source.indexOf(closing, opening[0].length);
      if (end < 0) return;
      const raw = source.slice(0, end + closing.length);
      return { type: name, raw, text: source.slice(opening[0].length, end), display };
    },
    renderer(token) { return reserve({ source: token.text, display: token.display }); },
  };
}

function instructionSource(value: unknown) {
  const source = String(value ?? '');
  const envelope = source.trim().match(/^```(?:md|markdown)\s*\r?\n([\s\S]*?)\r?\n```$/i);
  return envelope ? envelope[1]! : source;
}

export function hasSparcInstructionTable(text: string): boolean {
  const markdown = new Marked({ extensions: [mathExtension('block', () => ''), mathExtension('inline', () => '')] });
  let found = false;
  markdown.walkTokens(markdown.lexer(instructionSource(text)), token => { if (token.type === 'table') found = true; });
  return found;
}

/** Generated instructional text is GFM. A whole-document md/markdown fence is
 * accepted as a Markdown envelope; ordinary code fences remain code blocks.
 * Render on read so saved conversations use the same presentation as new ones.
 */
export function renderSparcInstructionMarkdown(
  value: unknown,
  sanitize: (dirty: string, config: Record<string, unknown>) => string,
  mathErrorLabel: string,
): string {
  const expressions: MathExpression[] = [];
  // Per-render opaque text markers cannot be forged by authored HTML. Only text
  // nodes are replaced, after the ordinary HTML sanitizer has finished.
  const marker = `SPARCMATH${crypto.randomUUID().replaceAll('-', '')}X`;
  const reserve = (math: MathExpression) => `${marker}${expressions.push(math) - 1}END`;
  const markdown = new Marked({ extensions: [mathExtension('block', reserve), mathExtension('inline', reserve)] });
  const html = markdown.parse(instructionSource(value), { async: false, gfm: true, breaks: true }) as string;
  const sanitized = sanitizeSparcRichHtml(html, (dirty, config) => sanitize(dirty, {
    ...config,
    // Figures have their own saved-asset renderer. Text cannot embed remote media
    // or interactive controls, including through raw HTML in older rich content.
    FORBID_TAGS: ['iframe', 'img', 'input', 'form', 'button', 'style', 'script'],
  }));
  if (!expressions.length) return sanitized;

  const template = document.createElement('template');
  template.innerHTML = sanitized;
  const walker = document.createTreeWalker(template.content, 4 /* SHOW_TEXT */);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const matches = [...node.data.matchAll(new RegExp(`${marker}(\\d+)END`, 'g'))];
    if (!matches.length) continue;
    const fragment = document.createDocumentFragment();
    let offset = 0;
    for (const match of matches) {
      fragment.append(node.data.slice(offset, match.index));
      const math = expressions[Number(match[1])]!;
      const rendered = document.createElement('span');
      try {
        const output = katex.renderToString(math.source, {
          displayMode: math.display, output: 'htmlAndMathml', throwOnError: true,
          trust: false, strict: 'error', maxExpand: 1000, maxSize: 20, macros: {},
        });
        // Only KaTeX-produced markup receives MathML/SVG/layout permissions.
        // Model-supplied HTML never passes through this broader policy.
        rendered.innerHTML = sanitize(output, {
          USE_PROFILES: { html: true, mathMl: true, svg: true },
          FORBID_TAGS: ['a', 'img', 'iframe', 'input', 'form', 'button', 'style', 'script', 'foreignObject', 'annotation-xml'],
          FORBID_ATTR: ['href', 'xlink:href', 'src'],
        });
      } catch (error) {
        if (!(error instanceof katex.ParseError)) throw error;
        // Explicit local rendering failure: preserve the source as escaped text,
        // without crashing the conversation or silently rewriting the formula.
        rendered.className = 'sparc-math-error';
        rendered.append(`${mathErrorLabel}: `);
        const code = document.createElement('code');
        code.textContent = math.source;
        rendered.append(code);
      }
      fragment.append(rendered);
      offset = match.index + match[0].length;
    }
    fragment.append(node.data.slice(offset));
    node.replaceWith(fragment);
  }
  return template.innerHTML;
}
