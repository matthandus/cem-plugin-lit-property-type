import type { Plugin } from '@custom-elements-manifest/analyzer';

/**
 * Fills a missing `type` from Lit's `@property({ type })` option, on the member
 * and on the attribute made from it. Use it with the analyzer's Lit support
 * (`--litelement`), which it runs after.
 */
export declare function litPropertyTypePlugin(): Plugin;

export default litPropertyTypePlugin;
