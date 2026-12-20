import { strict as assert } from 'node:assert';
import DOMPurify from 'dompurify';
import { hasSparcInstructionTable, renderSparcInstructionMarkdown } from './sparcInstructionMarkdown';

describe('SPARC instructional Markdown', () => {
  const render = (text: string) => renderSparcInstructionMarkdown(text, DOMPurify.sanitize.bind(DOMPurify), 'Unable to display this formula');
  const fragment = (text: string) => {
    const root = document.createElement('div');
    root.innerHTML = render(text);
    return root;
  };
  it('counts a table for modeled time only when the instructional renderer displays it', () => {
    const table = '| A | B |\n| --- | --- |\n| 1 | 2 |';
    for (const source of [table, '```md\n' + table + '\n```', '```text\n' + table + '\n```', 'A comparison | with a separator']) {
      assert.equal(hasSparcInstructionTable(source), Boolean(fragment(source).querySelector('table')));
    }
  });
  it('renders the saved confidence-interval explanation with visual math and accessible MathML', () => {
    const text = String.raw`The margin is \(2\times3=6\).

\[
\text{Margin of error}=\text{critical value}\times\text{standard error}
\]

The interval is \([50-6,\;50+6]=[44,\;56]\).`;
    for (const source of [text, JSON.parse(JSON.stringify(text))]) {
      const root = fragment(source);
      assert.equal(root.querySelectorAll('.katex').length, 3);
      assert.equal(root.querySelectorAll('.katex-display').length, 1);
      assert.equal(root.querySelectorAll('math').length, 3);
      assert.equal(root.querySelectorAll('.katex-html[aria-hidden="true"]').length, 3);
      assert.equal(root.querySelectorAll('.sparc-math-error').length, 0);
      assert.match(root.textContent!, /Margin of error/);
    }
  });
  it('renders the componentwise product from a reloaded SPARC explanation', () => {
    const equation = String.raw`(g\odot h)_i=g_i h_i`;
    const saved = JSON.stringify('value to the matching state component: \\(' + equation + '\\).');
    const root = fragment(JSON.parse(saved));
    assert.equal(root.querySelectorAll('.katex').length, 1);
    assert.match(root.querySelector('math')?.textContent ?? '', /\u2299/);
    assert.equal(root.querySelectorAll('math msub').length, 3);
    assert.match(root.textContent!, /matching state component/);
  });
  it('handles math in GFM tables, emphasis, lists and multiline display blocks', () => {
    const root = fragment(String.raw`| Quantity | Formula |
| --- | --- |
| Error | \(\frac{s}{\sqrt{n}}\) |

- **Estimate \(\hat\theta\)**

\[
\begin{aligned}
a &= b+c \\

d &= e-f
\end{aligned}
\]`);
    assert.equal(root.querySelectorAll('.katex').length, 3);
    assert.ok(root.querySelector('td .katex'));
    assert.ok(root.querySelector('li strong .katex'));
    assert.ok(root.querySelector('.katex-display'));
  });
  it('preserves code, raw HTML code, escaped delimiters and ordinary currency', () => {
    const root = fragment('`\\(x\\)`\n\n```tex\n\\[x\\]\n```\n\n<code>\\(x\\)</code>\n\n\\\\(not math) costs $5 and $10.');
    assert.equal(root.querySelectorAll('.katex').length, 0);
    assert.equal(root.querySelectorAll('code').length, 3);
    assert.match(root.textContent!, /costs \$5 and \$10/);
    assert.doesNotMatch(root.textContent!, /SPARCMATH/);
  });
  it('keeps authored HTML restrictions while sanitizing renderer-produced math separately', () => {
    const root = fragment(String.raw`<span style="position:fixed" class="katex" onclick="alert(1)">Unsafe style</span><math><mtext>forged</mtext></math>
\(\frac{1}{2}\)
\(\href{javascript:alert(1)}{click}\)
\(\includegraphics{https://example.com/track}\)
\(\htmlStyle{position:fixed}{x}\)`);
    assert.equal(root.querySelectorAll('img, a, script, iframe, [onclick], [src], [href]').length, 0);
    assert.equal(root.querySelectorAll('[style*="position:fixed"]').length, 0);
    assert.equal(root.querySelectorAll('math').length, root.querySelectorAll('.katex').length);
    assert.ok(root.querySelector('.katex [style]'));
  });
  it('reports invalid formulas locally as escaped text and preserves other content', () => {
    const root = fragment(String.raw`Before \(\notARealCommand{<img src=x onerror=alert(1)>}\) after \(x^2\).`);
    assert.match(root.querySelector('.sparc-math-error')!.textContent!, /Unable to display this formula/);
    assert.equal(root.querySelectorAll('img, [onerror]').length, 0);
    assert.equal(root.querySelectorAll('.katex').length, 1);
    assert.match(root.textContent!, /Before.*after/s);
  });
  it('bounds macro expansion and keeps macros isolated between expressions and renders', () => {
    assert.ok(fragment(String.raw`\(\def\loop{\loop}\loop\)`).querySelector('.sparc-math-error'));
    const root = fragment(String.raw`\(\gdef\privateMacro{X}\privateMacro\) then \(\privateMacro\)`);
    assert.equal(root.querySelectorAll('.katex').length, 1);
    assert.equal(root.querySelectorAll('.sparc-math-error').length, 1);
    assert.ok(fragment(String.raw`\(\privateMacro\)`).querySelector('.sparc-math-error'));
  });
  it('renders comparison tables and emphasis after saved text is reloaded', () => {
    const text = JSON.parse(JSON.stringify('| Feature | A | B |\n| --- | --- | --- |\n| **Isolation** | Partial | Complete |'));
    const html = render(text);
    assert.match(html, /<table>/);
    assert.match(html, /<th>Feature<\/th>/);
    assert.match(html, /<strong>Isolation<\/strong>/);
    assert.match(html, /<td>Partial<\/td>/);
  });
  it('accepts whole Markdown envelopes but preserves ordinary code fences', () => {
    assert.match(render('```md\n**Comparison**\n```'), /<strong>Comparison<\/strong>/);
    assert.match(render('```markdown\n| A | B |\n| --- | --- |\n| 1 | 2 |\n```'), /<table>/);
    assert.match(render('```js\nconst a = 1;\n```'), /<pre><code/);
  });
  it('sanitizes after parsing and blocks embedded media and executable HTML', () => {
    const html = render('[bad](javascript:alert%281%29)\n<img src="https://example.com/track" onerror="alert(1)"><script>alert(1)</script><iframe src="https://example.com"></iframe><b style="color:red" onclick="alert(1)">Safe</b>');
    assert.doesNotMatch(html, /javascript:|<img|<script|<iframe|style=|onclick=|onerror=/i);
    assert.match(html, /<b>Safe<\/b>/);
  });
  it('retains semantic HTML in older rich content and ordinary text', () => {
    assert.match(render('<table><tr><th>A</th></tr><tr><td>B</td></tr></table>'), /<th>A<\/th>/);
    assert.match(render('A < B and C > D'), /A &lt; B and C &gt; D/);
  });
  it('preserves saved table captions and header relationships in separate renderings', () => {
    const text = '<table><caption>Sample measurements</caption><thead><tr><th id="measure" scope="col">Measurement</th></tr></thead>'
      + '<tbody><tr><td headers="measure">12.5</td></tr></tbody></table>';
    const fragment = document.createElement('div');
    fragment.innerHTML = render(text) + render(text);
    const tables = Array.from(fragment.querySelectorAll('table'));
    assert.equal(tables.length, 2);
    for (const table of tables) {
      assert.equal(table.firstElementChild?.tagName, 'CAPTION');
      assert.equal(table.caption?.textContent, 'Sample measurements');
      const header = table.querySelector('th')!;
      assert.equal(header.scope, 'col');
      assert.equal(table.querySelector('td')!.headers, header.id);
    }
    assert.notEqual(tables[0]!.querySelector('th')!.id, tables[1]!.querySelector('th')!.id);
  });
});
