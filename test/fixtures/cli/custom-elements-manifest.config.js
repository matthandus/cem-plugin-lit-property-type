import { litPropertyTypePlugin } from '../../../index.js';

export default {
  globs: ['src/**/*.ts'],
  litelement: true,
  plugins: [litPropertyTypePlugin()]
};
