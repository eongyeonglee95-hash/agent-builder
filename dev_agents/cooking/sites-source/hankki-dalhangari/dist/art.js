const drawings = {
 search:'<circle cx="10.7" cy="10.7" r="7.8"/><path d="m16.7 16.7 5 5"/>',
 save:'<path d="M5.2 4.8c0-1.3.8-2 2.1-2h9.4c1.3 0 2.1.7 2.1 2v16.5L12 16.9l-6.8 4.4Z"/>',
 home:'<path d="M2.5 10.5 12 2l9.5 8.5M5 8.5V21h14V8.5M10 21v-7h4v7"/>',
 fridge:'<rect x="4.5" y="2" width="15" height="19" rx="2.6"/><path d="M5 10h14M8 6v1.5m0 5v3M7.5 21v1m9-1v1"/>',
 diary:'<rect x="3" y="4.5" width="18" height="17" rx="3"/><path d="M3 10h18M8 2v5m8-5v5m-8 9 2.5 2.5L16 13"/>',
 family:'<circle cx="12" cy="7.4" r="4.5"/><path d="M3.5 21c0-9.3 17-9.3 17 0Z"/>',
 people:'<circle cx="8.4" cy="7.2" r="3.6"/><path d="M2 20v-1.2c0-7.8 13-7.8 13 0V20M15 3.8c4.7.3 4.7 6.6 0 7M17 13.5q5 .9 5 6.5"/>',
 clock:'<circle cx="12" cy="12" r="9.3"/><path d="M12 6.4V12l3.8 2.2"/>',
 hat:'<path d="M6 15.5V14a5.1 5.1 0 0 1 .8-10.1h1a5.8 5.8 0 0 1 8.4 0h1A5.1 5.1 0 0 1 18 14v1.5M6 18h12v3.2H6z"/>',
 book:'<path d="M12 6q-4-3.4-10-2v15q6-1.4 10 2 4-3.4 10-2V4q-6-1.4-10 2v15"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',check:'<path d="m4 12 5.5 5.5L20 6.8"/>',
 next:'<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',prev:'<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',down:'<path d="m6 9 6 6 6-6"/>',
 edit:'<path d="M12 20h9M4 14 16 2l5 5L9 19l-6 1ZM14 5l4.5 4.5"/>',
 plate:'<path d="M2 10h20q-2.5 10-10 10T2 10ZM8 21h8M5 10q.5-4 4-4 3-6 7 0 3 0 3 4M16 6l4-4"/>',
 filter:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
 note:'<path d="M5 3h14v13l-5 5H5zM14 21v-5h5M8 8h7m-7 4h5"/>',
 leaf:'<path d="M4 18Q-1 5 21 3Q21 24 4 18M3 21l11-11"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3.6v-.1"/>',
};
const ic=(name,size=20)=>`<svg aria-hidden="true" class="icon i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${drawings[name]||''}</svg>`;
// Small pieces of shell catch different colours along their grain.
const butterfly=`<svg class="butterfly" aria-hidden="true" viewBox="0 0 56 49" width="42" height="37">
<defs><linearGradient id="shell" x1="0" y1=".1" x2=".9" y2=".84"><stop stop-color="#326e70"/><stop offset=".16" stop-color="#80c6b0"/><stop offset=".3" stop-color="#cdf2db"/><stop offset=".47" stop-color="#82b8ce"/><stop offset=".65" stop-color="#ac99c6"/><stop offset=".79" stop-color="#edd8ec"/><stop offset="1" stop-color="#55a39a"/></linearGradient>
<linearGradient id="mop" x1=".9" y1=".2" x2=".1" y2="1"><stop stop-color="#477873"/><stop offset=".24" stop-color="#89cbbd"/><stop offset=".53" stop-color="#d5e9cf"/><stop offset=".78" stop-color="#b29bcd"/><stop offset="1" stop-color="#548398"/></linearGradient></defs>
<g transform="rotate(-21 25 27)" stroke="#33675e" stroke-linejoin="round" stroke-width=".85">
<path fill="url(#shell)" d="M25 29Q23 13 5 7C0 5 1 13 5 18Q3 22 9 24Q10 30 25 29M27 29Q29 11 45 6C51 4 50 13 46 17Q48 21 43 24Q42 30 27 29"/>
<path fill="url(#mop)" d="M24 30C4 28 7 38 11 40Q13 44 18 42Q23 45 24 30M27 30C45 26 45 40 37 40Q34 44 31 42Q26 42 27 30"/>
<path d="M25 24Q24 16 20 15M27 25Q29 19 32 17M26 25V37" stroke-width="1.5" stroke-linecap="round" fill="none"/>
<path d="M4 9Q12 21 24 28L6 18M11 24l12 4M46 8Q40 20 27 28L46 18M41 24l-13 4M12 40l12-10-6 12M37 40l-10-10 4 12" stroke-width=".8" fill="none"/></g><path fill="#5d9487" d="M42 2Q42 9 48 10Q42 10 42 17Q41 10 35 10Q41 9 42 2"/><path fill="#a797b2" d="M51 14Q51 18 55 19Q51 19 51 24Q50 19 47 19Q50 18 51 14"/></svg>`

drawings.bag='<path d="M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3"/>'
drawings.door='<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18m-3-10v2m6-2v2"/>'
