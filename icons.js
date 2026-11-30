const paths = {
  orbit:
    '<g transform="rotate(-28 12 12)"><circle cx="12" cy="12" r="6.8"/><path d="M5.5 9.5C-.5 10 1 14 11 14.4c10 .3 14-3.7 7.6-4.8"/></g><path d="m20 2 .5 1.5L22 4l-1.5.5L20 6l-.5-1.5L18 4l1.5-.5z"/>',
  book: '<path d="M5 4.5h13.5v16H6.3A2.3 2.3 0 0 1 4 18.2V6a1.5 1.5 0 0 1 1-1.5Z"/><path d="M4 17.3c.5-.5 1.3-.8 2.3-.8h12.2M8 4.5v12M11 8h4"/>',
  launch:
    '<path d="M13 6c3-3 7-3 7-3s.1 4.4-2.8 7.4l-5.7 5.8-4-4L13 6Z"/><circle cx="15.5" cy="7.7" r="1.3"/><path d="m8.8 10.6-3.4.4L3 14.1h4.5m5.4.6-.2 3.7-3.5 2.5.3-5.4M6.5 16.6c-1.7.2-2.7 1.5-3.1 3.6"/>',
  left: '<path d="m11 6-6 6 6 6M5 12h14"/>',
  right: '<path d="m13 6 6 6-6 6M19 12H5"/>',
  save: '<path d="M5 3h12l4 4v13H3V3h2Z"/><path d="M7 3v6h9V3M7 20v-7h10v7"/>',
};
export function icon(name) {
  return (
    '<svg class="s-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    paths[name] +
    '</svg>'
  );
}
