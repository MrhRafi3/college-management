'use client';

import {
  Activity,
  Award,
  BarChart3,
  Building2,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  LogIn,
  LogOut,
  Menu,
  Search,
  Settings,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { proxyFetch, type AuthMePayload } from '@/lib/proxy-client';

interface NavItem {
  label: string;
  href: string;
  section: 'core' | 'operations' | 'admin';
  requiredPermission?: string;
  icon:
    | 'activity'
    | 'students'
    | 'verify'
    | 'academics'
    | 'teachers'
    | 'routine'
    | 'notices'
    | 'attendance'
    | 'assignments'
    | 'results'
    | 'reports'
    | 'settings';
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', href: '/dashboard', section: 'core', icon: 'activity' },
  {
    label: 'Students',
    href: '/students',
    section: 'core',
    requiredPermission: 'student.verify',
    icon: 'students',
  },
  {
    label: 'Verification Queue',
    href: '/verifications',
    section: 'core',
    requiredPermission: 'student.verify',
    icon: 'verify',
  },
  {
    label: 'Teachers',
    href: '/teachers',
    section: 'core',
    requiredPermission: 'teacher.manage',
    icon: 'teachers',
  },
  {
    label: 'Academics',
    href: '/academics',
    section: 'core',
    requiredPermission: 'academic.structure.manage',
    icon: 'academics',
  },
  {
    label: 'Routine',
    href: '/routine',
    section: 'operations',
    icon: 'routine',
  },
  {
    label: 'Notices',
    href: '/notices',
    section: 'operations',
    icon: 'notices',
  },
  {
    label: 'Attendance',
    href: '/attendance',
    section: 'operations',
    icon: 'attendance',
  },
  {
    label: 'Assignments',
    href: '/assignments',
    section: 'operations',
    icon: 'assignments',
  },
  {
    label: 'Results',
    href: '/results',
    section: 'operations',
    icon: 'results',
  },
  {
    label: 'Reports',
    href: '/reports',
    section: 'admin',
    icon: 'reports',
  },
  {
    label: 'Settings',
    href: '/settings',
    section: 'admin',
    icon: 'settings',
  },
];

export interface AdminSessionContextValue {
  authenticated: boolean;
  sessionChecked: boolean;
  user: AuthMePayload['user'] | null;
  hasPermission: (permission: string) => boolean;
}

const AdminSessionContext = createContext<AdminSessionContextValue>({
  authenticated: false,
  sessionChecked: false,
  user: null,
  hasPermission: () => true,
});

export function useAdminSession() {
  return useContext(AdminSessionContext);
}

function NavIcon({ icon }: { icon: NavItem['icon'] }) {
  switch (icon) {
    case 'activity':
      return <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'students':
      return <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'verify':
      return <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'academics':
      return <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'teachers':
      return <Users className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'routine':
      return <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'notices':
      return <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'attendance':
      return <CheckSquare className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'assignments':
      return <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'results':
      return <Award className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'reports':
      return <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'settings':
      return <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState<boolean>(false);
  const [sessionChecked, setSessionChecked] = useState<boolean>(false);
  const [user, setUser] = useState<AuthMePayload['user'] | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [activeCommandIndex, setActiveCommandIndex] = useState(0);
  const commandInputRef = useRef<HTMLInputElement>(null);
  const commandTriggerRef = useRef<HTMLButtonElement>(null);
  const commandWasOpenRef = useRef(false);

  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandQuery('');
        setActiveCommandIndex(0);
        setCommandOpen(true);
      } else if (event.key === 'Escape') {
        setCommandOpen(false);
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (commandOpen) {
      commandInputRef.current?.focus();
      commandWasOpenRef.current = true;
    } else if (commandWasOpenRef.current) {
      commandTriggerRef.current?.focus();
      commandWasOpenRef.current = false;
    }
  }, [commandOpen]);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/auth/session', { method: 'GET', cache: 'no-store' })
      .then(async (res) => {
        if (cancelled) return;
        setAuthenticated(res.ok);
        setSessionChecked(true);
        if (res.ok) {
          const me = await proxyFetch<AuthMePayload>('auth/me').catch(() => null);
          if (!cancelled && me?.success && me.data?.user) {
            setUser(me.data.user);
          }
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthenticated(false);
          setSessionChecked(true);
          setUser(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST', cache: 'no-store' }).catch(() => null);
    setAuthenticated(false);
    setUser(null);
    router.push('/login');
  }

  function hasPermission(permission: string): boolean {
    if (!user) return true;
    return user.permissions.includes(permission) || user.roles.includes('SUPER_ADMIN');
  }

  const sections: Array<{ id: NavItem['section']; title: string }> = [
    { id: 'core', title: 'Core Management' },
    { id: 'operations', title: 'Academic Operations' },
    { id: 'admin', title: 'System' },
  ];
  const commandItems = NAV_ITEMS.filter(
    (item) => !item.requiredPermission || hasPermission(item.requiredPermission),
  ).filter((item) => item.label.toLowerCase().includes(commandQuery.trim().toLowerCase()));

  function selectCommand(index: number) {
    const item = commandItems[index];
    if (!item) return;
    setCommandOpen(false);
    router.push(item.href);
  }

  function handleCommandKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' && commandItems.length > 0) {
      event.preventDefault();
      setActiveCommandIndex((index) => (index + 1) % commandItems.length);
    } else if (event.key === 'ArrowUp' && commandItems.length > 0) {
      event.preventDefault();
      setActiveCommandIndex((index) => (index - 1 + commandItems.length) % commandItems.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      selectCommand(activeCommandIndex);
    }
  }

  function handleCommandDialogKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== 'Tab') return;
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'input:not(:disabled), button:not(:disabled)',
    );
    const first = focusable.item(0);
    const last = focusable.item(focusable.length - 1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <AdminSessionContext.Provider value={{ authenticated, sessionChecked, user, hasPermission }}>
      <div className="min-h-screen bg-[var(--saic-surface-muted)] text-[var(--saic-ink)] lg:flex">
        {drawerOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          aria-label="Primary sidebar"
          className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[var(--saic-border)] bg-[#fbf8ed]/90 shadow-[8px_0_30px_rgba(71,60,51,.04)] backdrop-blur-xl transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-[var(--saic-border)] px-5">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#65783d] text-white shadow-sm">
                  <GraduationCap className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold tracking-tight text-slate-900">SAIC CAMPUS</p>
                  <p className="text-xs text-slate-500">Administration</p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Admin navigation" className="flex-1 space-y-4 overflow-y-auto p-3">
            {sections.map((section) => {
              const items = NAV_ITEMS.filter(
                (item) =>
                  item.section === section.id &&
                  (!item.requiredPermission || hasPermission(item.requiredPermission)),
              );
              if (items.length === 0) return null;

              return (
                <div key={section.id} className="space-y-1">
                  <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    {section.title}
                  </p>
                  {items.map((item) => {
                    const isCurrent =
                      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isCurrent
                            ? 'border-l-2 border-[#65783d] bg-[#e8eddc] text-[#473c33]'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <NavIcon icon={item.icon} />
                          <span>{item.label}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          <div className="border-t border-[var(--saic-border)] p-4 text-xs leading-5 text-slate-500">
            SAIC Institute of Management and Technology
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--saic-border)] bg-[#fbf8ed]/85 px-4 backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen((open) => !open)}
                aria-label="Toggle navigation menu"
                aria-expanded={drawerOpen}
                className="rounded-md border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                SAIC Administration
              </span>
              <button
                ref={commandTriggerRef}
                type="button"
                onClick={() => {
                  setCommandQuery('');
                  setActiveCommandIndex(0);
                  setCommandOpen(true);
                }}
                aria-haspopup="dialog"
                aria-expanded={commandOpen}
                aria-label="Search pages (Ctrl K)"
                className="inline-flex h-9 w-9 items-center justify-center gap-2 rounded-lg border border-[var(--saic-border-strong)] bg-white/75 text-xs text-slate-500 shadow-sm hover:border-[var(--saic-sage)] hover:text-slate-700 sm:h-auto sm:w-auto sm:px-3 sm:py-2"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Search pages</span>
                <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[10px] text-slate-500 sm:inline">
                  Ctrl K
                </kbd>
              </button>
            </div>

            {authenticated ? (
              <div className="flex items-center gap-3">
                {user && (
                  <Link
                    href="/settings"
                    className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 sm:inline-flex"
                  >
                    <UserCircle2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span className="font-medium text-slate-900">{user.fullName}</span>
                    <span className="text-slate-500">({user.roles.join(', ')})</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </Link>
            )}
          </header>

          {commandOpen && (
            <div
              className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/35 px-4 pt-[12vh] backdrop-blur-[2px]"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setCommandOpen(false);
              }}
            >
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="command-title"
                onKeyDown={handleCommandDialogKeyDown}
                className="saic-page-enter w-full max-w-xl overflow-hidden rounded-2xl border border-white/70 bg-[#fffdf7] shadow-[0_24px_80px_rgba(35,30,24,.24)]"
              >
                <h2 id="command-title" className="sr-only">Search administration pages</h2>
                <div className="flex items-center gap-3 border-b border-[var(--saic-border)] px-4">
                  <Search className="h-5 w-5 shrink-0 text-[var(--saic-sage-dark)]" aria-hidden="true" />
                  <input
                    ref={commandInputRef}
                    type="search"
                    value={commandQuery}
                    onChange={(event) => {
                      setCommandQuery(event.target.value);
                      setActiveCommandIndex(0);
                    }}
                    onKeyDown={handleCommandKeyDown}
                    aria-label="Search pages"
                    aria-controls="command-results"
                    aria-activedescendant={
                      commandItems[activeCommandIndex]
                        ? `command-option-${commandItems[activeCommandIndex].href.slice(1).replaceAll('/', '-') || 'overview'}`
                        : undefined
                    }
                    placeholder="Find a page…"
                    className="h-14 min-w-0 flex-1 border-0 bg-transparent text-sm outline-none focus:border-0 focus:ring-0"
                  />
                  <kbd className="rounded border border-slate-200 px-1.5 py-1 text-[10px] text-slate-500">ESC</kbd>
                </div>
                <div
                  id="command-results"
                  role="listbox"
                  aria-label="Pages"
                  className="max-h-[min(60vh,26rem)] overflow-y-auto p-2"
                >
                  {commandItems.length === 0 ? (
                    <p className="px-3 py-8 text-center text-sm text-slate-500">No pages match that search.</p>
                  ) : (
                    commandItems.map((item, index) => {
                      const optionId = `command-option-${item.href.slice(1).replaceAll('/', '-') || 'overview'}`;
                      return (
                        <button
                          key={item.href}
                          id={optionId}
                          type="button"
                          role="option"
                          aria-selected={index === activeCommandIndex}
                          onMouseEnter={() => setActiveCommandIndex(index)}
                          onClick={() => selectCommand(index)}
                          className={`flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-sm ${index === activeCommandIndex ? 'bg-[var(--saic-sage-soft)] text-[var(--saic-brown)]' : 'text-slate-700 hover:bg-slate-50'}`}
                        >
                          <span>{item.label}</span>
                          <span className="text-xs text-slate-400">{item.href}</span>
                        </button>
                      );
                    })
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-[var(--saic-border)] px-4 py-2 text-[11px] text-slate-500">
                  <span>Search available administration pages</span>
                  <span>↑ ↓ navigate · Enter open</span>
                </div>
              </section>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div key={pathname} className="saic-page-enter">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AdminSessionContext.Provider>
  );
}
