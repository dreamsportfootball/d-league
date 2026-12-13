import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronDown20, Menu, Search, X } from './MasterIcons';
import { Link, useLocation } from 'react-router-dom';
import { SHOW_REGISTRATION_NAV } from '../config/siteConfig';
import { useModalScrollLock } from '../hooks/useModalScrollLock';
import GlobalSearch from './GlobalSearch';

interface NavItem {
  name: string;
  href: string;
  external?: boolean;
  children?: { name: string; href: string }[];
}

const Header: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useModalScrollLock(mobileMenuOpen);
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState<string | null>(null);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const [activeUnderline, setActiveUnderline] = useState<{ left: number; width: number } | null>(null);
  const location = useLocation();

  const navItems = useMemo<NavItem[]>(() => [
    { name: '首頁', href: '/' },
    ...(SHOW_REGISTRATION_NAV ? [{ name: '賽季資訊', href: '/registration' }] : []),
    { name: '賽程與結果', href: '/schedule' },
    { name: '積分榜', href: '/standings' },
    { name: '數據中心', href: '/stats' },
    { name: '最新消息', href: '/news' },
    { name: '賽事媒體', href: '/media' },
    {
      name: '盃賽',
      href: '#',
      children: [{ name: '2026 新春賀歲盃', href: '/cup' }],
    },
  ], []);

  useEffect(() => {
    setSearchOpen(false);
    setMobileMenuOpen(false);
    setMobileDropdownOpen(null);
    setDesktopDropdownOpen(null);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setDesktopDropdownOpen(null);
      setMobileDropdownOpen(null);
      setMobileMenuOpen(false);
      if (
        document.activeElement instanceof HTMLElement &&
        headerRef.current?.contains(document.activeElement)
      ) {
        document.activeElement.blur();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || (target instanceof HTMLElement && target.isContentEditable);
      if ((event.key === '/' && !typing) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
        event.preventDefault();
        setMobileMenuOpen(false);
        setSearchOpen(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const isPathActive = (href: string) => {
    if (href === '/') return location.pathname === '/';
    if (
      href === '/schedule' &&
      (location.pathname.startsWith('/matches/') || location.pathname.startsWith('/rounds/'))
    ) {
      return true;
    }
    return location.pathname === href || location.pathname.startsWith(`${href}/`);
  };

  // One shared indicator moves between route links without changing their hit areas.
  useLayoutEffect(() => {
    const nav = desktopNavRef.current;
    if (!nav) return undefined;
    let mounted = true;
    const measure = () => {
      if (!mounted) return;
      const active = nav.querySelector<HTMLElement>('[data-motion-nav-active="true"]');
      const container = nav.getBoundingClientRect();
      if (!active || container.width === 0) {
        setActiveUnderline(null);
        return;
      }
      const rect = active.getBoundingClientRect();
      const next = { left: rect.left - container.left, width: rect.width };
      setActiveUnderline((previous) =>
        previous?.left === next.left && previous.width === next.width ? previous : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);
    return () => {
      mounted = false;
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [location.pathname, navItems]);

  const handleHomeScroll = (href: string) => {
    if (href === '/' && location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setMobileDropdownOpen(null);
  };

  const closeAllMenus = () => {
    setDesktopDropdownOpen(null);
    setMobileMenuOpen(false);
    setMobileDropdownOpen(null);
  };

  return (
    <header
      ref={headerRef}
      className="fixed top-0 z-[999] h-16 w-full overflow-x-visible border-b border-neutral-200 bg-white shadow-sm"
    >
      <div className="container relative mx-auto flex h-full max-w-full items-center px-4 md:px-6">
        <div className="flex shrink-0 items-center">
          <Link
            to="/"
            className="group flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
            onClick={() => {
              closeAllMenus();
              handleHomeScroll('/');
            }}
          >
            <img
              src="https://cdn.store-assets.com/s/783745/f/16299215.png"
              alt="D LEAGUE Logo"
              className="h-8 w-auto object-contain md:h-10"
            />
            <div className="ml-3 font-display uppercase leading-tight">
              <div className="whitespace-nowrap text-lg font-bold tracking-widest text-brand-black md:text-xl">
                D LEAGUE
              </div>
              <div className="hidden whitespace-nowrap text-[10px] font-medium tracking-widest text-brand-blue md:block md:text-xs">
                台南夢達七人足球聯賽
              </div>
            </div>
          </Link>
        </div>

        <nav
          ref={desktopNavRef}
          className="absolute left-1/2 top-0 hidden h-16 max-w-[calc(100%-520px)] -translate-x-1/2 items-center gap-6 whitespace-nowrap text-sm font-bold uppercase tracking-wider text-brand-black xl:flex 2xl:gap-8"
          aria-label="主要導覽"
        >
          {navItems.map((item) => {
            const desktopExpanded = desktopDropdownOpen === item.name;
            const childActive = item.children?.some((child) => isPathActive(child.href)) ?? false;

            return (
              <div
                key={item.name}
                className="relative flex h-16 items-center"
                onMouseEnter={() => {
                  if (item.children) setDesktopDropdownOpen(item.name);
                }}
                onMouseLeave={() => {
                  if (item.children) setDesktopDropdownOpen(null);
                }}
                onFocusCapture={() => {
                  if (item.children) setDesktopDropdownOpen(item.name);
                }}
                onBlurCapture={(event) => {
                  if (!item.children) return;
                  const nextTarget = event.relatedTarget;
                  if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
                    setDesktopDropdownOpen(null);
                  }
                }}
              >
                {item.children ? (
                  <>
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={desktopExpanded}
                      data-motion-nav-active={childActive ? 'true' : undefined}
                      onClick={() => setDesktopDropdownOpen(desktopExpanded ? null : item.name)}
                      className={`flex items-center transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40 ${
                        childActive ? 'text-brand-blue' : ''
                      }`}
                    >
                      {item.name}
                      <ChevronDown
                        className={`ml-1 h-4 w-4 transition-transform ${desktopExpanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <div
                      role="menu"
                      className={`absolute left-0 top-16 w-56 overflow-hidden rounded-b-lg border border-neutral-100 bg-white shadow-xl transition-all duration-200 ${
                        desktopExpanded
                          ? 'visible translate-y-0 opacity-100'
                          : 'invisible translate-y-2 opacity-0'
                      }`}
                    >
                      {item.children.map((child) => (
                        <Link
                          key={child.name}
                          to={child.href}
                          role="menuitem"
                          aria-current={isPathActive(child.href) ? 'page' : undefined}
                          className="block border-b border-neutral-50 px-6 py-4 text-sm text-neutral-600 transition-colors last:border-none hover:bg-neutral-50 hover:text-brand-blue focus-visible:bg-neutral-50 focus-visible:text-brand-blue focus-visible:outline-none"
                          onClick={closeAllMenus}
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  </>
                ) : item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center transition-colors hover:text-brand-blue"
                  >
                    {item.name}
                  </a>
                ) : (
                  <Link
                    to={item.href}
                    aria-current={isPathActive(item.href) ? 'page' : undefined}
                    data-motion-nav-active={isPathActive(item.href) ? 'true' : undefined}
                    className={`relative flex h-full items-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40 focus-visible:ring-offset-2 ${
                      isPathActive(item.href) ? 'text-brand-blue' : 'hover:text-brand-blue'
                    }`}
                    onClick={() => {
                      closeAllMenus();
                      handleHomeScroll(item.href);
                    }}
                  >
                    {item.name}
                  </Link>
                )}
              </div>
            );
          })}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 h-0.5 bg-brand-blue transition-[transform,width,opacity] duration-200 ease-out motion-reduce:transition-none"
            style={{
              width: activeUnderline?.width ?? 0,
              opacity: activeUnderline ? 1 : 0,
              transform: `translateX(${activeUnderline?.left ?? 0}px)`,
            }}
          />
        </nav>

        <button
          type="button"
          onClick={() => { setMobileMenuOpen(false); setSearchOpen(true); }}
          aria-label="搜尋球隊、球員與比賽"
          aria-keyshortcuts="Control+K"
          className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center text-brand-black transition-colors hover:text-brand-blue active:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-blue xl:absolute xl:right-6 xl:top-2.5 xl:ml-0"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="ml-1 flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 xl:hidden"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label={mobileMenuOpen ? '關閉選單' : '開啟選單'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 left-0 top-16 z-[1000] flex h-[calc(100vh-4rem)] w-full flex-col overflow-y-auto border-t border-neutral-100 bg-white p-6 shadow-xl xl:hidden">
          <div className="flex flex-col space-y-2">
            {navItems.map((item) => {
              const active = item.children
                ? item.children.some((child) => isPathActive(child.href))
                : isPathActive(item.href);
              const expanded = mobileDropdownOpen === item.name;

              return (
                <div key={item.name} className="border-b border-neutral-100 pb-2">
                  {item.children ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => setMobileDropdownOpen(expanded ? null : item.name)}
                        aria-expanded={expanded}
                        className={`flex min-h-11 w-full items-center justify-between rounded-sm py-2 font-display text-xl font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-inset ${
                          active ? 'text-brand-blue' : 'text-brand-black'
                        }`}
                      >
                        {item.name}
                        <ChevronDown20
                          className={`h-5 w-5 transition-transform ${expanded ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {expanded && (
                        <div className="mt-1 flex flex-col space-y-1 rounded-lg bg-neutral-50/70 p-2">
                          {item.children.map((child) => {
                            const childActive = isPathActive(child.href);
                            return (
                              <Link
                                key={child.name}
                                to={child.href}
                                aria-current={childActive ? 'page' : undefined}
                                className={`min-h-11 rounded-md px-3 py-3 text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-inset ${
                                  childActive
                                    ? 'bg-white text-brand-blue'
                                    : 'text-neutral-600 hover:text-brand-blue'
                                }`}
                                onClick={closeAllMenus}
                              >
                                {child.name}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      to={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-11 items-center justify-between rounded-sm py-2 font-display text-xl font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-inset ${
                        active ? 'text-brand-blue' : 'text-brand-black hover:text-brand-blue'
                      }`}
                      onClick={() => {
                        closeMobileMenu();
                        setDesktopDropdownOpen(null);
                        handleHomeScroll(item.href);
                      }}
                    >
                      <span className="flex items-center">
                        {active && <span className="mr-3 h-0.5 w-5 bg-brand-blue" />}
                        {item.name}
                      </span>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
};

export default Header;
