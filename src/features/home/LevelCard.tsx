import { useEffect } from 'react'
import { Link } from 'react-router'
import { IconChevronRight } from '../../components/icons'
import { titleOf, type Level } from '../../domain/level'
import { MyAvatar } from '../avatar/AvatarView'
import LevelRing, { LevelBadge } from '../level/LevelRing'
import NewTitle from '../level/NewTitle'
import { useLevel, useSeenLevel } from '../level/useLevel'

/** การ์ด Level ในหน้าหลัก แตะเพื่อดูรายละเอียด */
export default function LevelCard() {
  const level = useLevel()
  return level ? <View level={level} /> : null
}

function View({ level: l }: { level: Level }) {
  const { seen, remember, markSeen } = useSeenLevel(l.level)
  const up = l.level > seen
  const newTitle = up && titleOf(seen) !== l.name
  // เลื่อน Level ธรรมดาเกิดบ่อย บอกในการ์ดรอบเดียว · ได้ชื่อใหม่ขึ้นเต็มจอจนกว่าจะปิด
  const quietUp = up && !newTitle
  useEffect(() => {
    if (quietUp) remember()
  })

  return (
    <>
      <Link to="/level" className="flex items-center gap-3.5 rounded-[20px] border-[1.5px] border-sage-600 bg-card py-3.5 pr-3 pl-3.5">
        <LevelRing size={76} stroke={7} color={l.color} progress={l.progress}>
          <MyAvatar size={58} />
        </LevelRing>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <LevelBadge level={l.level} color={l.color} className="rounded-lg px-2 text-sm leading-[26px]" />
            <span className="text-lg font-bold">{l.name}</span>
          </span>
          <span className="text-[15px] text-ink-2" role={quietUp ? 'status' : undefined}>
            {quietUp
              ? `เลื่อนเป็น Lv.${l.level} แล้ว`
              : l.left === null
                ? 'Level สูงสุดแล้ว'
                : `อีก ${l.left.toLocaleString('en-US')} แต้มถึง Lv.${l.level + 1}`}
          </span>
        </span>
        <IconChevronRight className="shrink-0 text-sage-700" />
      </Link>
      {newTitle && <NewTitle level={l} onClose={markSeen} />}
    </>
  )
}
