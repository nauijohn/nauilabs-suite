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
  SidebarTrigger,
} from '@nauilabs/ui/components/sidebar'
import { cn } from '@nauilabs/ui/lib/utils'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronsUpDownIcon, PlusIcon } from 'lucide-react'

import { Monogram } from '#components/Monogram'
import { OrbitMark } from '#components/OrbitMark'

import { DESTINATIONS, focusComposer, isHere } from './navigation'
import { UserMenu, type You } from './UserMenu'

/** One curve and one length for everything that moves when the sidebar folds. */
const EASE = 'duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none'
const LABEL = 'transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0 motion-reduce:transition-none'


/**
 * The app's sidebar on tablets and up: shadcn's floating Sidebar as a glass
 * card at the window's left edge, like the other panes. It folds down to icons
 * (the trigger or ⌘/Ctrl+B), where each row names itself in a tooltip.
 *
 * Folding is one movement: the card, its rows and the header all ease on the
 * same curve, labels fade rather than get cut off, and nothing changes layout
 * part-way (the trigger slides under the mark instead of the header re-flowing).
 */
export function AppSidebar({ you }: { you: You }) {
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <Sidebar
      variant="floating"
      collapsible="icon"
      className={cn(EASE, '*:data-[slot=sidebar-inner]:glass *:data-[slot=sidebar-inner]:rounded-xl *:data-[slot=sidebar-inner]:ring-0')}
    >
      <SidebarHeader
        className={cn('relative overflow-hidden px-3 pt-4 transition-[padding] group-data-[collapsible=icon]:pb-11', EASE)}
      >
        <OrbitMark byline wordmarkClassName={cn('whitespace-nowrap', LABEL)} />
        <SidebarTrigger
          className={cn(
            'absolute top-[1.125rem] right-3 text-muted-foreground transition-[top,color,background-color] group-data-[collapsible=icon]:top-14 hover:text-foreground',
            EASE,
          )}
        />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu aria-label="Main" className="gap-1">
              {DESTINATIONS.map(({ label, icon, to, within }) => (
                <SidebarMenuItem key={label}>
                  {to ? (
                    <SidebarMenuButton
                      tooltip={label}
                      isActive={isHere({ label, icon, to, within }, pathname)}
                      className={cn('h-10 gap-3 font-semibold data-active:font-semibold data-active:shadow-[inset_2px_0_0_var(--bronze)]', EASE)}
                      render={<Link to={to} />}
                    >
                      {icon}
                      <span className={LABEL}>{label}</span>
                    </SidebarMenuButton>
                  ) : (
                    <>
                      <SidebarMenuButton
                        aria-disabled
                        aria-label={`${label}, coming soon`}
                        className={cn('h-10 gap-3 font-semibold text-muted-foreground aria-disabled:opacity-70', EASE)}
                      >
                        {icon}
                        <span className={LABEL}>{label}</span>
                      </SidebarMenuButton>
                      <SidebarMenuBadge className="top-2.5! font-mono text-[0.625rem] font-normal text-muted-foreground duration-300 group-data-[state=expanded]:animate-in group-data-[state=expanded]:fade-in motion-reduce:animate-none">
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
                  className={cn(
                    'h-10 justify-center bg-primary font-bold text-primary-foreground hover:bg-primary/85 hover:text-primary-foreground active:bg-primary/85 active:text-primary-foreground',
                    EASE,
                  )}
                >
                  <PlusIcon />
                  <span className={LABEL}>Launch</span>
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
              trigger={<SidebarMenuButton size="lg" aria-label={`Account: ${you.name}`} className={cn('gap-2.5', EASE)} />}
            >
              <Monogram size="sm" tone={you.tone} initials={you.initials} className="group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-7" />
              <span className={cn('grid min-w-0 flex-1 leading-tight', LABEL)}>
                <span className="truncate font-semibold">{you.name}</span>
                <span className="truncate font-mono text-xs text-muted-foreground">{you.handle}</span>
              </span>
              <ChevronsUpDownIcon className={cn('text-muted-foreground', LABEL)} />
            </UserMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
