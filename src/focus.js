// Chrome puts the cursor in the address bar on every new tab and ignores autofocus.
// Reloading the page once, with a query string, moves focus to the page so that the
// search box can take it. Runs before anything else loads. Delete this script tag
// from newtab.html if you would rather keep focus in the address bar.
if (location.search !== '?f=1') {
  window.stop();
  location.search = '?f=1';
}
