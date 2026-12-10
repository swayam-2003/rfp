import type { LucideIcon } from 'lucide-react'
import {
  BookOpen,
  CircleHelp,
  Crown,
  FileStack,
  Home,
  ScrollText,
  Settings,
  Users,
} from 'lucide-react'

export type NavItem = {
  title: string
  shortTitle?: string
  href: string
  icon: LucideIcon
  children?: { title: string; href: string }[]
}

/** Same primary nav as classic XpediOo RFP Studio (`Sidebar.jsx`). */
export const mainNav: NavItem[] = [
  { title: 'Home', href: '/', icon: Home },
  { title: 'All RFPs', shortTitle: 'RFPs', href: '/rfps', icon: FileStack },
  { title: 'Knowledge hub', shortTitle: 'Knowledge', href: '/knowledge', icon: BookOpen },
  { title: 'Assignments', shortTitle: 'Assign', href: '/assignments', icon: Users },
  { title: 'Help', href: '/help', icon: CircleHelp },
  { title: 'Leadership', href: '/leadership', icon: Crown },
  { title: 'Settings', href: '/settings', icon: Settings },
  { title: 'Audit trail', shortTitle: 'Audit', href: '/audit', icon: ScrollText },
]