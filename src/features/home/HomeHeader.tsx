import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useEntryQuery } from '../../data/queries'
import type { ISODate } from '../../domain/dates'
import { daypartOf, greeting } from '../../domain/home'
import { titleFor, titleOf, type Level } from '../../domain/level'
import { useIsDark } from '../../lib/theme'
import { usePlace } from '../../lib/usePlace'
import { MyAvatar } from '../avatar/AvatarView'
import LevelRing from '../level/LevelRing'
import NewTitle from '../level/NewTitle'
import { useSeenLevel } from '../level/useLevel'
import { Scene } from './Scene'
import { sceneInk } from './scenePalette'

type Props = { name: string; level: Level; today: ISODate; isPayday: boolean; isNew: boolean }

/** หัวหน้าหลัก: ฉากตามเวลา คำทักทาย และ Level · แตะเพื่อดูเส้นทาง */
export default function HomeHeader({ name, level: l, today, isPayday, isNew }: Props) {
  const entry = useEntryQuery(today).data
  const [place] = usePlace()
  const dark = useIsDark()
  const [hour] = useState(() => new Date().getHours())
  const time = dark ? 'night' : daypartOf(hour)

  const { seen, remember, markSeen } = useSeenLevel(l.level)
  const up = l.level > seen
  const newTitle = up && titleOf(seen) !== l.name
  // เลื่อน Level ธรรมดาเกิดบ่อย บอกในหัวรอบเดียว · ได้ฉายาใหม่ขึ้นเต็มจอจนกว่าจะปิด
  const quietUp = up && !newTitle
  useEffect(() => {
    if (quietUp) remember()
  })

  return (
    <>
      <Scene place={place} time={time} />
      <Link to="/level" data-no-press style={{ color: sceneInk(place, time) }} className="relative flex h-38 items-start gap-3.5">
        <LevelRing size={60} stroke={5} progress={l.progress}>
          <MyAvatar size={46} />
        </LevelRing>
        <div className="min-w-0 flex-1 pt-0.5 pr-10 max-[360px]:pr-0">
          <h1 className="text-[23px] max-[360px]:text-xl leading-snug font-bold break-words">{greeting({ name, hour, today, entry, isPayday, isNew })}</h1>
          <span className="block text-[15px] max-[360px]:text-sm" role={quietUp ? 'status' : undefined}>
            Lv.{l.level} {titleFor(l.name, place)} · {quietUp ? 'เลื่อน Level แล้ว' : l.left === null ? 'Level สูงสุดแล้ว' : `อีก ${l.left.toLocaleString('en-US')} แต้มถึง Lv.${l.level + 1}`}
          </span>
        </div>
      </Link>
      {newTitle && <NewTitle level={l} onClose={markSeen} />}
    </>
  )
}
