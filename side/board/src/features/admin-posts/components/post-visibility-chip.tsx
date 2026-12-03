'use client'

import Chip from '@mui/material/Chip'
import { Eye, EyeOff } from 'lucide-react'
import type { StoredPost } from '@/domain/posts/model'
import { visibilityLabels } from '../visibility'

export function PostVisibilityChip({ visibility }: { visibility: StoredPost['visibility'] }) {
  const hidden = visibility === 'hidden'
  return (
    <Chip
      label={visibilityLabels[visibility]}
      size="small"
      icon={hidden ? <EyeOff size={14} /> : <Eye size={14} />}
      sx={{
        fontWeight: 700,
        px: 0.5,
        bgcolor: hidden ? '#fff3df' : '#e6f5ed',
        color: hidden ? '#8a4b08' : '#146c43',
        '& .MuiChip-icon': { color: 'inherit' }
      }}
    />
  )
}
