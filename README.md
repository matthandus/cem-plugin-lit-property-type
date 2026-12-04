# cem-plugin-lit-property-type

A [Custom Elements Manifest Analyzer](https://custom-elements-manifest.open-wc.org/analyzer/getting-started/) plugin for [Lit](https://lit.dev/). It fills a missing `type` from the `@property({ type })` decorator option, on both the member and its attribute.

## Why

The analyzer's Lit support (`--litelement`) reads `attribute` and `reflect` from a `@property()` decorator, but not `type`. It does read `type` from `static properties` ([open-wc/custom-elements-manifest#178](https://github.com/open-wc/custom-elements-manifest/pull/178)), just not from the decorator. When the source doesn't spell out a type some other way, the property reaches the manifest with none:

```ts
@property({ type: Number }) duration = Infinity;
```

```json
{ "kind": "field", "name": "duration", "default": "Infinity", "attribute": "duration" }
```

Tools that read the manifest, such as IDE integrations, documentation and component generators, then can't tell that `duration` is a number. With this plugin, the member and its attribute both get `"type": { "text": "number" }`.

## Install

```sh
npm install --save-dev cem-plugin-lit-property-type
```

## Usage

Add it to `custom-elements-manifest.config.js`, and keep the analyzer's Lit support on, since this plugin fills in what it leaves out:

```js
import { litPropertyTypePlugin } from 'cem-plugin-lit-property-type';

export default {
  litelement: true,
  plugins: [litPropertyTypePlugin()]
};
```

`litelement: true` in the config does the same as `cem analyze --litelement` on the command line.

## What it does

For each `@property()` with a `type` option that's one of Lit's built-in types, it sets the type on the member and on the attribute made from it, when the analyzer didn't find one:

| Option | Manifest type |
| --- | --- |
| `type: String` | `string` |
| `type: Number` | `number` |
| `type: Boolean` | `boolean` |
| `type: Array` | `array` |
| `type: Object` | `object` |

These are the lowercase names the analyzer itself writes for `static properties`.

- **It never replaces a type.** A type from a TypeScript annotation (`size: 'small' | 'large'`), a JSDoc `@type`, or an initializer the analyzer recognizes (`count = 0`) is kept as is. If the analyzer ever reads the decorator's `type` itself, this plugin has nothing left to do.
- **It finds the attribute by its field,** so a renamed attribute (`attribute: 'max-items'`) gets the type too. A property with `attribute: false` has no attribute, and only the member gets the type.
- **It skips other types.** A `type` Lit has no built-in converter for, such as `Date` or your own class, means the property needs a custom `converter`, so the option says little about the attribute's type. Options passed through a variable (`@property(options)`) are skipped as well.
- **It follows the analyzer's Lit support.** Like it, it recognizes the decorator by the name `property`, so an aliased import (`property as prop`) is skipped by both, and a member the analyzer leaves out, such as one marked `@internal`, stays out. It handles classes and mixins, and a subclass inherits the filled types.

## Compatibility

- `@custom-elements-manifest/analyzer` 0.10 and 0.11, with its Lit support on. It's tested against both.
- Node.js 22 and later. It's tested on 22, 24 and 26.

## License

MIT, see [LICENSE.md](LICENSE.md).
