import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, attribute, declaration, element, member } from './helpers.js';

test('the analyzer alone leaves these types out', () => {
  const manifest = analyze(element('  @property({ type: Number }) duration = Infinity;'), { plugin: false });
  const el = declaration(manifest, 'MyElement');
  assert.equal(member(el, 'duration').type, undefined);
  assert.equal(attribute(el, 'duration').type, undefined);
});

test('fills the member and its attribute from each built-in type', () => {
  const manifest = analyze(
    element(`
  @property({ type: String }) label;
  @property({ type: Number }) duration = Infinity;
  @property({ type: Boolean }) open;
  @property({ type: Array }) items;
  @property({ type: Object }) data;`)
  );
  const el = declaration(manifest, 'MyElement');
  const expected = { label: 'string', duration: 'number', open: 'boolean', items: 'array', data: 'object' };

  for (const [name, text] of Object.entries(expected)) {
    assert.deepEqual(member(el, name).type, { text }, `member ${name}`);
    assert.deepEqual(attribute(el, name).type, { text }, `attribute ${name}`);
  }
});

test('finds the attribute by field name when it is renamed', () => {
  const manifest = analyze(element(`  @property({ type: Number, attribute: 'max-items', reflect: true }) maxItems;`));
  const el = declaration(manifest, 'MyElement');
  assert.deepEqual(member(el, 'maxItems').type, { text: 'number' });
  assert.deepEqual(attribute(el, 'max-items').type, { text: 'number' });
});

test('fills the member of a property with no attribute', () => {
  const manifest = analyze(element('  @property({ type: Object, attribute: false }) data;'));
  const el = declaration(manifest, 'MyElement');
  assert.deepEqual(member(el, 'data').type, { text: 'object' });
  assert.equal(attribute(el, 'data'), undefined);
});

test('never replaces a type the analyzer found', () => {
  const manifest = analyze(
    element(`
  @property({ type: Number }) count = 0;
  @property({ type: String }) size: 'small' | 'large' = 'small';
  /** @type {1 | 2 | 3} */
  @property({ type: Number }) level;
  @property({ type: String }) mismatched: number;`)
  );
  const el = declaration(manifest, 'MyElement');
  const expected = { count: 'number', size: "'small' | 'large'", level: '1 | 2 | 3', mismatched: 'number' };

  for (const [name, text] of Object.entries(expected)) {
    assert.deepEqual(member(el, name).type, { text }, `member ${name}`);
    assert.deepEqual(attribute(el, name).type, { text }, `attribute ${name}`);
  }
});

test('skips types Lit has no built-in converter for, and options it cannot read', () => {
  const manifest = analyze(
    element(`
  @property({ type: Date }) when;
  @property({ type: SomeNamespace.Number }) qualified;
  @property({ type: customType }) custom;
  @property({ attribute: 'no-type' }) noType;
  @property() bare;
  @property(options) indirect;`)
  );
  const el = declaration(manifest, 'MyElement');

  for (const name of ['when', 'qualified', 'custom', 'noType', 'bare', 'indirect']) {
    assert.equal(member(el, name).type, undefined, `member ${name}`);
  }
});

test('accepts a quoted option key', () => {
  const manifest = analyze(element(`  @property({ 'type': Number }) quoted;`));
  assert.deepEqual(member(declaration(manifest, 'MyElement'), 'quoted').type, { text: 'number' });
});

test('leaves @state and an aliased decorator alone, as the Lit support does', () => {
  const manifest = analyze(`
import { LitElement } from 'lit';
import { property as prop, state } from 'lit/decorators.js';

export class MyElement extends LitElement {
  @state({ type: Number }) internal;
  @prop({ type: Number }) aliased;
}
`);
  const el = declaration(manifest, 'MyElement');
  assert.equal(member(el, 'internal').type, undefined);
  assert.equal(member(el, 'aliased').type, undefined);
});

test('leaves out a member the analyzer left out', () => {
  const manifest = analyze(
    element(`
  /** @internal */
  @property({ type: Number }) hidden;`)
  );
  const el = declaration(manifest, 'MyElement');
  assert.equal(member(el, 'hidden'), undefined);
  assert.equal(attribute(el, 'hidden'), undefined);
});

test('fills a mixin, written as a variable or a function', () => {
  const manifest = analyze(`
import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';

export const SizedMixin = superClass =>
  class extends superClass {
    @property({ type: Number }) size;
  };

export function OpenableMixin(superClass) {
  return class extends superClass {
    @property({ type: Boolean }) open;
  };
}
`);
  const sized = declaration(manifest, 'SizedMixin');
  assert.deepEqual(member(sized, 'size').type, { text: 'number' });
  assert.deepEqual(attribute(sized, 'size').type, { text: 'number' });

  const openable = declaration(manifest, 'OpenableMixin');
  assert.deepEqual(member(openable, 'open').type, { text: 'boolean' });
  assert.deepEqual(attribute(openable, 'open').type, { text: 'boolean' });
});

test('a subclass inherits the filled types', () => {
  const manifest = analyze({
    'src/base.ts': `
import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';

export class Base extends LitElement {
  @property({ type: Number }) duration = Infinity;
}
`,
    'src/my-element.ts': `
import { Base } from './base.js';

export class MyElement extends Base {}

customElements.define('my-element', MyElement);
`
  });
  const el = declaration(manifest, 'MyElement');
  assert.deepEqual(member(el, 'duration').type, { text: 'number' });
  assert.deepEqual(attribute(el, 'duration').type, { text: 'number' });
});
