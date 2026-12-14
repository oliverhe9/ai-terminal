// Opens the terminal once after installing, so Chrome can ask right away whether to keep the new
// New Tab page, and whenever the toolbar button is pressed. It does nothing else.
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') chrome.tabs.create({ url: 'chrome://newtab/' }); });
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html') }));
