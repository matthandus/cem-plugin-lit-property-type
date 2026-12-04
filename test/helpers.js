import { create, ts } from '@custom-elements-manifest/analyzer';
// The analyzer has no exports map, so its Lit support can be loaded the way its
// CLI loads it for --litelement, and run in the same order: Lit, then plugins.
import { litPlugin } from '@custom-elements-manifest/analyzer/src/features/framework-plugins/lit/lit.js';
import { litPropertyTypePlugin } from '../index.js';

/**
 * Analyzes source files the way `cem analyze --litelement` does, with this
 * plugin in the config. Pass `{ plugin: false }` to see the analyzer alone.
 */
export function analyze(files, { plugin = true } = {}) {
  const modules = Object.entries(typeof files === 'string' ? { 'src/my-element.ts': files } : files).map(
    ([path, source]) => ts.createSourceFile(path, source, ts.ScriptTarget.ES2015, true)
  );
  const plugins = [...litPlugin(), ...(plugin ? [litPropertyTypePlugin()] : [])];
  return create({ modules, plugins });
}

export function declaration(manifest, name, path = 'src/my-element.ts') {
  return manifest.modules.find(module => module.path === path).declarations.find(item => item.name === name);
}

export const member = (declaration, name) => declaration.members?.find(item => item.name === name);

export const attribute = (declaration, name) => declaration.attributes?.find(item => item.name === name);

export const element = body => `
import { LitElement } from 'lit';
import { property, state } from 'lit/decorators.js';

export class MyElement extends LitElement {
${body}
}

customElements.define('my-element', MyElement);
`;
