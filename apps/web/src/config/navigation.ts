import type { LucideIcon } from 'lucide-react'
import {
  Bell,
  Bot,
  BookOpen,
  FileSearch,
  FileStack,
  FolderTree,
  Kanban,
  LayoutDashboard,
  Search,
  Settings,
  Star,
  Users,
} from 'lucide-react'

export type NavItem = {
  title: string
  shortTitle?: string
  href: string
  icon: LucideIcon
  children?: { title: string; href: string }[]
}

export const mainNav: NavItem[] = [
  { title: 'Dashboard', href: '/', icon: LayoutDashboard },
  { title: 'Category Hub', shortTitle: 'Category', href: '/categories', icon: FolderTree },
  {
    title: 'RFPs',
    shortTitle: 'RFPs',
    href: '/rfps',
    icon: FileStack,
    children: [
      { title: 'All RFPs', href: '/rfps' },
      { title: 'Local library', href: '/rfps/library' },
      { title: 'Upload', href: '/rfps/upload' },
    ],
  },
  { title: 'Knowledge Hub', shortTitle: 'Knowledge', href: '/knowledge', icon: BookOpen },
  { title: 'Documents', href: '/documents', icon: FileSearch },
  { title: 'Search', href: '/search', icon: Search },
  { title: 'Assistant', shortTitle: 'Chat', href: '/assistant', icon: Bot },
  { title: 'Pipeline', href: '/pipeline', icon: Kanban },
  { title: 'Assignments', shortTitle: 'Assign', href: '/assignments', icon: Users },
  { title: 'Reviews', href: '/reviews', icon: Star },
  {
    title: 'Settings',
    href: '/settings',
    icon: Settings,
    children: [
      { title: 'General', href: '/settings' },
      { title: 'AI & models', href: '/settings/ai' },
    ],
  },
  { title: 'Notifications', shortTitle: 'Alerts', href: '/notifications', icon: Bell },
]