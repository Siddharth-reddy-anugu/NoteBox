import {
  Backpack,
  BookOpen,
  CalendarDays,
  Gift,
  PenTool,
  Palette,
  Ruler,
  Sparkles,
  StickyNote,
} from 'lucide-react'
import type { ComponentType } from 'react'

type Icon = ComponentType<{ className?: string }>

export const CATEGORY_ICONS: Record<string, Icon> = {
  'All Products': Sparkles,
  Notebooks: BookOpen,
  'Pens & Pencils': PenTool,
  'Art Supplies': Palette,
  Planners: CalendarDays,
  'Desk & Tools': Ruler,
  'Paper & Notes': StickyNote,
  'Bags & Cases': Backpack,
  'Gift Sets': Gift,
}

export const categoryIcon = (name: string): Icon => CATEGORY_ICONS[name] ?? Sparkles
