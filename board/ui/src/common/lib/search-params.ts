export type SearchParamValue = string | string[] | undefined

/** 반복된 검색 매개변수는 첫 번째 값을 사용합니다. */
export function firstSearchParam(value: SearchParamValue) {
  return Array.isArray(value) ? value[0] : value
}
