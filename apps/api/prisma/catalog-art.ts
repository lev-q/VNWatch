type Kind = "wrist" | "pair" | "wall" | "desk" | "alarm" | "strap" | "jewelry";

const palettes = [
  ["#263d52", "#b7c6cc", "#273747"],
  ["#24483c", "#aab8ad", "#74604b"],
  ["#f1e7cf", "#bc8549", "#63413a"],
  ["#51323e", "#bb9b87", "#563b43"],
  ["#182027", "#a8b2b7", "#242830"],
  ["#d9e5e6", "#93a7ad", "#416471"],
  ["#e6d9dc", "#bd9881", "#8e6573"],
  ["#f1efea", "#697783", "#584838"],
];

export function catalogArt(
  kind: Kind,
  seed: number,
  variant: number,
  rectangular: boolean,
) {
  const [dial, metal, strap] = palettes[seed % palettes.length];
  const tilt = [0, -18, 15, 6, -8][variant];
  const scale = [1, 0.92, 0.89, 1.08, 0.82][variant];
  const hands =
    '<path d="M-45-39 0 0 69-53" stroke="url(#metal)" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-14-74 4 15" stroke="#a56543" stroke-width="2"/><circle r="6" fill="url(#metal)"/>';
  function face(square: boolean) {
    const shape = square
      ? '<rect x="-103" y="-132" width="206" height="264" rx="21" fill="url(#metal)"/><rect x="-91" y="-120" width="182" height="240" rx="14" fill="url(#dial)"/>'
      : '<circle r="133" fill="url(#metal)"/><circle r="119" fill="#252c32"/><circle r="113" fill="url(#dial)"/>';
    const markers = Array.from({ length: 12 }, (_, i) => {
      const angle = (i * Math.PI) / 6;
      const distance = square
        ? 1 /
          Math.max(
            Math.abs(Math.sin(angle)) / 74,
            Math.abs(Math.cos(angle)) / 97,
          )
        : 98;
      return `<line x1="0" x2="0" y1="-${distance}" y2="-${distance - 10}" stroke="#d8bf86" stroke-width="${i % 3 ? 3 : 5}" transform="rotate(${30 * i})"/>`;
    }).join("");
    return shape + markers + hands;
  }
  const links = Array.from(
    { length: 18 },
    (_, i) =>
      `<path d="M-61 ${i * 24 - 211}h122" stroke="#0a1519" stroke-opacity=".28"/>`,
  ).join("");
  const wrist = `<rect x="-63" y="-221" width="126" height="442" rx="33" fill="url(#strap)"/><g opacity="${seed % 3 ? 0.8 : 0}">${links}</g><path d="M-84-101l12-51H72l12 51m-168 202 12 51H72l12-51" fill="url(#metal)"/><rect x="101" y="-22" width="44" height="34" rx="7" fill="url(#metal)"/>${face(rectangular)}`;
  let subject: string;
  switch (kind) {
    case "pair":
      subject = `<g transform="translate(-87 0) rotate(-12) scale(.85)">${wrist}</g><g transform="translate(112 35) rotate(9) scale(.67)">${wrist}</g>`;
      break;
    case "wall":
      subject = `<g transform="scale(1.5)">${face(seed % 5 === 0)}</g>`;
      break;
    case "desk":
      subject = `<path d="M-159 157v-245l159-95 159 95v245z" fill="url(#strap)" stroke="url(#metal)" stroke-width="10"/><path d="M-180 154h360v40h-360z" fill="url(#metal)"/><g transform="translate(0 -16)">${face(false)}</g>`;
      break;
    case "alarm":
      subject = `<path d="M-99 91l-32 65m228-65 32 65" stroke="url(#metal)" stroke-width="12"/><path d="M-98-102a47 47 0 0 0-57-61m253 61a47 47 0 0 1 57-61" stroke="url(#metal)" stroke-width="30" stroke-linecap="round" fill="none"/>${face(false)}`;
      break;
    case "strap":
      subject = `<path d="M-58-156h116v102H-58z" fill="none" stroke="url(#metal)" stroke-width="14"/><rect x="-49" y="-70" width="98" height="261" rx="19" fill="url(#strap)"/><path d="M0-143v83m0 129v83" stroke="#e5e1df" stroke-dasharray="4 10" stroke-width="7"/>`;
      break;
    case "jewelry":
      subject =
        '<ellipse rx="167" ry="105" fill="none" stroke="url(#metal)" stroke-width="19"/><ellipse rx="163" ry="101" fill="none" stroke="#fcf4e2" stroke-opacity=".49" stroke-width="3"/><rect x="-18" y="92" width="36" height="24" rx="6" fill="url(#metal)"/>';
      break;
    default:
      subject = wrist;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" viewBox="0 0 560 560">
    <defs><radialGradient id="paper"><stop stop-color="#faf9f5"/><stop offset="1" stop-color="#e9e7df"/></radialGradient>
    <linearGradient id="metal" x2="1" y2="1"><stop stop-color="#f5f3ed"/><stop offset=".26" stop-color="${metal}"/><stop offset=".52" stop-color="#5a605f"/><stop offset=".71" stop-color="#eee7d9"/><stop offset="1" stop-color="${metal}"/></linearGradient>
    <linearGradient id="strap"><stop stop-color="#292d2f"/><stop offset=".34" stop-color="${strap}"/><stop offset=".58" stop-color="${seed % 3 === 0 ? strap : metal}"/><stop offset="1" stop-color="${strap}"/></linearGradient>
    <radialGradient id="dial" cx=".38" cy=".25"><stop stop-color="#f6f3eb"/><stop offset=".26" stop-color="${dial}"/><stop offset="1" stop-color="${dial}"/></radialGradient><filter id="shadow"><feDropShadow dx="7" dy="13" stdDeviation="12" flood-color="#222721" flood-opacity=".23"/></filter></defs>
    <rect width="560" height="560" fill="url(#paper)"/><ellipse cx="291" cy="467" rx="151" ry="24" fill="#1d2922" opacity=".09" filter="url(#shadow)"/>
    <g transform="translate(280 274) rotate(${tilt}) scale(${scale})" filter="url(#shadow)">${subject}</g></svg>`;
}
