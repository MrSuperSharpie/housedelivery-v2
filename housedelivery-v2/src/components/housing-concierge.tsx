"use client";
import dynamic from 'next/dynamic';
import {useRef,useState,type ReactNode,type RefObject} from 'react';
import {MessageSquare} from 'lucide-react';
import {trackAnalyticsEvent} from '@/lib/analytics';
import {ConciergeLauncherContext} from './housing-concierge-launcher';
import styles from './housing-concierge.module.css';
const Panel=dynamic(()=>import('./housing-concierge-panel'),{ssr:false});

export function HousingConcierge({enabled,children}:{enabled:boolean;children:ReactNode}){
  const [open,setOpen]=useState(false),[loaded,setLoaded]=useState(false);
  const headerButton=useRef<HTMLButtonElement>(null),fallbackButton=useRef<HTMLButtonElement>(null);

  function show(){
    setLoaded(true);
    setOpen(true);
    trackAnalyticsEvent('concierge_opened');
  }
  function close(){
    setOpen(false);
    requestAnimationFrame(()=>(headerButton.current??fallbackButton.current)?.focus({preventScroll:true}));
  }

  return (
    <ConciergeLauncherContext.Provider
      value={enabled?<Launcher buttonRef={headerButton} open={open} loaded={loaded} onOpen={show} inHeader/>:null}
    >
      {children}
      {enabled?(
        <div data-concierge data-clarity-mask="true">
          <div className={styles.fallback}>
            <Launcher buttonRef={fallbackButton} open={open} loaded={loaded} onOpen={show}/>
          </div>
          {loaded?<Panel open={open} onClose={close}/>:null}
        </div>
      ):null}
    </ConciergeLauncherContext.Provider>
  );
}

function Launcher({buttonRef,open,loaded,onOpen,inHeader=false}:{
  buttonRef:RefObject<HTMLButtonElement|null>;
  open:boolean;
  loaded:boolean;
  onOpen:()=>void;
  inHeader?:boolean;
}){
  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles.launcher}
      data-concierge=""
      data-concierge-header={inHeader?'':undefined}
      data-clarity-mask="true"
      aria-label="Housing Concierge"
      title="Housing Concierge"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={loaded?'housing-concierge-panel':undefined}
      onClick={onOpen}
    >
      <span className={styles.launcherIcon}><MessageSquare size={18} strokeWidth={1.5} aria-hidden="true"/></span>
      <span className={styles.launcherLabel}>Housing Concierge</span>
    </button>
  );
}
