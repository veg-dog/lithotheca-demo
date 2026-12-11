import type { Specimen } from '@/data/types';
import { asset, formatAgeRange, pad3, fnv } from '@/lib/format';
import { useCanHover, useLang, useReducedMotion, useTilt } from '@/lib/hooks';
import { LogoMark } from './Shell';

const KIND: Record<string, [string, string]> = { ore: ['矿石', 'Ore'], rock: ['岩石', 'Rock'], mineral: ['矿物', 'Mineral'], tectonic: ['构造', 'Tectonic'] };
export const kindLabel = (k: string, lang: 'zh' | 'en') => (KIND[k] ? KIND[k][lang === 'zh' ? 0 : 1] : k);

/** Collectible specimen card with tiered material treatment. */
export function SpecimenCard({ s, locked = false, tilt = true, gyro = false, hd = true, className = '', onClick }: {
  s: Specimen; locked?: boolean; tilt?: boolean; gyro?: boolean; hd?: boolean; className?: string; onClick?: () => void;
}) {
  const lang = useLang();
  const hover = useCanHover();
  const reduce = useReducedMotion();
  const ref = useTilt<HTMLDivElement>(s.rarity === 'UR' ? 14 : 11, tilt && !reduce, { touch: !hover, gyro });
  const name = locked ? '— — —' : lang === 'zh' ? s.nameZh : s.nameEn;
  const sub = locked ? (lang === 'zh' ? '尚未收录' : 'Not yet catalogued') : lang === 'zh' ? s.nameEn : s.nameZh;
  return (
    <div ref={ref} className={`card-wrap ${className}`} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => onClick && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick())}>
      <div className="card" data-r={s.rarity} data-locked={locked}>
        <div className="card-face">
          <div className="card-head">
            <span>№ {pad3(s.no)}</span>
            <span>{kindLabel(s.kind, lang)}</span>
            <span>{s.rarity}</span>
          </div>
          <div className="card-window">
            <img src={asset(hd ? s.images.hand : s.images.thumb)} alt={locked ? '' : s.nameZh} loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <div className="card-title">
            <div className="zh">{name}</div>
            <div className="en">{sub}</div>
          </div>
          <div className="card-foot">
            <span className="formula">{locked ? '· · ·' : s.formula}</span>
            <span className="muted">H {s.optics.mohs}</span>
            <span className="muted">{formatAgeRange(s.ageMa)}</span>
            <span className="muted" style={{ display: 'flex', justifyContent: 'flex-end' }}><LogoMark size={12} /></span>
          </div>
        </div>
        {s.rarity === 'UR' && !locked && <div className="card-serial">LT·{fnv(s.id).slice(0, 6)}</div>}
        <div className="card-frame" />
        <div className="card-holo" />
        {s.rarity === 'UR' && <div className="card-glitter" />}
        <div className="card-glare" />
      </div>
    </div>
  );
}

export function CardBack() {
  return (
    <div className="card-back">
      <div className="flex flex-col items-center gap-[3cqw]">
        <LogoMark size={44} />
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '5cqw', color: 'rgba(217,187,128,.85)', letterSpacing: '.04em' }}>Lithotheca</span>
      </div>
    </div>
  );
}
