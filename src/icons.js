const icons = {
  camera:
    '<path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
  pin: '<path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  rain: '<path d="M6 15a4 4 0 1 1 0-8 6 6 0 0 1 11.7 1A3.5 3.5 0 0 1 18 15M9 14l-1 3m6-3-2 6m6-3-1 3M6 20l-.5 1.4"/>',
  sun: '<circle cx="12" cy="12" r="4.7" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6m12.8 12.8L20 20M4 20l1.6-1.6M18.4 5.6 20 4"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  off: '<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5"/>',
  on: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q5 6 0 12"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  run: '<circle cx="14" cy="4" r="2"/><path d="m4 10 4-3 5 2 3 3h5M12 9l-3 6 6 2v5M9 15l-3 4H2"/>',
  eye: '<path d="M1 12Q12-3 23 12 12 27 1 12Z"/><circle cx="12" cy="12" r="3"/>',
  bike: '<circle cx="5" cy="17" r="3.5"/><circle cx="19" cy="17" r="3.5"/><path d="M5 17h8l4-7 2 7M17 10l-2-5h-3M5 10h6"/>',
}
export const icon = (name) =>
  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
  icons[name] +
  '</svg>'
for (let el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
