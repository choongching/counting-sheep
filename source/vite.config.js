// Note: Rollup's default tree-shaking folds card.state checks to constants and empties the
// card handlers (seen with Vite 6). The "safest" preset keeps them. Keep this setting.
export default { base: './', build: { outDir: 'dist', assetsInlineLimit: 100000000, modulePreload: false, rollupOptions: { treeshake: 'safest' } } };
