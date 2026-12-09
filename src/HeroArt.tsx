export function HeroArt() {
    return <div className="feelings-art">
        <svg viewBox="0 0 640 610" role="img" aria-labelledby="feelings-art-title"><title id="feelings-art-title">A
            peach broken-heart character with a little bandage, held by a welcoming ghost, on a lavender comic
            panel.</title>
            <defs>
                <clipPath id="feelings-panel-clip">
                    <rect x="27" y="29" width="577" height="532" rx="41"/>
                </clipPath>
                <pattern id="heart-dots" width="10" height="10" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1.3" fill="#d68b86" opacity=".55"/>
                </pattern>
            </defs>
            <rect x="37" y="39" width="577" height="532" rx="41" fill="#292033"/>
            <rect x="27" y="29" width="577" height="532" rx="41" fill="#ad91e5" stroke="#292033" strokeWidth="3"/>
            <g clipPath="url(#feelings-panel-clip)">
                <g className="feeling-rings" fill="none" stroke="#dccdf5" strokeWidth="1.5"
                   opacity=".55">{[78, 115, 153, 191, 229, 267].map(r => <circle key={r} cx="316" cy="283" r={r}/>)}</g>
            </g>
            <g stroke="#292033" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                <path
                    d="M56 19C59-15 80 0 74 25C105 4 120 29 86 41C119 54 100 78 76 58C89 93 57 98 57 65C38 94 17 73 42 54C8 55 12 23 43 34C22 8 44-5 56 19Z"
                    fill="#7042d7"/>
                <path d="M596 88L603 107L623 114L604 122L597 143L589 122L570 115L589 107Z" fill="#ffe6a5"
                      strokeWidth="3"/>
            </g>
            <g className="heart-float" stroke="#292033" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M318 171C267 102 169 135 174 214C178 273 241 309 291 358L276 283L314 239L287 207Z"
                      fill="#292033" transform="translate(10 10)"/>
                <path d="M337 166C403 113 469 167 449 232C437 278 382 313 325 360L351 278L319 238L342 207Z"
                      fill="#292033" transform="translate(10 10)"/>
                <path d="M318 171C267 102 169 135 174 214C178 273 241 309 291 358L276 283L314 239L287 207Z"
                      fill="#ffc6a9"/>
                <path d="M337 166C403 113 469 167 449 232C437 278 382 313 325 360L351 278L319 238L342 207Z"
                      fill="#ffb49f"/>
                <path d="M337 166C403 113 469 167 449 232C437 278 382 313 325 360L351 278L319 238L342 207Z"
                      fill="url(#heart-dots)" stroke="none"/>
                <path d="M200 205Q199 161 244 157" stroke="#fff0d4" strokeWidth="9"/>
                <ellipse cx="246" cy="221" rx="7" ry="13" fill="#292033" stroke="none"/>
                <path d="M374 216Q386 201 398 215" fill="none" strokeWidth="6"/>
                <path d="M259 260Q271 273 283 259M355 260Q366 273 378 258" fill="none" strokeWidth="3"/>
                <g transform="rotate(-20 318 263)">
                    <rect x="282" y="248" width="77" height="29" rx="10" fill="#ffe4a0" strokeWidth="3"/>
                    <rect x="306" y="251" width="28" height="23" rx="4" fill="#f3c474" stroke="none"/>
                    <path d="M292 258V259M292 266V267M349 258V259M349 266V267" strokeWidth="3"/>
                </g>
            </g>
            <g stroke="#292033" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M233 400V366Q233 319 277 319Q321 319 321 366V400L307 391L292 401L277 392L262 401L248 392Z"
                      fill="#fff9e9"/>
                <ellipse cx="262" cy="356" rx="4" ry="6" fill="#292033"/>
                <ellipse cx="291" cy="356" rx="4" ry="6" fill="#292033"/>
                <path d="M268 374Q277 382 286 374" fill="none" strokeWidth="3"/>
                <path d="M234 367Q201 362 199 338M320 367Q347 364 360 337" fill="none"/>
                <path d="M190 334L197 341L207 333M352 332L360 341L369 332" fill="none"/>
                <path d="M267 403L260 420M291 403L298 420"/>
                <path d="M250 421H265M294 421H309"/>
            </g>
            <g fill="#292033" fontFamily="Arial,sans-serif" textAnchor="middle">
                <text x="318" y="465" fontSize="16" fontWeight="700" letterSpacing="3">ALL FEELINGS WELCOME.</text>
                <text x="318" y="491" fontSize="13">A little bruised. Still a whole lot of heart.</text>
            </g>
            <path className="heartbeat-line" d="M157 526H242L253 515L264 536L278 505L294 543L309 519L320 526H478"
                  fill="none" stroke="#7042d7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            <path
                d="M27 557C-8 521 22 510 37 543C53 581 82 535 57 528C25 518 37 589 82 572C122 557 82 511 72 544C62 574 118 591 134 555C151 520 107 516 110 552C112 575 143 578 158 564"
                fill="none" stroke="#292033" strokeWidth="13" strokeLinecap="round"/>
            <path
                d="M27 557C-8 521 22 510 37 543C53 581 82 535 57 528C25 518 37 589 82 572C122 557 82 511 72 544C62 574 118 591 134 555C151 520 107 516 110 552C112 575 143 578 158 564"
                fill="none" stroke="#c5a6ed" strokeWidth="6" strokeLinecap="round"/>
        </svg>
    </div>
}
