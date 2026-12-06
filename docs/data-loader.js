/* V2 startup: hydrate the existing DOM, then run ordered classic scripts. */
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const revision = 'refactor1';
  const status = document.getElementById('bb2-data-status');
  const en = window.BB2_LANG === 'en';
  const message = (fr, eng) => en ? eng : fr;
  // The manifest is always refreshed; immutable resource URLs use its hashes.
  // Concurrent requests for the same resource share one promise.
  const store = window.BB2Core.createDataStore(base);
  window.BB2_DATA = store;
  function domReady() {
    return document.readyState === 'loading'
      ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true}))
      : Promise.resolve();
  }
  function execute(original) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      for (const attr of original.attributes) script.setAttribute(attr.name, attr.value);
      if (original.hasAttribute('src')) {
        script.async = false;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Script unavailable: '+script.getAttribute('src')));
        document.body.append(script);
      } else {
        script.textContent = original.textContent;
        document.body.append(script);
        resolve();
      }
    });
  }
  async function boot() {
    if (location.protocol === 'file:') {
      throw new Error(message(
        'Ouvrez la documentation via HTTP : node tools/serve-local.mjs depuis le dépôt.',
        'Open the documentation via HTTP: node tools/serve-local.mjs from the repository.'
      ));
    }
    status.textContent = message('Chargement de la documentation…', 'Loading documentation…');
    const manifest = await store.load('data/manifest.json', 'json', {fresh:true});
    if (manifest.schema !== 1 || manifest.revision !== revision) throw new Error('Incompatible data manifest');
    const sections = Object.entries(manifest.sections);
    const [fragments, dex, zones, english] = await Promise.all([
      Promise.all(sections.map(async ([id, entry]) => [id, await store.entry(entry, 'text')])),
      store.entry(manifest.data.pokedex),
      store.entry(manifest.data.exploreZones),
      en ? store.entry(manifest.data.english) : Promise.resolve(null)
    ]);
    await domReady();
    for (const [id, html] of fragments) {
      const target = document.getElementById(id);
      if (!target || target.tagName !== 'MAIN') throw new Error('Missing section: '+id);
      target.innerHTML = html;
    }
    const dexNode = document.getElementById('dexdata');
    if (!dexNode || !Array.isArray(dex.mons) || !Array.isArray(zones)) throw new Error('Invalid catalogues');
    dexNode.textContent = JSON.stringify(dex);
    window.BB2_EXPLORE_ZONES = zones;
    if (english) window.BB2_EN = english;
    const template = document.getElementById('bb2-boot-scripts');
    const startup = Array.from(template.content.querySelectorAll('script'));
    template.remove();
    for (const script of startup) await execute(script);
    window.dispatchEvent(new Event('bb2:ready'));
    document.documentElement.dataset.bb2Ready = 'true';
    status.remove();
    return true;
  }
  window.BB2_DATA_READY = boot().catch(error => {
    console.error('[BB2 data loader]', error);
    status.setAttribute('role','alert');
    status.replaceChildren();
    const body = document.createElement('div');
    body.textContent = message('Impossible de charger la documentation. ', 'Unable to load the documentation. ') + error.message;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = message('Réessayer', 'Retry');
    button.style.cssText = 'display:block;margin:16px auto;padding:8px 16px;cursor:pointer';
    button.addEventListener('click', () => location.reload());
    body.append(button);
    status.append(body);
    document.documentElement.dataset.bb2Ready = 'error';
    return false;
  });
})();
