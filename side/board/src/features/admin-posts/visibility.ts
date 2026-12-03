export const visibilityLabels = { public: '공개', hidden: '숨김' } as const
export const visibilityOptions = [
  { value: 'all', label: '전체' },
  { value: 'public', label: visibilityLabels.public },
  { value: 'hidden', label: visibilityLabels.hidden }
] as const
