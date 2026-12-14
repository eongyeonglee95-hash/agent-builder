// Small woodcut-style drawings made for the ingredient picker. One set of
// silhouettes is reused inside the jar so the selection stays recognisable.
const foods = {
  tofu: ['두부',`
    <path fill="#fbfaf1" d="M9 30 52 13 85 26 86 54 47 72 10 58Z"/>
    <path fill="#d3cbbb" d="M47 44 85 26 86 54 47 72Z"/>
    <path fill="#f0ead9" d="M9 30 47 44 47 72 10 58Z"/>
    <path fill="none" d="M9 30 52 13 85 26 86 54 47 72 10 58ZM10 30 47 44 85 26M47 44v28M31 22l35 13v27"/>
    <path stroke="#a8a695" d="m19 42 1 1m11 12 1 .5m6-8 1 0m18 6 .2 2m17-12 1 0m-3 6 1 1M46 33h1m8-10h1m-17 5h.5M25 53h.3"/>`],
  egg: ['달걀',`
    <path fill="#d58a4a" d="M32 12C12 15 -1 58 23 67c23 8 39-10 32-33C51 21 41 10 32 12Z"/>
    <path fill="#edb575" d="M66 22c-15-1-33 21-31 34 3 21 41 25 48-1 3-13-5-32-17-33Z"/>
    <path stroke="#ffdeac" stroke-width="4" d="M21 30q3-7 8-8m22 18q4-6 9-8"/>
    <path stroke="#a3612f" d="M34 41h.1M29 51h.1M23 46h.1M31 32h.1M72 52h.5M65 61l.3.3M70 58h.2M52 55h.1"/>`],
  leek: ['대파',`
    <path stroke="#7b6948" fill="none" d="M21 64q-6-1-12 6m12-5L12 76m10-10-3 10m8-10v9m-2-9-2 8"/>
    <path fill="#faf6de" d="M16 59 40 34 53 44 27 70q-8-1-11-11Z"/>
    <path fill="#608958" d="M35 40 65 7l7 6-16 20L82 14l4 7-36 27-5-6-4 4Z"/>
    <path fill="#8dad5e" d="M27 54 48 12l8 4-9 22L72 17l5 5-41 39Z"/>
    <path stroke="#f5f1da" stroke-width="3" d="M25 62 41 46m-15 9 14-19"/>`],
  rice: ['밥',`
    <path fill="#fffef5" d="M14 41q0-9 5-10 1-7 8-7 3-6 9-4 5-7 12-4 5-3 11 1 7-1 9 6 9-1 10 9 6 1 5 9Z"/>
    <path fill="#f4f6f5" d="M32 60v11q14 4 32 0l-1-12Z"/>
    <path fill="#f2f4ec" d="M9 37q4 30 39 31 33 0 39-31-39 4-78 0Z"/>
    <path fill="none" stroke="#43648a" stroke-width="3" d="M12 45q34 5 72 0M25 56q24 4 46 0"/>
    <path stroke="#b5b7b1" d="M31 30l3-2m12-6 2 2m6 6 3-2m11 2h2m-27 2-1 1"/>`],
  cabbage: ['배추',`
    <path fill="#86a960" d="M21 43Q8 25 29 20q-1-10 13-7 16-13 23 0 18-2 14 12 17 12 0 24Z"/>
    <path fill="#bdce70" d="M24 53Q13 46 22 33q0-11 13-8 5-10 17-4 10-2 11 8 13 1 7 17Z"/>
    <path fill="#fcf8da" d="M19 42q9 9 27 7l12-6q-2-7 10-10 9-9 15 2 11 6-3 18-21 23-54 20Q7 68 19 42Z"/>
    <path fill="#759759" d="M51 46q-1-10 13-14 8-12 17 0 12 4 1 17l-14 10-2-11-17 4Z"/>
    <path stroke="#faf7ce" fill="none" stroke-width="3" d="m31 64 37-20-2-6m-9 13 13 0M29 58l15-27"/>
    <path fill="none" stroke="#7b9156" d="M21 51q7 11 10 14m5 1 25-11M36 39l2-8m15-14 5 7"/>`],
  sprout: ['콩나물',`
    <g fill="none" stroke="#a19670" stroke-width="4.8">
      <path id="stem" d="M9 67Q36 67 35 39T58 19M16 72Q43 66 48 44T71 34M9 59Q20 55 23 37T17 17M29 72Q68 69 70 48M17 68Q63 57 60 12M26 65Q27 32 75 20"/>
    </g>
    <use href="#stem" fill="none" stroke="#fff5d6" stroke-width="2.5"/>
    <g fill="#f7ca43">
      <ellipse cx="16" cy="17" rx="9" ry="6" transform="rotate(42 16 17)"/>
      <ellipse cx="37" cy="25" rx="9" ry="6" transform="rotate(-50 37 25)"/>
      <ellipse cx="58" cy="13" rx="7" ry="7"/>
      <ellipse cx="75" cy="18" rx="9" ry="6" transform="rotate(-25 75 18)"/>
      <ellipse cx="72" cy="33" rx="8" ry="6"/>
      <ellipse cx="71" cy="49" rx="9" ry="6" transform="rotate(-42 71 49)"/>
    </g>`]
};
function ingredient(key) {
  return `<svg viewBox="0 0 96 84" aria-hidden="true" stroke="#37423d" fill="none" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round">${foods[key][1]}</svg>`;
}
function vessel(keys = []) {
  const pos = keys.length === 1 ? [[151,-8,0]] :
    keys.length === 2 ? [[130,-8,-22],[171,-8,18]] : [[103,-4,-33],[150,-14,0],[192,-5,29]];
  return `<svg viewBox="0 0 360 266" class="jar" aria-hidden="true">
    <defs>
      <linearGradient id="whiteware" x1="0%" x2="100%" y1="30%" y2="54%">
        <stop stop-color="#d6ddda"/><stop offset=".17" stop-color="#f8f6eb"/><stop offset=".43" stop-color="#fffef5"/><stop offset=".7" stop-color="#f8f6e9"/><stop offset="1" stop-color="#c1ccd0"/>
      </linearGradient>
      <path id="body" d="M135 42q48 3 92 0l-3 13c40 19 64 51 63 93-1 47-31 79-73 91l-1 8q-30 3-67 0l-1-8c-47-14-75-53-74-98 1-39 23-69 67-86Z"/>
      <clipPath id="glaze"><use href="#body"/></clipPath>
    </defs>
    <path fill="#223f64" opacity=".12" d="M69 245Q174 234 315 246q-24 10-190 5Z"/>
    <ellipse cx="181" cy="42" rx="46" ry="6" fill="#a6b3b6" stroke="#fdfbf1" stroke-width="3"/>
    ${keys.map((k,i)=>`<g transform="translate(${pos[i][0]} ${pos[i][1]}) rotate(${pos[i][2]} 30 55) scale(.64)" class="drop">${ingredient(k).replace('<svg ', '<svg width="96" height="84" ')}</g>`).join('')}
    <use href="#body" fill="url(#whiteware)"/>
    <g clip-path="url(#glaze)">
      <path fill="none" stroke="#244b80" stroke-width="2.7" d="M131 47q50 4 100 .6m-91 195q42 3 78-.3"/>
      <path fill="none" stroke="#476990" opacity=".48" d="M133 51q45 4 95 .3M66 143q105 33 231-2"/>
      <path fill="#f7c745" d="M234 110c0 15-11 25-25 25s-24-12-24-24 9-25 24-25c14 0 25 11 25 24Z"/>
      <g fill="#314f72"><path d="M143 94q8-6 13 0 6-12 18-11-11 4-17 16-5-6-14-5m13 13q6-2 11 0 5-7 13-7-9 4-12 11-3-4-12-4"/></g>
      <path fill="#94b0be" d="m83 181 62-41 6 3 33-17 12 9 9-2 27 15 32-19 36 20-33 43Z"/>
      <path fill="#658aa7" d="m59 166 29-26 32-10 26 12 28 8 17 12 27 2 79-15-12 39-210 3Z"/>
      <path fill="#285381" d="m301 119-33 12-14-3-18 12-7 1-18 11-45 15 40 4 100-2Z"/>
      <path fill="#e2e5db" d="M74 175q26-3 89-6l36-4 51 4-14 32-103 7Z"/>
      <path fill="#537795" d="M117 179l108-8-20 5-32 1 15 2-61 3Zm31 12 54-7-2 3Z"/>
      <path fill="#163e69" d="M54 105q18 10 41 53l13 2 25 11 26 4-19 4-36 2-14-3M310 144l-34 5-7 7-21 3-17 7-24 3 24 4-18 7-21 2-2 5-36 7 38 2 30-2 21 3 63-17Z"/>
      <g fill="none" stroke="#193d62" stroke-linecap="round">
        <path stroke-width="3.6" d="M105 163q15-18 7-31l-4-11 13-17M79 180q29-17 22-30l-13-22"/>
        <path stroke-width="2" d="m112 135 19-8 4-10m-21 19-26-28m24 31 26-1m88 44 10-24-9-12m5 19 16-11"/>
      </g>
      <g fill="#21456b">
        <path d="M98 110q2-8 10-7-1-8 6-6 5-9 11-3 9-3 10 4 5-1 7 5-7 4-21 4l-8 3Z"/>
        <path d="M62 119q3-10 12-10-2-7 7-7 4-5 10 1 12-2 12 8l-8 5-19 1Z"/>
        <path d="M122 125q-2-7 5-9 2-7 12-4 7-3 10 4 7 0 9 6l-17 1Zm5 16q6-10 12-8 5-6 12 1 6-1 8 3Zm84 12q2-7 9-6 6-9 15-3l4 4Zm21 7q5-6 10-7 10-6 15 0l4 4Z"/>
      </g>
      <path fill="none" stroke="#f8f5e6" opacity=".68" stroke-width="1.3" d="M78 142q10 18 48 28m112-14 14-11 13 3 10-6m-60 53 41-17 9-3"/>
      <path fill="#506781" opacity=".09" d="M57 128q65 141 207 73L202 278H87Z"/>
    </g>
    <g stroke="#28517b" fill="none" stroke-linecap="round" stroke-width="1.6">
      <path d="M32 87h39q-8-2-12-6-8-8-16 0H24M279 59q10 0 14-5 8-9 14-2 5 4 16 3m-37 8h22M39 196h22m222 10h41m-32-5h20"/>
    </g>
  </svg>`;
}
