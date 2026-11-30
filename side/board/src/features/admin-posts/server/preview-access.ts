/** 인증 도입 전 개발용 미리보기의 접근 범위입니다. */
export function isAdminPreviewEnabled() {
  return process.env.NODE_ENV === 'development' || process.env.BOARD_BO_PREVIEW === '1'
}
