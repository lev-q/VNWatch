export function watchArt(
  dial: string,
  metal: string,
  strap: string,
  brand: string,
  variant: number,
) {
  const safe = (s: string) => (/^#[0-9a-f]{6}$/i.test(s) ? s : "#14213d");
  const text = brand
    .replace(/[^\p{L}0-9 -]/gu, "")
    .slice(0, 12)
    .toUpperCase();
  const indices = Array.from({ length: 60 }, (_, i) => {
    const major = i % 5 === 0;
    return `<line x1="0" y1="${major ? -111 : -115}" x2="0" y2="-120" transform="rotate(${i * 6})" stroke="${major ? "#f7eecb" : "#b9c1c6"}" stroke-width="${major ? 3 : 1}" />`;
  }).join("");
  const links = Array.from(
    { length: 22 },
    (_, i) =>
      `<path d="M-83 ${i * 24 - 264}h166" stroke="#171e24" stroke-opacity=".54" stroke-width="2"/><path d="M-78 ${i * 24 - 262}h156" stroke="#fff" stroke-opacity=".29"/>`,
  ).join("");
  const angle = [-12, 7, -25, 19, 0][variant % 5];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
  <defs>
    <radialGradient id="bg"><stop stop-color="#fff"/><stop offset="1" stop-color="#eeede8"/></radialGradient>
    <linearGradient id="case" x2="1" y2="1"><stop stop-color="#f7f8f5"/><stop offset=".27" stop-color="${safe(metal)}"/><stop offset=".5" stop-color="#4d575b"/><stop offset=".74" stop-color="#ebede5"/><stop offset="1" stop-color="${safe(metal)}"/></linearGradient>
    <linearGradient id="strap"><stop stop-color="#19222a"/><stop offset=".2" stop-color="${safe(strap)}"/><stop offset=".48" stop-color="${safe(strap)}"/><stop offset=".51" stop-color="#fff" stop-opacity=".8"/><stop offset=".55" stop-color="${safe(strap)}"/><stop offset="1" stop-color="#414951"/></linearGradient>
    <radialGradient id="dial" cx=".32" cy=".23"><stop stop-color="${safe(dial)}"/><stop offset=".72" stop-color="${safe(dial)}"/><stop offset="1" stop-color="#182028"/></radialGradient>
    <linearGradient id="glass" x2="1" y2="1"><stop stop-color="#e5f5ff" stop-opacity=".18"/><stop offset=".52" stop-color="#f2f8ff" stop-opacity=".025"/><stop offset="1" stop-color="#b3c8df" stop-opacity=".13"/></linearGradient>
    <filter id="shadow"><feGaussianBlur stdDeviation="15"/></filter>
  </defs><rect width="640" height="640" fill="url(#bg)"/>
  <ellipse cx="329" cy="348" rx="154" ry="233" fill="#34352c" opacity=".19" filter="url(#shadow)"/>
  <g transform="translate(320 320) rotate(${angle}) scale(${variant === 4 ? 0.84 : 1})">
    <rect x="-83" y="-262" width="166" height="524" rx="40" fill="url(#strap)" stroke="#555b5b"/>
    <g opacity="${/^#(?:c0c0c0|d4af37)$/i.test(strap) ? ".95" : ".35"}">${links}</g>
    <path d="M-72-148l-16-35h176l-16 35m-144 296-16 35h176l-16-35" fill="url(#case)" stroke="#666b6b" stroke-width="2"/>
    <rect x="146" y="-17" width="24" height="34" rx="5" fill="url(#case)" stroke="#666"/>
    <circle r="152" fill="url(#case)" stroke="#667079" stroke-width="2"/>
    <circle r="140" fill="#202832" stroke="#dfe1da" stroke-width="4"/>
    <circle r="129" fill="url(#dial)" stroke="#b6b7af" stroke-width="2"/>
    ${indices}
    <text y="-52" fill="#f7f0d6" stroke="#242422" stroke-width=".33" text-anchor="middle" font-family="serif" font-size="16" letter-spacing="2">${text}</text>
    <text y="70" fill="#e5eadb" text-anchor="middle" font-family="sans-serif" font-size="8" letter-spacing="2">VNWATCH</text>
    <rect x="74" y="-11" width="26" height="22" rx="2" fill="#f7f5ee" stroke="#a7a599"/>
    <text x="87" y="5" fill="#232623" text-anchor="middle" font-size="13" font-family="sans-serif">22</text>
    <path d="M-11 10-58-43-55-47 8-7M-8 5 73-61 76-58 6 10" fill="#efe9d7" stroke="#252831" stroke-width="2"/>
    <path d="M13-19-23 88" stroke="#cba76e" stroke-width="2"/><circle r="7" fill="#e7d3a9" stroke="#888"/>
    <circle r="128" fill="url(#glass)"/>
  </g></svg>`;
}
