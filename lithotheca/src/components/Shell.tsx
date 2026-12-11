import { useEffect, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Icon } from './Icon';
import { useRail, useTx, useKey } from '@/lib/hooks';
import { useGame, useSettings, useUI } from '@/store';

const NAV = [
  { to: '/', icon: 'atrium', zh: '序厅', en: 'Atrium' },
  { to: '/catalogue', icon: 'catalogue', zh: '典藏', en: 'Catalogue' },
  { to: '/packs', icon: 'pack', zh: '拆包', en: 'Packs' },
  { to: '/atlas', icon: 'atlas', zh: '图志', en: 'Atlas' },
  { to: '/study', icon: 'study', zh: '研习', en: 'Study' },
  { to: '/cabinet', icon: 'cabinet', zh: '档案', en: 'Cabinet' },
];

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 4.5 25.5 11 22 25.5H10L6.5 11z" fill="none" stroke="var(--brass)" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M6.5 11h19M16 4.5l-6 21M16 4.5l6 21" stroke="var(--brass)" strokeWidth=".8" opacity=".55" />
    </svg>
  );
}

/** Theme switch with a circular View-Transition wipe from the pointer. */
export function useThemeToggle() {
  const { theme, setTheme } = useSettings();
  return (e?: React.MouseEvent) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduce) return setTheme(next);
    const x = e?.clientX ?? window.innerWidth - 40;
    const y = e?.clientY ?? 40;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = doc.startViewTransition(() => {
      document.documentElement.dataset.theme = next;
      setTheme(next);
    });
    t.ready.then(() => {
      document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.2,.7,.1,1)', pseudoElement: '::view-transition-new(root)' } as KeyframeAnimationOptions);
    });
  };
}

function UtilityButtons({ vertical = false }: { vertical?: boolean }) {
  const tx = useTx();
  const { theme, lang, setLang, studyMode, toggleStudy } = useSettings();
  const toggleTheme = useThemeToggle();
  const notify = useUI((s) => s.notify);
  return (
    <div className={`flex ${vertical ? 'flex-col' : ''} items-center gap-1`}>
      <button className="icon-btn" aria-pressed={studyMode} title={tx('研习直查：无视解锁直接学习', 'Study Mode: view everything')} aria-label={tx('研习直查', 'Study mode')}
        onClick={() => { toggleStudy(); notify(studyMode ? tx('已关闭研习直查', 'Study Mode off') : tx('研习直查已开启 · 全部标本可直接查阅', 'Study Mode on · every specimen unlocked for study')); }}>
        <Icon name="microscope" />
      </button>
      <button className="icon-btn" onClick={(e) => toggleTheme(e)} aria-label={tx('切换主题', 'Toggle theme')} title={tx('切换深浅主题', 'Toggle theme')}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
      <button className="icon-btn" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} aria-label="Language" title={lang === 'zh' ? 'English' : '中文'}>
        <span className="text-[12px] font-semibold tracking-wide">{lang === 'zh' ? 'EN' : '中'}</span>
      </button>
    </div>
  );
}

function Wallet() {
  const tickets = useGame((s) => s.tickets);
  const dust = useGame((s) => s.dust);
  const tx = useTx();
  return (
    <NavLink to="/cabinet" className="flex items-center gap-3 rounded-full border border-line px-3 py-1.5 text-[12.5px] hover:border-[var(--hairline-2)]" title={tx('补给券 · 晶尘', 'Tickets · Dust')}>
      <span className="flex items-center gap-1.5"><Icon name="ticket" size={16} className="text-brass" /><span className="num">{tickets}</span></span>
      <span className="h-3 w-px bg-[var(--hairline-2)]" />
      <span className="flex items-center gap-1.5"><Icon name="dust" size={15} className="text-ink-2" /><span className="num">{dust}</span></span>
    </NavLink>
  );
}

function Rail() {
  const tx = useTx();
  return (
    <nav className="fixed inset-y-0 left-0 z-40 flex w-[84px] flex-col items-center border-r border-line bg-[color-mix(in_oklab,var(--bg)_88%,transparent)] py-5 backdrop-blur-xl" aria-label={tx('主导航', 'Main')}>
      <NavLink to="/" className="mb-7" aria-label="Lithotheca"><LogoMark size={30} /></NavLink>
      <div className="flex flex-1 flex-col gap-1">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className="group relative flex w-[68px] flex-col items-center gap-1 rounded-xl py-2.5 text-ink-3 transition-colors hover:text-ink">
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="rail-active" className="absolute inset-0 rounded-xl bg-[color-mix(in_oklab,var(--ink)_6%,transparent)]" transition={{ type: 'spring', stiffness: 400, damping: 36 }} />}
                {isActive && <motion.span layoutId="rail-bar" className="absolute -left-2 top-3 bottom-3 w-[2px] rounded bg-[var(--brass)]" />}
                <Icon name={n.icon} size={21} className={`relative ${isActive ? 'text-ink' : ''}`} />
                <span className={`relative text-[11px] tracking-wide ${isActive ? 'text-ink' : ''}`}>{tx(n.zh, n.en)}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
      <UtilityButtons vertical />
    </nav>
  );
}

