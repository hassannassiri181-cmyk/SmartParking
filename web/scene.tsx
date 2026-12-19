import React from "react";
// Le même paysage vectoriel s'adapte au bandeau et à l'écran de connexion.
export function Scene() {
  return (
    <svg className="scene" viewBox="0 0 670 300" aria-hidden="true">
      <defs>
        <linearGradient id="horizon" x2="0" y2="1">
          <stop stopColor="#393eb0" />
          <stop offset=".44" stopColor="#9176ee" />
          <stop offset=".77" stopColor="#ff9c96" />
          <stop offset="1" stopColor="#ffca86" />
        </linearGradient>
        <linearGradient id="fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".33" stopColor="white" />
        </linearGradient>
        <mask id="blend">
          <rect width="670" height="300" fill="url(#fade)" />
        </mask>
        <linearGradient id="paint" x2="0" y2="1">
          <stop stopColor="#ffe2ac" />
          <stop offset=".12" stopColor="#ffb376" />
          <stop offset=".57" stopColor="#ff7953" />
          <stop offset="1" stopColor="#cb3359" />
        </linearGradient>
        <linearGradient id="glass" x2=".2" y2="1">
          <stop stopColor="#847bd1" />
          <stop offset=".45" stopColor="#3e3e85" />
          <stop offset="1" stopColor="#151846" />
        </linearGradient>
        <g id="palm" fill="#212460">
          <path d="M0 0Q-4 -88 13 -159Q2 -95 12 0Z" />
          {[-85, -52, -20, 15, 52, 83, 118, -119].map((a, i) => (
            <path
              key={a}
              transform={
                "translate(13 -151) rotate(" +
                a +
                ") scale(" +
                (i % 2 ? 0.85 : 1) +
                ")"
              }
              d="M0 0 Q-21 -36 14 -64Q4 -46 5 -34L0 -38L5 -31L6 -19L2 -22L6 -15Z"
            />
          ))}
        </g>
        <g id="tire">
          <circle r="24" fill="#121535" />
          <circle r="17" fill="#56518a" />
          <circle r="14" fill="#252650" />
          {Array.from({ length: 5 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + i * 72 + ")"}
              d="M-2 -3L-5 -14L2 -14L2 -3Z"
              fill="#aaa5d9"
            />
          ))}
          <circle r="4" fill="#ffcca3" />
        </g>
      </defs>
      <g mask="url(#blend)">
        <path fill="url(#horizon)" d="M0 0H670V300H0Z" />
        <circle cx="434" cy="126" r="96" fill="#ffbf9e" opacity=".12" />
        <circle cx="434" cy="126" r="70" fill="#ffdcad" />
        <g fill="#ffdac9" opacity=".62" className="cloud">
          <path d="M174 91h213l-34 -5h-52l-22 -6h-36l-12 6h-29Z" />
          <path d="M462 109h192l-43 -6h-42l-10 -4h-47l-10 5Z" />
        </g>
        {Array.from({ length: 18 }, (_, i) => (
          <circle
            key={i}
            cx={110 + i * 31}
            cy={12 + ((i * 57) % 76)}
            r={i % 3 ? 0.9 : 1.6}
            fill="#fff"
            opacity=".62"
          />
        ))}
        <path
          fill="#9460a5"
          d="M0 192L112 167L187 175L234 153L273 158L323 137L393 170L458 133L486 140L515 123L551 139L620 105L670 160V230H0Z"
        />
        <g fill="#55509e">
          {Array.from({ length: 27 }, (_, i) => {
            let h = 22 + ((i * 53) % 55);
            return (
              <g
                key={i}
                transform={"translate(" + i * 26 + " " + (218 - h) + ")"}
              >
                <rect width={30} height={h} />
                <rect x="4" y="-5" width="12" height="6" />
                {[0, 1, 2].map((k) => (
                  <rect
                    key={k}
                    x={4 + k * 8}
                    y={9 + (k % 2) * 8}
                    width="4"
                    height="6"
                    fill="#ffc39b"
                  />
                ))}
              </g>
            );
          })}
        </g>
        <g fill="#343679">
          <path d="M235 218V159H317V94H345V159H372V218Z" />
          <path d="M322 94V73H340V94M325 73L331 62L337 73M253 159q20 -36 40 0" />
          <path d="M331 66V49" stroke="#343679" strokeWidth="2" />
          <circle cx="331" cy="58" r="4" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d="M0 26V7Q6 -5 12 7V26Z"
              transform={"translate(" + (241 + i * 21) + " 172)"}
              fill="#fbaf98"
            />
          ))}
          <path d="M326 139V109Q331 96 336 109V139Z" fill="#ffcb9f" />
        </g>
        <use href="#palm" transform="translate(608 230) scale(1.12)" />
        <use href="#palm" transform="translate(650 225) scale(.75)" />
        <use href="#palm" transform="translate(178 226) scale(.72)" />
        <path d="M0 216H670V300H0Z" fill="#222461" />
        <path d="M0 221H670M165 250H670" stroke="#6764b6" strokeWidth="3" />
        <path
          d="M300 300L360 240M560 300L516 240M179 300L266 240M190 278H655"
          stroke="#8784d0"
          strokeWidth="3"
        />
        <g transform="translate(232 144)">
          <rect
            width="43"
            height="44"
            rx="8"
            fill="#364af1"
            stroke="#eef2ff"
            strokeWidth="3"
          />
          <path
            d="M15 33V10H24C36 10 36 24 24 24H15"
            fill="none"
            stroke="white"
            strokeWidth="5"
          />
          <path d="M21 46V99" stroke="#dadcff" strokeWidth="4" />
        </g>
        <g className="coupe">
          <ellipse
            cx="438"
            cy="263"
            rx="154"
            ry="11"
            fill="#10133d"
            opacity=".8"
          />
          <path
            fill="url(#paint)"
            stroke="#301d54"
            strokeWidth="2"
            d="M295 239L298 207L341 198L384 167Q404 156 465 163Q484 165 519 196L564 204Q587 208 590 231L585 248L554 252H322L295 246Z"
          />
          <path
            fill="url(#glass)"
            stroke="#622854"
            strokeWidth="3"
            d="M354 198L389 172Q408 163 460 168Q477 170 508 196Z"
          />
          <path
            d="M417 166L408 200M465 167L489 198"
            stroke="#242451"
            strokeWidth="7"
          />
          <path d="M302 211L512 204L569 211L483 214Z" fill="#ffe5aa" />
          <path d="M298 233L577 227L587 237L579 246H315Z" fill="#d73952" />
          <path
            d="M406 200L400 232L407 242H488L493 212L486 199"
            fill="none"
            stroke="#ab3a50"
          />
          <rect x="416" y="208" width="15" height="4" rx="2" fill="#612849" />
          <path d="M481 198L481 189Q496 180 498 194Z" fill="#ff9267" />
          <path d="M297 210H325L316 222H296Z" fill="#982444" />
          <path d="M552 211H579L587 222H566Z" fill="#fff5cb" />
          <path d="M579 235H589L586 245H573Z" fill="#272047" />
          <use href="#tire" x="352" y="242" />
          <use href="#tire" x="535" y="242" />
        </g>
      </g>
    </svg>
  );
}
