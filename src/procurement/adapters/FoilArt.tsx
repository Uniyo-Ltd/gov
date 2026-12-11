export function FoilArt({ water }: { water: boolean }) {
  // Original field-guide creatures; purely decorative, never a supplier rating.
  return <svg aria-hidden="true" viewBox="0 0 280 145" className="foil-art">
    <circle cx="140" cy="71" r="59" fill="none" stroke="white" strokeOpacity=".46" strokeDasharray="3 5" />
    <g fill="white"><path d="m42 25 3 9 9 3-9 3-3 10-3-10-9-3 9-3zM230 78l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><circle cx="212" cy="29" r="3"/><circle cx="66" cy="100" r="2"/></g>
    <ellipse cx="141" cy="127" rx="53" ry="6" fill="#1e1644" opacity=".3"/>
    <g stroke="#242341" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      {water ? <g fill="#ffa7dd"><path d="M111 67Q81 68 78 47l15 5-5-17q22 5 27 29m54 3q30 1 33-20l-15 5 5-17q-22 5-27 29"/><path d="M139 99q36 19 50-5 13 31-23 32l-34-8"/><path d="M110 101q-13 21 3 23l9-5q19 7 38 0l10 5q15-4 0-23"/><path d="M94 78q0-36 47-36t47 36q-1 32-47 32T94 78z"/></g> : <g fill="#ffbe54"><path d="M162 104q30 9 31-38l14 14 6-5q3 47-44 48z"/><path d="M111 98q-12 26 4 28l12-5q14 5 26-1l11 6q15-2 0-28"/><path d="m98 71-5-45q22 7 34 26 15-5 28 0 14-20 34-27l-5 45 8 14-14 2q-6 23-36 29-31-6-39-29l-13-2z"/><path d="m104 40 4 21 10-5zm72 0-14 16 10 5z" fill="#fb7779"/></g>}
      <g fill="#242341" stroke="none"><ellipse cx="121" cy="78" rx="4.5" ry="6"/><ellipse cx="160" cy="78" rx="4.5" ry="6"/></g><path d="M134 87q6 8 13 0" fill="none"/>
    </g>
  </svg>;
}