function BottomNav() {
  const tx = useTx();
  const items = NAV.filter((n) => n.to !== '/cabinet');
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[color-mix(in_oklab,var(--bg)_86%,transparent)] backdrop-blur-xl safe-bottom" aria-label={tx('主导航', 'Main')}>
      <div className="mx-auto grid h-[66px] max-w-[560px] grid-cols-5 items-center px-2">
        {items.map((n) =>
          n.to === '/packs' ? (
            <NavLink key={n.to} to={n.to} className="flex justify-center" aria-label={tx(n.zh, n.en)}>
              {({ isActive }) => (
                <span className={`-mt-7 grid h-[58px] w-[58px] place-items-center rounded-full border transition-all ${isActive ? 'border-[var(--brass)] bg-[var(--brass)] text-[var(--brass-ink)]' : 'border-[var(--hairline-2)] bg-[var(--surface)] text-brass'}`} style={{ boxShadow: '0 10px 30px -10px rgba(0,0,0,.6)' }}>
                  <Icon name="pack" size={24} />
                </span>
              )}
            </NavLink>
          ) : (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className="flex h-full flex-col items-center justify-center gap-1">
              {({ isActive }) => (
                <>
                  <Icon name={n.icon} size={22} className={isActive ? 'text-ink' : 'text-ink-3'} />
                  <span className={`text-[10.5px] ${isActive ? 'text-ink' : 'text-ink-3'}`}>{tx(n.zh, n.en)}</span>
                  {isActive && <motion.span layoutId="bn-dot" className="h-[3px] w-4 rounded-full bg-[var(--brass)]" />}
                </>
              )}
            </NavLink>
          ),
        )}
      </div>
    </nav>
  );
}

function TopBar({ rail }: { rail: boolean }) {
  const tx = useTx();
  const setSearch = useUI((s) => s.setSearch);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-[color-mix(in_oklab,var(--bg)_82%,transparent)] backdrop-blur-xl" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="mx-auto flex h-[60px] max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:px-10">
        {!rail && (
          <NavLink to="/" className="flex items-center gap-2.5">
            <LogoMark size={26} />
            <span className="font-display text-[17px] tracking-tight">Lithotheca</span>
          </NavLink>
        )}
        {rail && (
          <div className="hidden items-baseline gap-3 md:flex">
            <span className="font-display text-[19px] tracking-tight">Lithotheca</span>
            <span className="label-serif text-[13px]">{tx('岩石典藏馆', 'A Cabinet of Stones')}</span>
          </div>
        )}
        <div className="flex-1" />
        <button onClick={() => setSearch(true)} className={`flex h-10 items-center gap-2.5 rounded-full border border-line text-ink-3 transition-colors hover:border-[var(--hairline-2)] hover:text-ink-2 ${rail ? 'w-[min(380px,32vw)] px-4' : 'w-10 justify-center'}`} aria-label={tx('搜索', 'Search')}>
          <Icon name="search" size={18} />
          {rail && <span className="flex-1 truncate text-left text-[13px]">{tx('搜索名称、化学式、产地、光学特征…', 'Search name, formula, locality, optics…')}</span>}
          {rail && <kbd className="num rounded border border-line px-1.5 text-[11px]">/</kbd>}
        </button>
        <Wallet />
        {!rail && <UtilityButtons />}
        {!rail && (
          <NavLink to="/cabinet" className="icon-btn" aria-label={tx('档案', 'Cabinet')}><Icon name="cabinet" /></NavLink>
        )}
      </div>
    </header>
  );
}

function SiteFooter() {
  const tx = useTx();
  return (
    <footer className="mx-auto mt-16 max-w-[1600px] border-t border-line px-4 py-6 text-[11.5px] leading-relaxed text-ink-3 sm:px-6 lg:px-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>
          {tx(
            '公开演示版（Demo）· 标本与显微图均为 AI 合成科普示意图，仅供教学与展示，不可替代真实薄片鉴定。',
            'Interactive Demo · Specimen & microscopy visuals are AI-generated educational illustrations, not laboratory photomicrographs.',
          )}
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span>{tx('代码 MIT · 素材 CC BY-NC 4.0', 'Code MIT · Assets CC BY-NC 4.0')}</span>
          <span aria-hidden>·</span>
          <a
            href="https://github.com/veg-dog/lithotheca-demo"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-[var(--hairline-2)] underline-offset-4 transition-colors hover:text-ink"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const rail = useRail();
  const theme = useSettings((s) => s.theme);
  const lang = useSettings((s) => s.lang);
  const setSearch = useUI((s) => s.setSearch);
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0c0c0e' : '#f2ede3');
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  useEffect(() => {
    let raf = 0;
    const on = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--spot-x', `${e.clientX}px`);
        document.documentElement.style.setProperty('--spot-y', `${e.clientY}px`);
      });
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, []);
  useKey(['/', 'k'], (e) => {
    if (e.key === 'k' && !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    setSearch(true);
  });

  return (
    <>
      <div className="atmosphere" aria-hidden />
      {rail ? <Rail /> : <BottomNav />}
      <div className={`relative z-[1] min-h-dvh ${rail ? 'pl-[84px]' : ''}`}>
        <TopBar rail={rail} />
        <main className="pb-nav">
          {children}
          <SiteFooter />
        </main>
      </div>
    </>
  );
}
