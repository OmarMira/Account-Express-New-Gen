'use client';

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, X } from 'lucide-react';
import { useLanguageStore } from '@/store/language-store';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

const HELP_SELECTOR = '[data-context-help]';
const EXEMPT_SELECTOR = '[data-context-help-toggle], [data-context-help-popover], [data-slot="sheet-close"]';
type Mode = 'off' | 'active' | 'unavailable';
type Placement = { left: number; top: number; arrowLeft: number; arrowTop: number; side: 'top' | 'bottom' | 'left' | 'right'; width: number };
type HelpContextValue = { mode: Mode; toggle: (element?: HTMLElement) => void };
const HelpContext = createContext<HelpContextValue>({ mode: 'off', toggle: () => {} });

export function HelpNavButton({ collapsed = false }: { collapsed?: boolean }) {
  const { mode, toggle } = useContext(HelpContext);
  const t = useLanguageStore(s => s.t);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" data-context-help-toggle data-testid="context-help-toggle"
          aria-pressed={mode === 'active'} aria-label={t('contextHelp.button')}
          className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            collapsed && 'justify-center', mode === 'active'
              ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 ring-1 ring-inset ring-violet-500/50'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground')}
          onClick={event => toggle(event.currentTarget)}>
          <HelpCircle aria-hidden="true" className="size-4 shrink-0" />
          {!collapsed && <><span>{t('contextHelp.label')}</span><kbd className="ml-auto rounded border px-1.5 text-xs font-normal">F1</kbd></>}
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" className="pointer-events-none"><p>{t('contextHelp.menuTooltip')}</p></TooltipContent>
    </Tooltip>
  );
}

function visibleRect(element: HTMLElement) {
  const target = element.getBoundingClientRect();
  const strokePad = element.matches("path[data-workflow-edge]") ? 4 : 0;
  let left = Math.max(0, target.left - strokePad), right = Math.min(window.innerWidth, target.right + strokePad);
  let top = Math.max(0, target.top - strokePad), bottom = Math.min(window.innerHeight, target.bottom + strokePad);
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    const style = window.getComputedStyle(parent);
    const bounds = parent.getBoundingClientRect();
    if (/auto|scroll|hidden|clip/.test(style.overflowX)) { left = Math.max(left, bounds.left); right = Math.min(right, bounds.right); }
    if (/auto|scroll|hidden|clip/.test(style.overflowY)) { top = Math.max(top, bounds.top); bottom = Math.min(bottom, bounds.bottom); }
  }
  return right > left && bottom > top ? { left, right, top, bottom } : null;
}

export function positionHelp(rect: { left:number; right:number; top:number; bottom:number }, width:number, height:number, vw:number, vh:number): Placement {
  const gap=12, margin=12;
  const horizontal = rect.left + (rect.right-rect.left)/2;
  const vertical = rect.top + (rect.bottom-rect.top)/2;
  const clamp = (value:number, min:number, max:number) => Math.max(min, Math.min(value, Math.max(min,max)));
  const rooms = { right: vw-margin-rect.right-gap, left: rect.left-margin-gap, bottom: vh-margin-rect.bottom-gap, top: rect.top-margin-gap };
  const candidates = ['right','left','bottom','top'] as const;
  const side = candidates.find(s => rooms[s] >= (s==='left'||s==='right'?width:height))
    ?? (rooms.bottom >= rooms.top ? 'bottom' : 'top');
  const left = clamp(side==='right'?rect.right+gap:side==='left'?rect.left-gap-width:horizontal-width/2, margin, vw-width-margin);
  const top = clamp(side==='bottom'?rect.bottom+gap:side==='top'?rect.top-gap-height:vertical-height/2, margin, vh-height-margin);
  return { left, top, side, width, arrowLeft: clamp(horizontal-left, 13, width-13), arrowTop: clamp(vertical-top,13,height-13) };
}

