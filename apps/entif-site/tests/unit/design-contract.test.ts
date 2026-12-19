import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ts from 'typescript';
const root = process.cwd() + '/';
const copyMatchers = new Set([
  'toHaveText',
  'toContainText',
  'toHaveTextContent',
  'toHaveAccessibleName',
  'toHaveAccessibleDescription',
  'toHaveTitle',
]);
const textReaders = new Set(['innerText', 'textContent', 'allTextContents']);
const equalityMatchers = new Set(['toBe', 'toEqual', 'toContain', 'toMatch']);
const copyAttributes = new Set([
  'aria-label',
  'aria-description',
  'alt',
  'title',
  'placeholder',
]);

function copyViolations(path: string, source: string): string[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const failures: string[] = [];
  const lines = source.split(/\r?\n/);
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression)
    ) {
      const matcher = node.expression.name.text;
      const [name, value] = node.arguments;
      const attribute =
        matcher === 'toHaveAttribute' &&
        name &&
        ts.isStringLiteralLike(name) &&
        copyAttributes.has(name.text);
      const expected = attribute ? value : name;
      // Catch the equivalent direct text-read assertion without rejecting comparisons between rendered values.
      let directRead = false;
      if (
        equalityMatchers.has(matcher) &&
        name &&
        (ts.isStringLiteralLike(name) || ts.isRegularExpressionLiteral(name))
      ) {
        let receiver = node.expression.expression;
        if (
          ts.isPropertyAccessExpression(receiver) &&
          receiver.name.text === 'not'
        )
          receiver = receiver.expression;
        if (
          ts.isCallExpression(receiver) &&
          ts.isIdentifier(receiver.expression) &&
          receiver.expression.text === 'expect'
        ) {
          let actual = receiver.arguments[0];
          if (actual && ts.isAwaitExpression(actual))
            actual = actual.expression;
          directRead = Boolean(
            actual &&
              ts.isCallExpression(actual) &&
              ts.isPropertyAccessExpression(actual.expression) &&
              textReaders.has(actual.expression.name.text)
          );
        }
      }
      if (
        (copyMatchers.has(matcher) || attribute || directRead) &&
        expected &&
        expected.getText(file) !== '/\\S/' &&
        !(
          attribute &&
          ts.isStringLiteralLike(name) &&
          name.text === 'alt' &&
          ts.isStringLiteralLike(expected) &&
          expected.text === ''
        )
      ) {
        let statement: ts.Node = node;
        while (statement.parent && !ts.isStatement(statement))
          statement = statement.parent;
        const line = file.getLineAndCharacterOfPosition(
          statement.getStart(file)
        ).line;
        const preceding = lines[line - 1] ?? '';
        if (
          !/^\s*\/\/ copy-contract: (?:source-fidelity|format-contract) - \S/.test(
            preceding
          )
        ) {
          failures.push(
            `${path}:${
              line + 1
            }: ${matcher} couples behavior to copy; assert stable state or document a source/format contract`
          );
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return failures;
}

describe('publication and design contract', () => {
  it('provides the requested navigation and publication sections', () => {
    for (const path of [
      'content/ui/en.md',
      'src/pages/research/index.astro',
      'src/pages/articles/index.astro',
      'src/pages/about/index.astro',
      'Design.MD',
    ]) {
      expect(existsSync(root + path), path).toBe(true);
    }
  });
  it('caches builds with deployment URL and base in their inputs', () => {
    const project = JSON.parse(readFileSync(root + 'project.json', 'utf8'));
    expect(project.targets.build.cache).toBe(true);
    expect(project.targets.build.inputs).toContainEqual({
      env: 'ENTIF_SITE_URL',
    });
    expect(project.targets.build.inputs).toContainEqual({
      env: 'ENTIF_SITE_BASE',
    });
  });

  it('uses only stable test ids to locate project-owned UI in tests', () => {
    const forbidden = [
      new RegExp('\\.locator\\('),
      new RegExp(['query', 'Selector(?:All)?\\('].join('')),
      new RegExp(['getElement', 'ById\\('].join('')),
      new RegExp('\\.nth\\('),
      new RegExp('\\.first\\(\\)'),
      new RegExp(
        ['\\.getBy', '(?:Text|Role|Label|Title|Placeholder|AltText)\\('].join(
          ''
        )
      ),
    ];
    const failures = readdirSync(root + 'tests', { recursive: true })
      .filter(
        (path): path is string =>
          typeof path === 'string' && /\.(?:ts|tsx)$/.test(path)
      )
      .flatMap((path) => {
        const source = readFileSync(root + 'tests/' + path, 'utf8');
        return forbidden
          .filter((pattern) => pattern.test(source))
          .map((pattern) => `${path}: ${pattern.source}`);
      });

    expect(failures).toEqual([]);
  });

  it('rejects copy-dependent assertions outside explicit source or format contracts', () => {
    const failures = readdirSync(root + 'tests', { recursive: true })
      .filter(
        (path): path is string =>
          typeof path === 'string' && /\.(?:ts|tsx)$/.test(path)
      )
      .flatMap((path) =>
        copyViolations(path, readFileSync(root + 'tests/' + path, 'utf8'))
      );
    expect(failures).toEqual([]);
  });

  it('distinguishes copy assertions from nonempty names and documented fidelity checks', () => {
    const source = [
      "await expect(heading).toHaveText('Welcome');",
      'await expect(button).not.toContainText(label);',
      'await expect(button).toHaveAccessibleName(/Read more/i);',
      "await expect(button).toHaveAttribute('aria-label', 'Explore');",
      "expect(await heading.innerText()).toBe('Welcome');",
      'await expect(button).toHaveAccessibleName(/\\S/);',
      "await expect(image).toHaveAttribute('alt', '');",
      "await expect(button).toHaveAttribute('aria-pressed', 'true');",
      '// copy-contract: source-fidelity - preserve the cited source title',
      "await expect(source).toContainText('Recorded title');",
    ].join('\n');
    expect(
      copyViolations('sample.ts', source).map(
        (failure) => failure.split(':')[1]
      )
    ).toEqual(['1', '2', '3', '4', '5']);
  });
});
