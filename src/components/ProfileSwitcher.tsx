import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useActiveProfile } from '../context/ProfileContext';
import { useProfiles } from '../hooks/useApi';

interface ProfileSwitcherProps {
  label?: string;
  className?: string;
}

const AVATAR_COLORS = ['#0f6e7a', '#7c3aed', '#d97706', '#059669', '#e11d48'];

function getInitials(name?: string | null) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getShortLabel(p: { full_name: string; is_primary?: boolean; relationship?: string | null }) {
  return p.is_primary ? p.full_name.split(' ')[0] : p.relationship || p.full_name.split(' ')[0];
}

/**
 * Family profile switcher: shows up to 3 inline pills and puts remaining
 * profiles inside a 4th "Others" vertical dropdown so mobile never scrolls sideways.
 */
export default function ProfileSwitcher({ label, className = '' }: ProfileSwitcherProps) {
  const { profiles, activeProfileId, setActiveProfileId } = useActiveProfile();
  const { isLoading } = useProfiles();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  if (isLoading || profiles.length === 0) return null;

  const visibleProfiles = profiles.slice(0, 3);
  const extraProfiles = profiles.slice(3);
  const activeInExtras = extraProfiles.find((p) => String(p.id) === String(activeProfileId));

  return (
    <div className={`space-y-1.5 min-w-0 ${className}`}>
      {label && (
        <span
          className="text-[10px] font-bold uppercase tracking-widest ml-0.5 block"
          style={{ color: 'var(--phr-text-muted)' }}
        >
          {label}
        </span>
      )}

      <div className="flex flex-wrap items-center gap-1.5 w-full min-w-0">
        {visibleProfiles.map((p, idx) => {
          const isActive = String(p.id) === String(activeProfileId);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActiveProfileId(String(p.id));
                setOpen(false);
              }}
              className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap transition-all max-w-full active:scale-95"
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--phr-brand-soft)',
                      borderColor: 'var(--phr-brand)',
                      color: 'var(--phr-brand-ink)',
                    }
                  : {
                      backgroundColor: 'var(--phr-surface)',
                      borderColor: 'var(--phr-border)',
                      color: 'var(--phr-text-secondary)',
                    }
              }
            >
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
                style={{ backgroundColor: AVATAR_COLORS[idx % AVATAR_COLORS.length] }}
              >
                {getInitials(p.full_name)}
              </span>
              <span className="truncate max-w-[82px]">{getShortLabel(p)}</span>
            </button>
          );
        })}

        {extraProfiles.length > 0 && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-semibold whitespace-nowrap transition-all active:scale-95"
              style={
                activeInExtras || open
                  ? {
                      backgroundColor: 'var(--phr-brand-soft)',
                      borderColor: 'var(--phr-brand)',
                      color: 'var(--phr-brand-ink)',
                    }
                  : {
                      backgroundColor: 'var(--phr-surface)',
                      borderColor: 'var(--phr-border)',
                      color: 'var(--phr-text-secondary)',
                    }
              }
            >
              <span className="truncate max-w-[76px]">
                {activeInExtras ? getShortLabel(activeInExtras) : `Others (${extraProfiles.length})`}
              </span>
              <ChevronDown
                size={13}
                className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
              />
            </button>

            {open && (
              <div
                className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-52 max-w-[calc(100vw-2rem)] rounded-2xl border p-1.5 shadow-xl z-40 space-y-0.5"
                style={{
                  backgroundColor: 'var(--phr-surface)',
                  borderColor: 'var(--phr-border-strong)',
                }}
              >
                {extraProfiles.map((p, idx) => {
                  const isActive = String(p.id) === String(activeProfileId);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setActiveProfileId(String(p.id));
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs font-semibold transition-colors"
                      style={
                        isActive
                          ? { backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }
                          : { color: 'var(--phr-text)' }
                      }
                    >
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
                        style={{ backgroundColor: AVATAR_COLORS[(idx + 3) % AVATAR_COLORS.length] }}
                      >
                        {getInitials(p.full_name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate leading-tight">{p.full_name}</p>
                        {p.relationship && (
                          <p className="text-[10px] font-medium capitalize truncate" style={{ color: 'var(--phr-text-muted)' }}>
                            {p.relationship}
                          </p>
                        )}
                      </div>
                      {isActive && <Check size={14} className="shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
