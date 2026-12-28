"use client";

/**
 * Highrise — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ArrowLeft, ArrowRight, Pause, Play, X, Sun, Moon } from "./icons";
import { CobaltBarsHero } from "./CobaltBarsHero";
import { duration, paletteAt, surfaceAt, views } from "./daylight";
import { elevation, washMask } from "./elevation";
import s from "./highrise.module.css";

const sections = ["Building", "Residences", "Neighborhood"];
const homes = [
  { name: "The Loft", info: "1 bedroom · 780 sq ft", view: "East", floor: "08–19", detail: "A corner living room catches the first light over the city. Sliding oak screens separate the bedroom from the open kitchen." },
  { name: "The Terrace", info: "2 bedrooms · 1,260 sq ft", view: "West", floor: "20–35", detail: "The living room opens onto a sheltered terrace facing the river. Both bedrooms sit on the quieter courtyard side." },
  { name: "The Penthouse", info: "3 bedrooms · 2,140 sq ft", view: "Panoramic", floor: "36–38", detail: "A full floor above the river, with a private lift landing, a wraparound terrace and a kitchen overlooking the skyline." },
];

export interface HighriseProps {
  /** A still picture of the skyline, shown until it draws. */
  poster?: string;
  /** The same for screens up to 640px wide. */
  posterPhone?: string;
}

/** The words and the homes are in this file, ready for you to change. */
export function Highrise({ poster, posterPhone }: HighriseProps) {
  const [night, setNight] = useState(false);
  const [phase, setPhase] = useState(0);
  const position = useRef(0);
  const colors = paletteAt(phase);
  const surface = surfaceAt(phase, colors[0]);
  useEffect(() => {
    const start = position.current;
    const end = Number(night);
    if (start === end) return;
    const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let id: number;
    function tick(now: number) {
      const step = instant ? 1 : Math.max(0, (now-began)/duration);
      const t = step >= Math.abs(end-start) ? end : start + Math.sign(end-start)*step;
      position.current = t;
      setPhase(t);
      if (t !== end) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [night]);
  const modal = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(true);

  const [section, setSection] = useState(0);
  const [home, setHome] = useState(0);
  const current = homes[home];

  function show(index: number) {
    setSection(index);
    if (!modal.current?.open) modal.current?.showModal();
  }
  return <section className={s.hero} style={{ backgroundColor: colors[0], "--blend": surface.blend, "--ink": surface.ink, "--paper": surface.paper } as React.CSSProperties} aria-label="Highrise">
    <div className={s.city} aria-hidden="true">
      <CobaltBarsHero colors={colors} paused={!playing} poster={poster} posterPhone={posterPhone} />
      <div className={s.wash} style={{maskImage:washMask,background:colors[0]}}/>
      <svg className={s.lines} viewBox="0 0 1920 1080" preserveAspectRatio="none">
        <path d={elevation} fill="none" stroke={surface.facade} strokeWidth="1.25"/>
      </svg>
    </div>
    <div className={s.right}>
        <button className={s.mode} role="switch" aria-checked={night} onClick={()=>setNight(!night)} aria-label="Night view">
          <Sun/><Moon/>
        </button>
        <button className={s.circle} onClick={()=>setPlaying(!playing)} aria-label={playing?"Pause skyline":"Play skyline"}>
          {playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}
        </button>
    </div>
    <div className={s.copy}>
      <h1><span>A home</span> above<br/>the rooftops.</h1>
      <p>One- to three-bedroom residences with floor-to-ceiling windows overlooking the skyline or the river.</p>
      <button className={s.cta} onClick={()=>show(1)}>Explore residences</button>
    </div>
    <section className={s.panel} style={{backgroundColor:surface.panel}} aria-label="Residence guide">
      <div className={s.intro}>
        <div>
          <button className={s.label} onClick={()=>show(0)}>Highrise / The building <ArrowUpRight/></button>
          <h2>Morning light or<br/>river sunsets?</h2>
        </div>
        <button className={s.local} onClick={()=>show(2)}>Explore the neighborhood <ArrowRight/></button>
      </div>
      <div className={s.cards}>
        {homes.map((h,i)=><button key={h.name} onClick={()=>{setHome(i);show(1)}}>
          <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d={views[i]}/></svg>
          <strong>{h.name}</strong>
          <span>{["East · Sunrise","West · Sunset","Panoramic"][i]}</span>
          <ArrowUpRight/>
        </button>)}
      </div>
    </section>
    <dialog ref={modal} className={s.sheet} aria-labelledby="highrise-title"
      onClick={e=>{if(e.target===e.currentTarget) modal.current?.close()}}>
      <div className={s.inner}>
        <div className={s.row}>
          <h2 id="highrise-title">{sections[section] ?? "Highrise"}</h2>
          <button className={s.circle} aria-label="Close" onClick={()=>modal.current?.close()}><X/></button>
        </div>
        {section===1 ? <>
          <div className={s.row}><span>{home+1} / {homes.length}</span><div className={s.arrows}>
            {[-1,1].map(n=><button key={n} className={s.circle} aria-label={n<0?"Previous residence":"Next residence"} onClick={()=>setHome((home+n+homes.length)%homes.length)}>{n<0?<ArrowLeft/>:<ArrowRight/>}</button>)}
          </div></div>
          <div aria-live="polite">
            <h3>{current.name}</h3>
            <p>{current.info}</p><p>{current.detail}</p>
            <div className={s.item}>Floors <span>{current.floor}</span></div>
            <div className={s.item}>View <span>{current.view}</span></div>
          </div>
        </> : <>
          <h3>{section===0?"Above street level":"Along the river"}</h3>
          <p>{section===0?"The first homes sit eight floors above the street. East-facing lofts catch the morning sun. On the west side, deep terraces frame the sunset over the river.":"A tree-lined path follows the river past the old warehouses. Turn inland for small galleries, cafés and the weekend market."}</p>
          <button className={s.item} onClick={()=>show(1)}>Explore residences <ArrowRight/></button>
        </>}
      </div>
    </dialog>
  </section>;
}
