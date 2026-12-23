const icons={
  factory:'<path fill="#9acfc0" d="M5 11h18v13H5z"/><path fill="#ffdc95" d="m8 4 3 7h6l3-7z"/><path d="M9 24v-6h10v6M9 14h1m4 0h1M3 24h22"/>',
  timer:'<circle cx="14" cy="16" r="10" fill="#cde4d6"/><path d="M11 3h6m-3 0v3m7 2 2-2m-9 5v5l4 2"/>',
  sticks:'<path d="M4 25 19 3M10 25 25 5" stroke-width="2.8"/><path stroke="#e88b57" stroke-width="3" d="m15 9 4-6m2 7 4-5"/>',
  pot:'<path fill="#ef9a78" d="M5 13h18v4q0 7-6 7h-6q-6 0-6-7z"/><path d="M2 15h3m18 0h3M4 10h20M8 7Q6 5 9 3m5 4q-2-2 1-4m5 4q-2-2 1-4"/>',
  flame:'<path fill="#f68d58" d="M13 2q2 5-5 10L6 9C0 18 7 26 14 26S27 19 22 9l-3 4q1-7-6-11Z"/><path fill="#ffe598" d="M14 15q-9 9 0 11 8-1 0-11Z"/>',
  arm:'<path fill="#b9dbce" d="M6 22 4 11 14 4l8 5-3 4-5-3-4 4 3 8z"/><circle cx="7" cy="12" r="3" fill="white"/><circle cx="14" cy="7" r="3" fill="white"/><path d="M3 24h13m5-13v4m-3 4v-3l3-2 3 2v3"/>',
  bolt:'<path fill="#ffca60" d="M16 2 4 17h9l-1 9 12-15h-9Z"/>',
  balls:'<circle cx="14" cy="9" r="6" fill="#fff9dc"/><circle cx="8" cy="17" r="6" fill="#f8afaf"/><circle cx="20" cy="17" r="6" fill="#90c9b3"/><path d="M3 22q11 6 22 0"/>',
  leaf:'<path fill="#a7cd88" d="M6 21Q1 6 24 4q0 22-18 17Z"/><path d="m4 25 14-14m-7 7 1-5m-1 5 5-1"/>',
  shop:'<path fill="#ffebb7" d="M5 12v12h18V12M11 24v-7h6v7"/><path fill="#ec8865" d="M5 4h18l3 8q-3 5-6 0-3 5-6 0-3 5-6 0-3 5-6 0Z"/>',
  coin:'<circle cx="14" cy="14" r="12" fill="#ffca5f" stroke="#cc8428"/><circle cx="14" cy="14" r="9" stroke="#ffea96"/><path stroke="#a66520" d="M17 10h-4q-4 2 0 4h2q4 2 0 4h-4m3-10v12"/>',
  chart:'<path d="M4 23h21M6 18v-4m7 4V9m7 9V4" stroke-width="3"/>',
  clock:'<circle cx="14" cy="14" r="10.5"/><path d="M14 8v6l4 2"/>',
  gear:'<path d="m11 3 6 0 1 3 3 1 3 4-2 3 2 3-3 5-4-1-1 4h-5l-1-4-4 1-3-5 2-3-2-3 3-5 4 1Z"/><circle cx="13.5" cy="14" r="4"/>',
  reset:'<path d="M6 10a9 9 0 1 1 0 9M6 4v7h7"/><circle cx="14" cy="14" r="2"/>',
  eye:'<path d="M2 14Q14-3 26 14 14 31 2 14Z"/><circle cx="14" cy="14" r="4"/>',
  up:'<path stroke-width="3" d="m5 15 9-8 9 8m-18 7 9-8 9 8"/>',
  collapse:'<path d="m7 6 8 8-8 8M20 6v16"/>',
  close:'<path d="m7 7 14 14M7 21 21 7"/>'
}
export const icon=name=>'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'
