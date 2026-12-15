import type { Daypart } from '../../domain/home'
import type { Place } from '../../domain/level'
import { OFFICE, SKY } from './scenePalette'

const SVG = 'absolute right-0 bottom-0 max-[430px]:right-auto max-[430px]:left-[max(0px,calc(100%-390px))]'

/** ฉากหัวหน้าหลัก เต็มความกว้างจอ: โรงงานหรือออฟฟิศ เปลี่ยนตามเวลา (ตกแต่งล้วน) */
export function Scene({ place, time }: { place: Place; time: Daypart }) {
  return place === 'office' ? <Office time={time} /> : <Factory time={time} />
}

function Factory({ time }: { time: Daypart }) {
  const c = SKY[time]
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-43 overflow-hidden" style={{ background: c.sky }}>
    <svg aria-hidden="true" width="390" height="172" viewBox="0 0 390 172" className={SVG}>
      <circle cx={c.orbX} cy={c.orbY} r="19" fill={c.orb} />
      <g fill="#E6EAF2" opacity={c.starOp}>
      <circle cx="22" cy="100" r="1.6" />
      <circle cx="96" cy="14" r="1.4" />
      <circle cx="128" cy="112" r="1.6" />
      <circle cx="214" cy="12" r="1.6" />
      <circle cx="186" cy="98" r="1.3" />
      <circle cx="378" cy="66" r="1.6" />
      <circle cx="372" cy="92" r="1.4" />
      </g>
      <g fill={c.cloud}>
      <path d="M28 128a10 10 0 0 1 1-20a15 15 0 0 1 28-5a12 12 0 0 1 19 9a8 8 0 0 1-1 16z" />
      <path d="M140 116a7 7 0 0 1 1-14a10 10 0 0 1 19-3a8 8 0 0 1 13 6a5.500 5.500 0 0 1-1 11z" />
      </g>
      <g fill={c.smoke}>
      <circle cx="306" cy="92" r="6" />
      <circle cx="315" cy="84" r="8" />
      <circle cx="327" cy="77" r="10" />
      </g>
      <g fill={c.fac}>
      <path d="M300 100h12l2 72h-16z" />
      <path d="M210 172v-34l26-16v16l26-16v16l26-16v50z" />
      <path d="M288 136h74v36h-74z" />
      </g>
      <g fill={c.win}>
      <path d="M220 146h12v10h-12zM240 146h12v10h-12zM260 146h12v10h-12zM322 146h10v10h-10zM340 146h10v10h-10z" />
      </g>
    </svg>
    </div>
  )
}

function Office({ time }: { time: Daypart }) {
  const c = OFFICE[time]
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-43 overflow-hidden" style={{ background: c.oWall }}>
      <span className="absolute inset-x-0 bottom-0 h-3.5" style={{ background: c.oFloor }} />
    <svg aria-hidden="true" width="390" height="172" viewBox="0 0 390 172" className={SVG}>
      <path fill={c.oFloor} d="M0 158h390v14H0z" />
      <path fill={c.oFrame} d="M18 88h160v60H18z" />
      <path fill={c.oSky} d="M22 92h152v52H22z" />
      <circle cx={c.oOrbX} cy={c.oOrbY} r="9" fill={c.orb} />
      <path fill={c.oCity} d="M22 144v-20h14v-10h16v16h12v-24h18v18h14v-8h16v12h12v-20h16v14h14v-8h20v30z" />
      <path fill={c.oFrame} d="M71 88h4v60h-4zM122 88h4v60h-4zM14 147h168v5H14z" />
      <circle cx="204" cy="106" r="13" fill={c.oFrame} />
      <circle cx="204" cy="106" r="10" fill="#FBFCFE" />
      <path d="M204 106v-5" stroke="#1F2A40" strokeWidth="2" strokeLinecap="round" transform={`rotate(${c.oHour} 204 106)`} />
      <path d="M204 106v-8" stroke="#1F2A40" strokeWidth="1.5" strokeLinecap="round" />
      <path fill={c.oGlow} d="M338 104l-22 32h44z" />
      <g fill={c.oDesk}>
      <path d="M226 136h148v6H226z" />
      <path d="M234 142h6v20h-6zM360 142h6v20h-6zM326 142h34v14h-34z" />
      </g>
      <g fill={c.oDark}>
      <path d="M262 98h52a3 3 0 0 1 3 3v28a3 3 0 0 1-3 3h-52a3 3 0 0 1-3-3v-28a3 3 0 0 1 3-3zM284 132h8v4h-8zM278 134h20v2h-20z" />
      <path d="M328 104a10 10 0 0 1 20 0zM337 104h2v30h-2zM331 134h14v2h-14z" />
      </g>
      <path fill={c.oScreen} d="M263 102h50v26h-50z" />
      <path fill={c.oDark} opacity="0.350" d="M268 107h24v3h-24zM268 113h34v3h-34zM268 119h18v3h-18z" />
      <path fill="#F2A35E" d="M238 124h12v10a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2zM250 126h3a3 3 0 0 1 0 7h-3v-2h3a1 1 0 0 0 0-3h-3z" />
    </svg>
    </div>
  )
}
