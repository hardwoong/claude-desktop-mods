// 서울 시간대(12-01 v7): 지금 서울 테마 그림(밤)이 메인, 그 그림을 GPT 로 바꾼 아침·노을과 함께 세 단계.
//   사용량 0~33% 아침 → 33~66% 노을 → 66~100% 밤(원래 그림). 사용자 "서울 테마 원본이 밤이겠지 저거 기준으로 아침, 노을, 밤"
import { SEOUL_DAY } from './seoul_day'
import { SEOUL_DUSK } from './seoul_dusk'
import { SEOUL_NIGHT } from './seoul_night'

export type SeoulStage = 'day' | 'dusk' | 'night'
export const seoulAt = (w: number): { stage: SeoulStage; svg: string } => {
  const stage: SeoulStage = w < 1 / 3 ? 'day' : w < 2 / 3 ? 'dusk' : 'night'
  return { stage, svg: stage === 'day' ? SEOUL_DAY : stage === 'dusk' ? SEOUL_DUSK : SEOUL_NIGHT }
}
