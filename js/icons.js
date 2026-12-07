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
    '<symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5L8 5.5z"/></symbol>' +
    '<symbol id="i-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></symbol>' +
    '<symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13 2.8L5 13.5h6l-1 7.7 8-10.7h-6l1-7.7z"/></symbol>' +
    '<symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5z"/></symbol>' +
    '<symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>' +
    '<symbol id="i-check" viewBox="0 0 24 24"><path d="M4.5 12.5l5 5 10-10"/></symbol>' +
    '<symbol id="i-chat" viewBox="0 0 24 24"><path d="M4 5.5h16v10.5H9.5L4 20V5.5z"/><path d="M8 10h8M8 13h5"/></symbol>' +
    '<symbol id="i-share" viewBox="0 0 24 24"><circle cx="17.5" cy="5.8" r="2.6"/><circle cx="6.2" cy="12" r="2.6"/><circle cx="17.5" cy="18.2" r="2.6"/><path d="M8.5 10.8l6.6-3.6M8.5 13.2l6.6 3.6"/></symbol>' +
    '<symbol id="i-up" viewBox="0 0 24 24"><path d="M12 19.5v-15M5.5 10.5L12 4l6.5 6.5"/></symbol>' +
    '<symbol id="i-down" viewBox="0 0 24 24"><path d="M12 4.5v15M5.5 13.5L12 20l6.5-6.5"/></symbol>' +
    '<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>' +
    '<symbol id="i-sound" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4V9.5z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.8a7.5 7.5 0 0 1 0 10.4"/></symbol>' +
    '<symbol id="i-wifi" viewBox="0 0 24 24"><path d="M3.5 9.2a13 13 0 0 1 17 0"/><path d="M6.5 12.6a8.6 8.6 0 0 1 11 0"/><path d="M9.4 16a4.3 4.3 0 0 1 5.2 0"/><circle cx="12" cy="19" r="1.2"/></symbol>' +
    '<symbol id="i-mute" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4V9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></symbol>' +
    '<symbol id="i-compass" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/></symbol>' +
    '<symbol id="i-feed" viewBox="0 0 24 24"><path d="M4 5.5h16M4 11h16M4 16.5h10"/></symbol>' +
    '<symbol id="i-bell" viewBox="0 0 24 24"><path d="M6.5 10a5.5 5.5 0 0 1 11 0v4l1.5 3h-14l1.5-3v-4z"/><path d="M10 20.2a2 2 0 0 0 4 0"/></symbol>' +
    '<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></symbol>' +
    '</defs></svg>';
  if (document.body) document.body.insertAdjacentHTML('afterbegin', sprite);
  else document.addEventListener('DOMContentLoaded', function () { document.body.insertAdjacentHTML('afterbegin', sprite); });
})();