export function ContextualHelpProvider({ available, scope, children }: { available:boolean; scope:string; children:ReactNode }) {
  const t = useLanguageStore(s => s.t);
  const [session, setSession] = useState<{ scope:string; mode:Mode }>({ scope, mode:'off' });
  const mode = session.scope === scope && (session.mode !== 'active' || available) ? session.mode : 'off';
  const active = mode === 'active' && available;
  const [target, setTarget] = useState<HTMLElement|null>(null);
  const [placement, setPlacement] = useState<Placement|null>(null);
  const bubble = useRef<HTMLDivElement|null>(null);
  const highlighted = useRef<HTMLElement|null>(null);

  const close = useCallback(() => {
    setSession({ scope, mode:'off' });
    setTarget(null);
  }, [scope]);
  const toggle = useCallback((element?:HTMLElement) => {
    if (mode !== 'off') { close(); return; }
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement.closest<HTMLElement>(HELP_SELECTOR) : null;
    const fallback = Array.from(document.querySelectorAll<HTMLElement>('[data-context-help-toggle]')).find(el => el.getClientRects().length);
    const modalHeading = document.querySelector<HTMLElement>('[data-context-help-default]');
    const next = available ? element ?? (modalHeading && !focused?.closest('[data-context-help-modal]') ? modalHeading : focused) ?? document.querySelector<HTMLElement>('[data-context-help="rules.heading"], [data-context-help="dashboard.heading"], [data-context-help="activity.heading"], [data-context-help="accounts.heading"], [data-context-help="adminLogs.heading"], [data-context-help="adminUsers.heading"], [data-context-help="adminCompanies.heading"], [data-context-help="admin.heading"], [data-context-help="selection.heading"], [data-context-help="assistant.heading"], [data-context-help="structure.heading"], [data-context-help="workflow.heading"], [data-context-help="settings.heading"], [data-context-help="exports.heading"], [data-context-help="reports.heading"], [data-context-help="movements.heading"], [data-context-help="reconcile.heading"], [data-context-help="imports.heading"], [data-context-help="banks.heading"], [data-context-help="journal.heading"]') ?? fallback : element ?? fallback;
    setTarget(next ?? null);
    setSession({ scope, mode: available ? 'active' : 'unavailable' });
  }, [available, close, mode, scope]);
  const select = useCallback((element:EventTarget|null) => {
    const node = element instanceof Element ? element : null;
    if (!node || node.closest(EXEMPT_SELECTOR)) return;
    const found = node.closest<HTMLElement>(HELP_SELECTOR) ?? document.querySelector<HTMLElement>('[data-context-help-default]') ?? document.querySelector<HTMLElement>('[data-context-help="rules.heading"], [data-context-help="dashboard.heading"], [data-context-help="activity.heading"], [data-context-help="accounts.heading"], [data-context-help="adminLogs.heading"], [data-context-help="adminUsers.heading"], [data-context-help="adminCompanies.heading"], [data-context-help="admin.heading"], [data-context-help="selection.heading"], [data-context-help="assistant.heading"], [data-context-help="structure.heading"], [data-context-help="workflow.heading"], [data-context-help="settings.heading"], [data-context-help="exports.heading"], [data-context-help="reports.heading"], [data-context-help="movements.heading"], [data-context-help="reconcile.heading"], [data-context-help="imports.heading"], [data-context-help="banks.heading"], [data-context-help="journal.heading"]');
    if (found) setTarget(found);
  }, []);

  // Use the capture phase so a help click cannot reach a financial action,
  // a Radix pointer-down trigger, a form submission, or a sidebar navigation.
  useEffect(() => {
    const stop = (event:Event) => { event.preventDefault(); event.stopImmediatePropagation(); };
    const allowed = (event:Event) => event.target instanceof Element && !!event.target.closest(EXEMPT_SELECTOR);
    const onKey = (event:KeyboardEvent) => {
      if (event.key === 'F1' && !event.repeat) { stop(event); toggle(); return; }
      if (event.key === 'Escape' && mode !== 'off') { stop(event); close(); return; }
      if (!active || allowed(event)) return;
      if (event.key === 'Tab') return;
      const element = event.target instanceof Element ? event.target : null;
      const editable = !!element?.closest('input,textarea,select,[contenteditable="true"],[role="combobox"],[role="switch"],[role="checkbox"]');
      if (['Enter',' '].includes(event.key) || editable || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].includes(event.key)) {
        stop(event); select(event.target);
      }
    };
    const onKeyUp = (event:KeyboardEvent) => {
      if (active && !allowed(event) && event.key !== 'Tab') event.stopImmediatePropagation();
    };
    const click = (event:Event) => {
      if (!active || allowed(event)) return;
      stop(event); select(event.target);
    };
    const pointer = (event:Event) => {
      if (!active || allowed(event)) return;
      // Keep native scrolling on touch; the subsequent click is blocked.
      event.stopImmediatePropagation();
      const control = event.target instanceof Element && event.target.closest('button,input,select,textarea,a,summary,[role="button"],[role="switch"],[role="combobox"],[role="checkbox"]');
      if (control && (typeof PointerEvent === 'undefined' || !(event instanceof PointerEvent) || event.pointerType !== 'touch')) event.preventDefault();
      select(event.target);
    };
    const hover = (event:Event) => {
      if (active && (typeof PointerEvent === 'undefined' || !(event instanceof PointerEvent) || event.pointerType !== 'touch')) select(event.target);
    };
    const focus = (event:Event) => { if (active) select(event.target); };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    const blocked = ['click','dblclick','auxclick','contextmenu','submit','beforeinput','input','change','dragover','dragenter','drop'];
    const pointers = ['pointerdown','pointerup','mousedown','mouseup'];
    if (active) {
      document.documentElement.setAttribute('data-context-help-active','');
      for (const name of blocked) window.addEventListener(name, click, true);
      for (const name of pointers) window.addEventListener(name, pointer, true);
      window.addEventListener('pointerover', hover, true);
      window.addEventListener('focusin', focus, true);
    }
    const tabStops:HTMLElement[] = [];
    if (active) {
      document.querySelectorAll<HTMLElement>(HELP_SELECTOR).forEach(node => {
        if (!node.hasAttribute('tabindex') && !node.matches('button,a,input,select,textarea,[role="button"],tr,[data-help-region]')) {
          node.setAttribute('tabindex','0'); tabStops.push(node);
        }
      });
    }
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
      for (const name of blocked) window.removeEventListener(name, click, true);
      for (const name of pointers) window.removeEventListener(name, pointer, true);
      window.removeEventListener('pointerover', hover, true);
      window.removeEventListener('focusin', focus, true);
      document.documentElement.removeAttribute('data-context-help-active');
      tabStops.forEach(node => node.removeAttribute('tabindex'));
    };
  }, [active, mode, toggle, close, select]);

  useLayoutEffect(() => {
    if (mode === 'off' || !target || !bubble.current) return;
    const previous = highlighted.current;
    if (previous) previous.removeAttribute('data-context-help-selected');
    highlighted.current = target;
    if (active) target.setAttribute('data-context-help-selected','');
    let frame=0;
    const update = () => {
      if (!target.isConnected || !bubble.current) { setPlacement(null); return; }
      const rect = visibleRect(target);
      if (!rect) { setPlacement(null); return; }
      const width = Math.min(340, window.innerWidth-24);
      const height = Math.min(bubble.current.getBoundingClientRect().height || 120, window.innerHeight-24);
      setPlacement(positionHelp(rect,width,height,window.innerWidth,window.innerHeight));
    };
    const schedule = () => { cancelAnimationFrame(frame); frame=requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(bubble.current); observer?.observe(target);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      target.removeAttribute('data-context-help-selected');
      highlighted.current = null;
    };
  }, [active, mode, target, t]);

  const key = target?.getAttribute('data-context-help') ?? 'overview';
  const titleKey = target?.getAttribute('data-context-help-title-key');
  const bodyKey = target?.getAttribute('data-context-help-body-key');
  const isToggle = target?.hasAttribute('data-context-help-toggle');
  const lookup = (part:'title'|'body') => {
    const path = 'contextHelp.' + key + '.' + part;
    const value = t(path);
    return (value === path || value === part) ? t('contextHelp.overview.' + part) : value;
  };
  const title = mode === 'unavailable' ? t('contextHelp.unavailable.title') : isToggle ? t('contextHelp.start.title') : titleKey ? t(titleKey) : lookup('title');
  const body = mode === 'unavailable' ? t('contextHelp.unavailable.body') : isToggle ? t('contextHelp.start.body') : bodyKey ? t(bodyKey) : lookup('body');
  const detail = active ? target?.getAttribute('data-context-help-detail') : null;
  const side = placement?.side;
  const arrowStyle = side==='bottom' ? {left:placement!.arrowLeft,top:-5,borderTopWidth:1,borderLeftWidth:1}
    : side==='top' ? {left:placement!.arrowLeft,bottom:-5,borderBottomWidth:1,borderRightWidth:1}
    : side==='right' ? {top:placement!.arrowTop,left:-5,borderLeftWidth:1,borderBottomWidth:1}
    : {top:placement?.arrowTop??12,right:-5,borderTopWidth:1,borderRightWidth:1};

  return (
    <HelpContext.Provider value={{mode, toggle}}>
      {children}
      {mode !== 'off' && target && typeof document !== 'undefined' && createPortal(
        <div ref={bubble} data-context-help-popover data-testid="context-help-popover" role="status" aria-live="polite"
          className="fixed z-[10001] pointer-events-auto rounded-xl border border-violet-400 bg-background text-foreground p-3 shadow-xl"
          style={{ width:placement?.width??Math.min(340,window.innerWidth-24),left:placement?.left??0,top:placement?.top??0,visibility:placement?'visible':'hidden',maxHeight:'calc(100dvh - 24px)' }}>
          <span aria-hidden="true" className="absolute size-2.5 rotate-45 border-violet-400 bg-background" style={arrowStyle}/>
          <div className="flex items-start gap-2 relative"><HelpCircle aria-hidden="true" className="size-4 mt-0.5 shrink-0 text-violet-600 dark:text-violet-300"/>
            <strong className="text-sm flex-1 text-violet-700 dark:text-violet-200">{title}</strong>
            <button type="button" aria-label={t('contextHelp.close')} onClick={close} className="rounded p-0.5 hover:bg-muted"><X aria-hidden="true" className="size-4"/></button>
          </div>
          <div className="max-h-[min(42vh,240px)] overflow-auto text-sm leading-relaxed mt-2">
            <p>{body}</p>
            {detail && <p className="mt-2 pt-2 border-t border-violet-400/25 text-muted-foreground whitespace-pre-line break-words">{detail}</p>}
          </div>
          {active && <p className="text-xs mt-2 text-violet-700 dark:text-violet-300">{t('contextHelp.hint')}</p>}
        </div>, document.body)}
      {active && <style>{`
        html[data-context-help-active] [data-context-help]:not([data-help-region]) { cursor: help; outline: 1px dashed #9f91ff55; outline-offset: -1px; }
        html[data-context-help-active] path[data-workflow-edge] { pointer-events: stroke; cursor: help; }
        html[data-context-help-active] [data-context-help-selected] { outline: 2px solid #9f91ff !important; outline-offset: -1px; }
        html[data-context-help-active] [data-slot="tooltip-content"] { visibility: hidden !important; pointer-events:none!important; }
      `}</style>}
    </HelpContext.Provider>
  );
}
