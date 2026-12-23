// `npm run build` on a fresh checkout used to end in a Rollup "Could not
// resolve ../dist/geometry/constrain_geometry.js" error, because the
// generated geometry assets come from `npm run build:extensions`. The site
// build now stops at the start and names that step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GEOMETRY_ASSETS, WASM_BINDGEN_VERSION, geometryAssets, missingGeometryAssets, missingGeometryMessage } from '../tooling/geometry-assets.mjs';
import siteConfig from '../tooling/site.config.mjs';

const tempRoot = async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'constrain-preflight-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return { dir, url: pathToFileURL(dir + '/') };
};
const start = (plugin) => plugin.buildStart.call({ error: (message) => { throw new Error(message); } });

test('a checkout without the generated geometry assets fails the site build with the missing step named', async (t) => {
  const { url } = await tempRoot(t);
  assert.deepEqual(missingGeometryAssets(url), GEOMETRY_ASSETS);
  assert.throws(() => start(geometryAssets(url)), (error) => {
    assert.match(error.message, /npm run build:extensions/);
    assert.match(error.message, /dist\/geometry\/constrain_geometry\.js/);
    assert.match(error.message, /rustup target add wasm32-unknown-unknown/);
    assert.ok(error.message.includes(`cargo install wasm-bindgen-cli --version ${WASM_BINDGEN_VERSION} --locked`));
    return true;
  });
});

test('one missing file is enough, and it is the one named', async (t) => {
  const { dir, url } = await tempRoot(t);
  await mkdir(join(dir, 'dist/geometry'), { recursive: true });
  await writeFile(join(dir, GEOMETRY_ASSETS[0]), '');
  assert.deepEqual(missingGeometryAssets(url), [GEOMETRY_ASSETS[1]]);
  assert.ok(!missingGeometryMessage(missingGeometryAssets(url)).includes(`${GEOMETRY_ASSETS[0]},`));
  assert.throws(() => start(geometryAssets(url)), /constrain_geometry_bg\.wasm/);
});

test('with the assets present the build goes on', async (t) => {
  const { dir, url } = await tempRoot(t);
  await mkdir(join(dir, 'dist/geometry'), { recursive: true });
  for (const file of GEOMETRY_ASSETS) await writeFile(join(dir, file), '');
  assert.deepEqual(missingGeometryAssets(url), []);
  assert.doesNotThrow(() => start(geometryAssets(url)));
});

test('the check is part of the site build and applies to builds only (the dev server still starts)', () => {
  const plugin = siteConfig.plugins.find((entry) => entry.name === 'constrain-geometry-assets');
  assert.ok(plugin, 'tooling/site.config.mjs uses geometryAssets()');
  assert.equal(plugin.apply, 'build');
});

test('the wasm-bindgen CLI version named in messages is the crate version pinned in Cargo.toml, CI and the docs', async () => {
  const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  assert.ok((await read('extensions/rust/Cargo.toml')).includes(`wasm-bindgen = "=${WASM_BINDGEN_VERSION}"`));
  const install = `cargo install wasm-bindgen-cli --version ${WASM_BINDGEN_VERSION} --locked`;
  for (const file of ['.github/workflows/ci.yml', 'README.md', 'AGENTS.md']) assert.ok((await read(file)).includes(install), file);
});
