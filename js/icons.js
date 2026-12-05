/* AIGAMERIA icon sprite. 24px grid, stroke icons; style via .ic in system.css */
(function () {
  var sprite =
    '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    '<symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></symbol>' +
    '<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>' +
    '<symbol id="i-social" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c0-3.4 2.7-5.2 6-5.2s6 1.8 6 5.2"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6"/><path d="M17.5 14.6c2.2.4 3.6 1.9 3.6 4.4"/></symbol>' +
    '<symbol id="i-coach" viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.8" y="13" width="4.4" height="6.4" rx="1.8"/><rect x="16.8" y="13" width="4.4" height="6.4" rx="1.8"/><path d="M19 19.4c0 1.4-1.4 2-3.6 2H13"/><path d="M10 8.5l2 2 2-2"/></symbol>' +
    '<symbol id="i-arena" viewBox="0 0 24 24"><path d="M8 3.5h8v5.2a4 4 0 0 1-8 0V3.5z"/><path d="M8 5.5H4.8v1.2A3.2 3.2 0 0 0 8 9.9"/><path d="M16 5.5h3.2v1.2A3.2 3.2 0 0 1 16 9.9"/><path d="M12 12.7v4"/><path d="M8.5 20.5h7"/><path d="M9.8 16.7h4.4v3.8"/></symbol>' +
    '<symbol id="i-home" viewBox="0 0 24 24"><path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4l8-4.6z"/><path d="M8.6 15l3.4-7 3.4 7"/><path d="M9.9 12.8h4.2"/></symbol>' +
    '<symbol id="i-chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></symbol>' +
    '</defs></svg>';
  if (document.body) document.body.insertAdjacentHTML('afterbegin', sprite);
  else document.addEventListener('DOMContentLoaded', function () { document.body.insertAdjacentHTML('afterbegin', sprite); });
})();
