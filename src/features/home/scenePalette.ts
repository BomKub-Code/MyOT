import type { Daypart } from '../../domain/home'
import type { Place } from '../../domain/level'

/** โรงงาน: ท้องฟ้า ดวงอาทิตย์/ดวงจันทร์ เมฆ และตัวอาคาร */
export const SKY = {
  morning: { sky: '#C9DAEA', skyInk: '#1F2A40', orb: '#F3C877', orbX: 184, orbY: 158, cloud: '#FFFFFF', smoke: '#EEF3F8', fac: '#8396B2', win: '#E8EFF6', starOp: 0 },
  afternoon: { sky: '#B7CBE2', skyInk: '#1F2A40', orb: '#F7DE9C', orbX: 364, orbY: 24, cloud: '#F4F8FC', smoke: '#E3EBF4', fac: '#7288A8', win: '#DCE7F2', starOp: 0 },
  evening: { sky: '#9AA7C2', skyInk: '#1F2A40', orb: '#F2A35E', orbX: 184, orbY: 160, cloud: '#B9C3D7', smoke: '#B4BED3', fac: '#4B5976', win: '#F6CF8E', starOp: 0 },
  night: { sky: '#26324B', skyInk: '#FFFFFF', orb: '#E6EAF2', orbX: 348, orbY: 34, cloud: '#3A4866', smoke: '#44527099', fac: '#121A2B', win: '#F6CF8E', starOp: 1 },
} satisfies Record<Daypart, object>

/** ออฟฟิศ: ผนัง หน้าต่าง โต๊ะ และเข็มนาฬิกา */
export const OFFICE = {
  morning: { oWall: '#DCE4EE', oInk: '#1F2A40', oFloor: '#B9C5D6', oFrame: '#FBFCFE', oSky: '#B9D3EA', orb: '#F3C877', oOrbX: 48, oOrbY: 110, oCity: '#8FA6C2', oHour: 240, oGlow: '#FFFFFF00', oDesk: '#A08672', oDark: '#46546E', oScreen: '#E8F0F8' },
  afternoon: { oWall: '#D5DDE8', oInk: '#1F2A40', oFloor: '#B0BCCE', oFrame: '#FBFCFE', oSky: '#9DC0E2', orb: '#F7DE9C', oOrbX: 98, oOrbY: 104, oCity: '#7C95B4', oHour: 90, oGlow: '#FFFFFF00', oDesk: '#A08672', oDark: '#46546E', oScreen: '#E8F0F8' },
  evening: { oWall: '#B4BCCD', oInk: '#1F2A40', oFloor: '#8E98AE', oFrame: '#DDE2EC', oSky: '#E39A6B', orb: '#F9D08A', oOrbX: 148, oOrbY: 116, oCity: '#5A6784', oHour: 180, oGlow: '#FFE3B866', oDesk: '#7C6656', oDark: '#36425A', oScreen: '#D5E3F2' },
  night: { oWall: '#2E3850', oInk: '#FFFFFF', oFloor: '#1D2538', oFrame: '#4A5670', oSky: '#141C2E', orb: '#E6EAF2', oOrbX: 152, oOrbY: 104, oCity: '#2B3650', oHour: 330, oGlow: '#FFD99A59', oDesk: '#5B4A42', oDark: '#0F1626', oScreen: '#BCD3EA' },
} satisfies Record<Daypart, object>

/** สีตัวหนังสือบนฉาก */
export const sceneInk = (place: Place, time: Daypart): string => (place === 'office' ? OFFICE[time].oInk : SKY[time].skyInk)
