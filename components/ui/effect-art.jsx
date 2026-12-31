import React from "react";

const skies = {
  solid: ["#fff2af", "#f39b65", "#753e81"],
  candle: ["#ffb339", "#933f34", "#331731"],
  fade: ["#9aecff", "#776cd8", "#30215b"],
  fire: ["#ff942f", "#ab2d22", "#401431"],
  heartbeat: ["#ff7994", "#c13268", "#4b163f"],
  juggles: ["#50c2b3", "#146181", "#17234c"],
};

export function EffectArt({ art }) {
  const [light, middle, dark] = skies[art];
  return (
    <svg aria-hidden="true" viewBox="0 0 240 120" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={art} cx=".65" cy=".42" r=".76">
          <stop stopColor={light} />
          <stop offset=".48" stopColor={middle} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <rect width="240" height="120" fill={`url(#${art})`} />
      {art === "solid" && <>
        {[64, 47, 32].map(r => <circle key={r} cx="156" cy="49" r={r} fill="#fff9c4" opacity=".22" />)}
        <circle cx="156" cy="49" r="23" fill="#fffde3" />
        <path d="M0 60 Q85 92 169 74 T260 72 V120 H0Z" fill="#9e4971" opacity=".62" />
        <path d="M0 69 Q125 117 240 66 V120 H0Z" fill={dark} />
      </>}
      {art === "candle" && <>
        {[48, 32, 20].map(r => <circle key={r} cx="156" cy="43" r={r} fill="#ffd465" opacity=".16" />)}
        <path d="M131 121V68 Q156 60 181 68V121" fill="#e77949"/>
        <path d="M136 68 H172 V83 Q167 91 164 80 V75 H150 V97 Q143 107 141 96 V77Z" fill="#ffbe73"/>
        <ellipse cx="156" cy="68" rx="25" ry="5" fill="#ffe096"/>
        <path d="M156 68 Q158 60 155 54" stroke="#763829" strokeWidth="3"/>
        <path d="M157 59 C134 53 158 29 155 15 C165 28 177 55 157 59" fill="#fff4a3"/>
        <path d="M157 58 Q148 54 158 38 Q169 56 157 58" fill="white"/>
      </>}
      {art === "fade" && [0, 1, 2, 3, 4, 5].map(i =>
        <path key={i} transform={`translate(0 ${i * 11})`}
          d="M0 29 C72 -15 92 92 166 43 Q203 15 240 26 V130 H0Z"
          fill={i < 2 ? "#d8faff" : "#30215b"} opacity={.18 + i * .08} />)}
      {art === "fire" && <>
        {[0, 1, 2, 3, 4, 5].map(i =>
          <circle key={i} cx={79 + i * 26} cy={21 + i % 3 * 13} r={1+i%2} fill="#ffdf87" />)}
        <path d="M0 120V62 Q28 96 49 46 Q46 91 96 77 Q121 69 117 39 Q137 50 132 67 Q171 47 156 9 Q190 34 181 61 Q207 56 203 31 Q232 64 213 88 L240 58 V120Z" fill="#ff6327"/>
        <path d="M63 120 Q109 105 98 75 Q121 97 135 78 Q168 58 167 36 Q191 67 174 81 Q203 78 206 61 Q215 102 189 120" fill="#ffb032"/>
        <path d="M110 120 Q167 77 159 63 Q186 90 166 120" fill="#fff4a3"/>
      </>}
      {art === "heartbeat" && <>
        <path d="M155 91 L114 52 C90 24 130 3 155 29 C180 3 219 24 196 52Z" fill="#ff94aa" opacity=".75"/>
        <path d="M0 56H89L101 47L110 56H132L142 33L154 74L164 47L173 56H240"
          fill="none" stroke="#fff6ec" strokeWidth="4" strokeLinejoin="round"/>
      </>}
      {art === "juggles" && <>
        <g fill="none" stroke="#b1fffa" strokeWidth="2" opacity=".5">
          <path d="M52 112 Q109 -52 187 96 M98 100 Q178 -56 234 109"/>
          <path d="M33 94 Q169 53 196 110" strokeDasharray="4 6"/>
        </g>
        {[[91,42,"#ffe29d"],[140,59,"#76ffec"],[190,31,"#ff9cb1"],[208,67,"#ddbdff"]].map(([x,y,c]) =>
          <g key={x} fill={c}><circle cx={x} cy={y} r="20" opacity=".2"/><circle cx={x} cy={y} r="11"/><circle cx={x-3} cy={y-4} r="3" fill="white"/></g>)}
      </>}
    </svg>
  );
}
