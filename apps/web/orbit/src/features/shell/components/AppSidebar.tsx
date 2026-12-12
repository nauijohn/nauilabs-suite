import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
} from '@nauilabs/ui/components/sidebar'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronsUpDownIcon, PlusIcon } from 'lucide-react'

import { Monogram } from '#components/Monogram'
import { OrbitMark } from '#components/OrbitMark'

import { DESTINATIONS, focusComposer } from './navigation'
import { UserMenu, type You } from './UserMenu'

/**
 * The app's sidebar on tablets and up: shadcn's floating Sidebar as a glass
 * card at the window's left edge, like the other panes. It folds down to icons (the trigger, the edge rail
 * or ⌘/Ctrl+B), where each row names itself in a tooltip.
 */
export function AppSidebar({ you }: { you: You }) {
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <Sidebar
      variant="floating"
      collapsible="icon"
      className="*:data-[slot=sidebar-inner]:glass *:data-[slot=sidebar-inner]:rounded-xl *:data-[slot=sidebar-inner]:ring-0"
    >
      <SidebarHeader className="flex-row items-center justify-between gap-2 px-3 pt-4 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:px-2">
        <OrbitMark byline wordmarkClassName="group-data-[collapsible=icon]:hidden" />
        <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu aria-label="Main" className="gap-1">
              {DESTINATIONS.map(({ label, icon, to }) => (
                <SidebarMenuItem key={label}>
                  {to ? (
                    <SidebarMenuButton
                      tooltip={label}
                      isActive={pathname === to}
                      className="h-10 gap-3 font-semibold data-active:font-semibold data-active:shadow-[inset_2px_0_0_var(--bronze)]"
                      render={<Link to={to} />}
                    >
                      {icon}
                      <span>{label}</span>
                    </SidebarMenuButton>
                  ) : (
                    <>
                      <SidebarMenuButton
                          aria-disabled
                        aria-label={`${label}, coming soon`}
                        className="h-10 gap-3 font-semibold text-muted-foreground aria-disabled:opacity-70"
                      >
                        {icon}
                        <span>{label}</span>
                      </SidebarMenuButton>
                      <SidebarMenuBadge className="top-2.5! font-mono text-[0.625rem] font-normal text-muted-foreground">
                        soon
                      </SidebarMenuBadge>
                    </>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Launch"
                  onClick={focusComposer}
                  className="h-10 justify-center bg-primary font-bold text-primary-foreground hover:bg-primary/85 hover:text-primary-foreground active:bg-primary/85 active:text-primary-foreground"
                >
                  <PlusIcon />
                  <span>Launch</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <UserMenu
              you={you}
              side="top"
              align="start"
              trigger={<SidebarMenuButton size="lg" aria-label={`Account: ${you.name}`} className="gap-2.5" />}
            >
              <Monogram size="sm" initials={you.initials} className="group-data-[collapsible=icon]:mx-auto" />
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate font-semibold">{you.name}</span>
                <span className="truncate font-mono text-xs text-muted-foreground">{you.email}</span>
              </span>
              <ChevronsUpDownIcon className="text-muted-foreground" />
            </UserMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
