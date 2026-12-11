import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getEntry, PROVINCE_BY_ID } from '@/data';
import { isSpecimen } from '@/data/types';
import { Icon } from '@/components/Icon';
import { Seal } from '@/components/ui';
import { FIELD_LABEL, search, SUGGESTIONS, type Hit } from '@/lib/search';
import { asset, pick } from '@/lib/format';
import { useKey, useLang, useScrollLock, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { useUI, useUnlocked } from '@/store';
import { Swatch } from '@/pages/Catalogue';

export function SearchPalette() {
  const open = useUI((s) => s.searchOpen);
  const setOpen = useUI((s) => s.setSearch);
  const tx = useTx();
  const lang = useLang();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const openDossier = useOpenDossier();
  const nav = useNavigate();
  const unlocked = useUnlocked();
  useScrollLock(open);

  const hits = useMemo(() => search(q, { limit: 40 }), [q]);
  const groups = useMemo(() => {
    const g: Record<string, Hit[]> = { specimen: [], study: [], province: [] };
    hits.forEach((h) => g[h.type].push(h));
    return g;
  }, [hits]);
  const flat = [...groups.specimen, ...groups.study, ...groups.province];

  useEffect(() => { if (open) { setTimeout(() => inputRef.current?.focus(), 30); } else { setQ(''); setSel(0); } }, [open]);
  useEffect(() => setSel(0), [q]);
  useKey('Escape', () => setOpen(false), open);

  const choose = (h: Hit) => {
    setOpen(false);
    if (h.type === 'province') nav(`/atlas?p=${h.id}`);
    else openDossier(h.id);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(flat.length - 1, s + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    if (e.key === 'Enter' && flat[sel]) choose(flat[sel]);
  };

  const GROUP_LABEL: Record<string, [string, string]> = { specimen: ['世界成矿典藏', 'World collection'], study: ['本科研习卷', 'Undergraduate volumes'], province: ['成矿带', 'Provinces'] };
  let idx = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <div className="absolute inset-0" style={{ background: 'var(--scrim)', backdropFilter: 'blur(8px)' }} onClick={() => setOpen(false)} />
          <motion.div role="dialog" aria-modal="true" aria-label={tx('搜索', 'Search')}
            className="absolute inset-0 flex flex-col bg-[var(--surface)] sm:inset-auto sm:left-1/2 sm:top-[10vh] sm:max-h-[76vh] sm:w-[min(720px,92vw)] sm:-translate-x-1/2 sm:rounded-[20px] sm:border sm:border-line"
            style={{ boxShadow: '0 40px 100px -30px rgba(0,0,0,.7)', paddingTop: 'env(safe-area-inset-top)' }}
            initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 36 }}>
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Icon name="search" size={20} className="text-ink-3" />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
                placeholder={tx('名称、化学式、产地、光学特征…', 'Name, formula, locality, optical feature…')}
                className="h-16 flex-1 bg-transparent text-[17px] outline-none placeholder:text-ink-3" aria-label={tx('搜索', 'Search')} />
              <button className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>{tx('取消', 'Cancel')}</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
              {!q && (
                <div className="p-3">
                  <div className="eyebrow mb-3">{tx('试试这些关键词', 'Try')}</div>
                  <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((s) => <button key={s} className="chip" onClick={() => setQ(s)}>{s}</button>)}</div>
                </div>
              )}
              {q && !flat.length && <div className="p-10 text-center text-ink-3">{tx('没有匹配结果', 'No results')}</div>}
              {(['specimen', 'study', 'province'] as const).map((t) => groups[t].length > 0 && (
                <div key={t} className="mb-2">
                  <div className="eyebrow px-3 pb-1 pt-3">{tx(...GROUP_LABEL[t])} <span className="num">· {groups[t].length}</span></div>
                  {groups[t].map((h) => {
                    idx++;
                    const i = idx;
                    const e = h.type !== 'province' ? getEntry(h.id) : null;
                    const p = h.type === 'province' ? PROVINCE_BY_ID.get(h.id) : null;
                    const vis = e ? unlocked(e.id) : true;
                    return (
                      <button key={h.id} onClick={() => choose(h)} onMouseMove={() => setSel(i)} data-sel={sel === i}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left data-[sel=true]:bg-[color-mix(in_oklab,var(--ink)_6%,transparent)]">
                        {e && isSpecimen(e) ? (
                          <img src={asset(e.images.thumb)} alt="" className={`h-10 w-[64px] shrink-0 rounded-md object-cover ${vis ? '' : 'silhouette'}`} />
                        ) : e ? <Swatch e={e} size={36} /> : <span className="grid h-9 w-9 place-items-center rounded-full border border-line"><Icon name="globePin" size={16} /></span>}
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate font-display text-[15px]">{e ? (vis ? pick(lang, e.nameZh, e.nameEn) : tx('未收录标本', 'Uncatalogued specimen')) : p && pick(lang, p.nameZh, p.nameEn)}</span>
                            {e && isSpecimen(e) && <Seal r={e.rarity} />}
                          </span>
                          <span className="block truncate text-[12px] text-ink-3"><span className="text-brass">{tx(...(FIELD_LABEL[h.field] || ['', '']))}</span> · {h.snippet}</span>
                        </span>
                        <Icon name="chevronRight" size={15} className="text-ink-3" />
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="hidden items-center gap-4 border-t border-line px-5 py-2.5 text-[11.5px] text-ink-3 sm:flex">
              <span><kbd className="num">↑↓</kbd> {tx('选择', 'navigate')}</span><span><kbd className="num">↵</kbd> {tx('打开', 'open')}</span><span><kbd className="num">esc</kbd> {tx('关闭', 'close')}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
