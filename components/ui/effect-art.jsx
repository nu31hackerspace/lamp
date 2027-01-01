import React from "react";

const spectrum = ["#ff819e", "#ffbe68", "#fff592", "#6dffcf", "#7fdfff", "#c9a2ff"];
const ice = ["#51cdd9", "#2466ae", "#1b1746"];
const nebula = ["#eb82fc", "#7144c4", "#221742"];
const sunset = ["#ffad66", "#d34379", "#401343"];
const mint = ["#4fdfae", "#137783", "#102342"];

function repeat(n, draw) {
  return Array.from({ length: n }, (_, i) => <React.Fragment key={i}>{draw(i)}</React.Fragment>);
}

function orb(x, y, r, color) {
  return <g fill={color}>
    <circle cx={x} cy={y} r={r * 1.8} opacity=".19" />
    <circle cx={x} cy={y} r={r} />
    <circle cx={x - r * .28} cy={y - r * .32} r={r * .27} fill="white" />
  </g>;
}

// Static artwork is shared across renders while the lamp state changes.
const scenes = {
  // Solid color
  0: [["#fff2af", "#f39b65", "#753e81"], <>
    {[64, 47, 32].map(r => <circle key={r} cx="156" cy="49" r={r} fill="#fff9c4" opacity=".22" />)}
    <circle cx="156" cy="49" r="23" fill="#fffde3" />
    <path d="M0 60 Q85 92 169 74 T260 72 V120 H0Z" fill="#9e4971" opacity=".62" />
    <path d="M0 69 Q125 117 240 66 V120 H0Z" fill="#753e81" />
  </>],
  // Pixels
  128: [nebula, repeat(28, i =>
    <rect x={32 + i * 73 % 180} y={8 + i * 37 % 79} width={6 + i % 4 * 4} height={6 + i % 4 * 4}
      rx="2" fill={spectrum[i % 6]} opacity={.45 + i % 3 * .27} />)],
  // Pixelwave
  129: [ice, repeat(24, i =>
    <path d={`M${i * 10} ${41 + 20 * Math.sin(i * .44)}v52`} stroke={spectrum[Math.floor(i / 4)]}
      strokeWidth="7" strokeDasharray="7 3" />)],
  // Juggles
  130: [["#50c2b3", "#146181", "#17234c"], <>
    <g fill="none" stroke="#b1fffa" strokeWidth="2" opacity=".5">
      <path d="M52 112 Q109 -52 187 96 M98 100 Q178 -56 234 109"/>
      <path d="M33 94 Q169 53 196 110" strokeDasharray="4 6"/>
    </g>
    {[[91,42,"#ffe29d"],[140,59,"#76ffec"],[190,31,"#ff9cb1"],[208,67,"#ddbdff"]].map(([x,y,c]) =>
      <g key={x} fill={c}><circle cx={x} cy={y} r="20" opacity=".2"/><circle cx={x} cy={y} r="11"/><circle cx={x-3} cy={y-4} r="3" fill="white"/></g>)}
  </>],
  // Matripix
  131: [mint, repeat(17, i =>
    <g transform={`translate(${i * 14} ${15 + i * 41 % 75})`}>
      <path d="M0 -90V-5" stroke="#68ffac" strokeDasharray="5 4" strokeWidth="6" opacity=".6" />
      <rect width="7" height="8" x="-3.5" fill="#dcffac" />
    </g>)],
  // Gravimeter
  132: [sunset, <>
    {repeat(17, i => <path d="M63 89H78" transform={`rotate(${i * 11} 141 89)`}
      stroke={i < 12 ? "#ffeca2" : "#ff808c"} strokeWidth="6" />)}
    <path d="M133 83L184 33L148 95Z" fill="white" />
    {orb(141,89,10,"#ffe396")}
  </>],
  // Plasmoid
  133: [nebula, <>
    {repeat(13, i => <ellipse cx="142" cy="47" rx="64" ry="19" transform={`rotate(${i * 14} 142 47)`}
      stroke={i % 2 ? "#ffc5fa" : "#87fcff"} opacity=".67" fill="none" strokeWidth="2" />)}
    {orb(142,47,14,"#fff2fd")}
  </>],
  // Puddles
  134: [ice, repeat(4, i =>
    <g transform={`translate(${[53,156,207,106][i]} ${[55,38,76,92][i]})`}>
      {repeat(3, j => <ellipse rx={12+j*13} ry={4+j*6} fill="#65eaff" fillOpacity=".16"
        stroke="#bffff9" strokeWidth="2" opacity={1-j*.25} />)}
    </g>)],
  // Midnoise
  135: [sunset, repeat(47, i => {
    const h = (6 + i * 37 % 42) * (1 - Math.abs(i - 24) / 28);
    return <path d={`M${5*i} ${51-h}v${2*h}`} stroke={i%3 ? "#ffdc91" : "#fff9ed"} strokeWidth="3" />;
  })],
  // Noisemeter
  136: [mint, repeat(6, i =>
    <path d={`M40 ${15+i*12}h${[88,158,126,174,99,139][i]}`} stroke={spectrum[5-i]}
      strokeDasharray="7 3" strokeWidth="8" />)],
  // Freqwave
  137: [nebula, repeat(6, i =>
    <path d={`M-10 ${36+i*8} C54 -42 73 134 141 ${25+i*7} S218 102 259 35`}
      stroke={spectrum[i]} strokeWidth="4" fill="none" />)],
  // Freqmatrix
  138: [ice, repeat(15, i =>
    <path d={`M${23+i*14} 96v-${24+i*53%69}`} stroke={spectrum[Math.floor(i/3)]}
      strokeWidth="10" strokeDasharray="6 4" />)],
  // Waterfall
  140: [ice, <>
    {repeat(15, i => <path d={`M${i*8} -3q${95-i*4} 0 ${95-i*4} ${40+i*31%52}`}
      stroke={i%3 ? "#6affee" : "#e6ffff"} strokeWidth="4" fill="none" />)}
    {repeat(14,i=> <circle cx={83+i*9} cy={79+i*17%26} r={3+i%5} fill="#c3ffff" opacity=".65"/>)}
  </>],
  // Freqpixels
  141: [sunset, repeat(36, i =>
    <rect x={34+i%12*15} y={13+Math.floor(i/12)*19+8*Math.sin(i)} width="11" height="11" rx="3"
      fill={spectrum[Math.floor(i%12/2)]} opacity={i%5 ? 1 : .2} />)],
  // Noisefire
  143: [["#ff942f", "#ab2d22", "#401431"], <>
    {[0, 1, 2, 3, 4, 5].map(i =>
      <circle key={i} cx={79 + i * 26} cy={21 + i % 3 * 13} r={1+i%2} fill="#ffdf87" />)}
    <path d="M0 120V62 Q28 96 49 46 Q46 91 96 77 Q121 69 117 39 Q137 50 132 67 Q171 47 156 9 Q190 34 181 61 Q207 56 203 31 Q232 64 213 88 L240 58 V120Z" fill="#ff6327"/>
    <path d="M63 120 Q109 105 98 75 Q121 97 135 78 Q168 58 167 36 Q191 67 174 81 Q203 78 206 61 Q215 102 189 120" fill="#ffb032"/>
    <path d="M110 120 Q167 77 159 63 Q186 90 166 120" fill="#fff4a3"/>
  </>],
  // Puddlepeak
  144: [mint, <>
    {repeat(3,i=><ellipse cx="148" cy="73" rx={25+i*28} ry={7+i*10} stroke="#97fff6" strokeWidth="3" fill="none" />)}
    <path d="M148 13Q139 32 133 40A18 18 0 1 0 163 40Q154 29 148 13" fill="#a6ffff" />
    <path d="M138 45q-6 9 3 14" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" />
  </>],
  // Noisemove
  145: [nebula, repeat(16,i=>
    <path d={`M-10 ${23+i*5}Q60 ${114-i*6} 125 ${40+i*3}T250 ${39+i*4}`}
      fill="none" stroke={spectrum[i%6]} strokeWidth="3" strokeDasharray={`${i*2+4} 6`} />)],
  // Ripple Peak
  148: [sunset, <>
    {repeat(6,i=><circle cx="147" cy="49" r={12+i*14} stroke="#ffe887" opacity={1-i*.14} fill="none" strokeWidth="4"/>)}
    <path d="M0 50H110L126 34L137 68L149 17L161 72L174 41L182 50H240" stroke="white" strokeWidth="3" fill="none" />
  </>],
  // Freqmap
  155: [mint, repeat(11,i=>
    <path d="M-10 94Q49 107 84 42T174 19T250 2" transform={`translate(${i*6-25} ${i*9-23})`}
      fill="none" stroke={spectrum[Math.floor(i/2)]} strokeWidth={i%3 ? 2 : 5} />)],
  // Gravcenter
  156: [ice, <>
    {repeat(10,i=><path d="M147 -23V22" transform={`rotate(${i*36} 147 47)`} stroke="#9eeaff" strokeWidth="5" strokeDasharray="3 4 7 4 15" />)}
    {orb(147,47,18,"#fff89a")}
  </>],
  // Gravcentric
  157: [nebula, repeat(4,i=>
    <g transform={`rotate(${i*39-52} 143 47)`}>
      <ellipse cx="143" cy="47" rx="68" ry="23" fill="none" stroke="#ebd3ff" strokeWidth="2" opacity=".7" />
      {orb(i%2 ? 75 : 211,47,7,spectrum[i])}
    </g>)],
  // Gravfreq
  158: [sunset, repeat(12,i=>
    <g transform={`translate(${38+i*15} ${18+38*Math.sin(i*.45)**2})`}>
      <path d="M0 8v55" stroke={spectrum[i%6]} strokeWidth="6" strokeDasharray="4 3" />
      {orb(0,0,5,"#fff9b7")}
    </g>)],
  // DJ Light
  159: [nebula, <>
    <path d="M42 0H58L230 112H115Z" fill="#80feff" opacity=".65" />
    <path d="M190 0H202L116 120H10Z" fill="#ff90e4" opacity=".8" />
    {repeat(8,i=><path d="M0 -13L3 -3L13 0L3 3L0 13L-3 3L-13 0L-3 -3Z"
      transform={`translate(${46+i*23} ${16+i*31%60}) scale(${.4+i%3*.4})`} fill="white"/>)}
  </>],
  // Blurz
  163: [ice, repeat(11,i=>
    <circle cx={28+i*19} cy={18+i*39%67} r={8+i*13%22} fill={spectrum[i%6]} fillOpacity=".54"
      stroke={spectrum[i%6]} strokeWidth="2" />)],
  // Rocktaves
  185: [sunset, <g transform="rotate(-14 125 54)">
    {repeat(12,i=><rect x={i*20} y="18" width="18" height="66" rx="3" fill={spectrum[Math.floor(i/2)]} />)}
    {[1,2,4,5,6,8,9,11].map(i=><rect key={i} x={i*20-7} y="18" width="12" height="40" rx="2" fill="#281431"/>)}
  </g>],
  // PS GEQ 1D
  212: [mint, repeat(12,i=>
    <g transform={`translate(${32+i*16} ${15+i*17%40})`} fill={spectrum[Math.floor(i/2)]}>
      <circle r="4"/><rect y="10" x="-5" width="10" height="82" rx="5"/>
    </g>)],
  // PS Sonic Stream
  214: [ice, repeat(9,i=>
    <path d={`M-8 ${i*12+10}C105 ${117-i*14} 134 ${10+i*8} 250 25`} fill="none" stroke={spectrum[i%6]}
      strokeWidth="5" strokeLinecap="round" strokeDasharray={`1 9 1 9 ${12+i*5} 12`} />)],
  // PS Sonic Boom
  215: [sunset, <>
    {repeat(30,i=><path d={`M0 -15V-${28+i*29%68}`} transform={`translate(144 49) rotate(${i*12})`}
      stroke={i%2 ? "#ffe782" : "#fff5e7"} strokeWidth={2+i%4} strokeLinecap="round"/>)}
    {orb(144,49,15,"#fffac2")}
  </>],
  // PS Springy
  216: [nebula, repeat(9,i=>
    <ellipse cx={34+i*21} cy={51+12*Math.sin(i*.78)} rx="14" ry="32" transform={`rotate(18 ${34+i*21} 50)`}
      fill="none" stroke={spectrum[i%6]} strokeWidth="5" />)],
};

export function EffectArt({ fx }) {
  const [[light, middle, dark], scene] = scenes[fx];
  return (
    <svg aria-hidden="true" viewBox="0 0 240 120" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`effect-${fx}`} cx=".65" cy=".42" r=".76">
          <stop stopColor={light} />
          <stop offset=".48" stopColor={middle} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <rect width="240" height="120" fill={`url(#effect-${fx})`} />
      {scene}
    </svg>
  );
}
