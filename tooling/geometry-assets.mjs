import { existsSync } from 'node:fs';
/** The wasm-bindgen CLI version `npm run build:extensions` needs. It must equal the `wasm-bindgen` crate pinned in extensions/rust/Cargo.toml. */
export const WASM_BINDGEN_VERSION = '0.2.126';
/** Generated files (not in git) that the geometry worker imports and the site build bundles. */
export const GEOMETRY_ASSETS = ['dist/geometry/constrain_geometry.js', 'dist/geometry/constrain_geometry_bg.wasm'];
const repoRoot = new URL('../', import.meta.url);
/** The geometry assets that do not exist under `root` (a directory URL). */
export const missingGeometryAssets = (root = repoRoot) => GEOMETRY_ASSETS.filter((file) => !existsSync(new URL(file, root)));
/** How to install what `npm run build:extensions` needs. */
export const toolchainHelp = `It needs stable Rust with the wasm32 target and the wasm-bindgen CLI ${WASM_BINDGEN_VERSION}:
  rustup target add wasm32-unknown-unknown
  cargo install wasm-bindgen-cli --version ${WASM_BINDGEN_VERSION} --locked`;
/** The message shown when the site build runs before the extensions are built. */
export const missingGeometryMessage = (missing) => `The geometry worker assets are missing: ${missing.join(', ')}.
They are generated, not checked in. Run \`npm run build:extensions\` first, then this command again.
${toolchainHelp}`;
/** Vite plugin: stop a production build at the start, with the missing step named, when the generated geometry assets are absent.
 * @example geometryAssets() // add to the site Vite plugins
 */
export const geometryAssets = (root = repoRoot) => ({
  name: 'constrain-geometry-assets',
  apply: 'build',
  buildStart() {
    const missing = missingGeometryAssets(root);
    if (missing.length) this.error(missingGeometryMessage(missing));
  },
});
