// Chrome reads manifest.json, with the list of sites the extension may use, only when the extension
// is loaded. The other files are read for every tab. After an update to the files of an unpacked
// extension the two disagree, so offer a reload.
import { h } from '../lib/dom.js';

export async function offerReload() {
  const saved = await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json();
  if (saved.version === chrome.runtime.getManifest().version) return;
  document.querySelector('.masthead nav, .masthead .tabs')?.after(
    h('button', { class: 'go reload', type: 'button', title: 'New sites and fixes start working after this. Open a new tab afterwards.', onclick: () => chrome.runtime.reload() }, 'Update ready: reload'));
}
