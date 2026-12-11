'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { calculate, type Level, type Region, type ScenarioEstimate } from './model';
import './workspace.css';

const steps = ['Location', 'Seniority', 'Project hours', 'Weekly capacity'];
const icons = [
  <><path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.3"/></>,
  <><circle cx="9" cy="8" r="3"/><path d="M3.5 20v-1.2a5.5 5.5 0 0 1 11 0V20M16 5.5a3 3 0 0 1 0 5.8m1 3.2a5.2 5.2 0 0 1 3.5 4.9V20"/></>,
  <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></>,
  <><path d="M4 19V5m0 14h16M7 15l4-4 3 2 5-6"/></>,
];
const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);

function Tip({ text }: { text: string }) {
  const id = useId();
  return <span className="rs-tip-wrap"><button type="button" className="rs-tip" aria-label={`More information: ${text}`} aria-describedby={id}>i</button><span id={id} className="rs-tip-pop" role="tooltip">{text}</span></span>;
}

function Slider({ label, value, min, max, step, unit, onChange, tip, id }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (n: number) => void; tip: string; id: string }) {
  return <div className="rs-slider-block"><div className="rs-slider-label-row"><label className="rs-slider-label" htmlFor={id}>{label}</label><Tip text={tip}/><span className="rs-slider-value">{value} <small>{unit}</small></span></div><input data-magnetic id={id} type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))}/><span className="rs-range-ends"><span>{min} {unit}</span><span>{max} {unit}</span></span></div>;
}

function Counter({ value, format }: { value: number; format: (value: number) => string }) {
  const motionValue = useMotionValue(value);
  const rounded = useTransform(motionValue, current => format(current));
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (reducedMotion) { motionValue.set(value); return; }
    const controls = animate(motionValue, value, { type: 'spring', stiffness: 120, damping: 20 });
    return controls.stop;
  }, [motionValue, reducedMotion, value]);
  return <><span className="rs-sr-only">{format(value)}</span><motion.span aria-hidden="true">{rounded}</motion.span></>;
}

function Progress({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.min(100, Math.max(0, max ? value / max * 100 : 0));
  return <svg className="rs-progress" viewBox="0 0 100 8" preserveAspectRatio="none" role="img" aria-label={`${Math.round(pct)} percent`}><rect width="100" height="8" rx="4" fill="#29282a"/><motion.rect x="0" y="0" height="8" rx="4" fill={color} initial={false} animate={{ width: pct }} transition={{ type: 'spring', stiffness: 90, damping: 18 }}/></svg>;
}

export default function Workspace() {
  const [step, setStep] = useState(0);
  const [region, setRegion] = useState<Region>('US');
  const [level, setLevel] = useState<Level>('Senior');
  const [hours, setHours] = useState(120);
  const [capacity, setCapacity] = useState(30);
  const [view, setView] = useState<'Calculator' | 'Spreadsheet'>('Calculator');
  const resultsRef = useRef<HTMLElement>(null);
  const estimate = useMemo(() => calculate(region, level, hours, capacity), [region, level, hours, capacity]);
  useEffect(() => {
    const regionEnergy = region === 'US' ? .24 : .08;
    const levelEnergy = level === 'Mid' ? 0 : level === 'Senior' ? .12 : .22;
    const sliderEnergy = ((hours - 20) / 380 + (capacity - 5) / 35) * .18;
    const stepEnergy = step * .04;
    window.dispatchEvent(new CustomEvent('rate-study-energy', { detail: Math.min(.9, regionEnergy + levelEnergy + sliderEnergy + stepEnergy) }));
  }, [region, level, hours, capacity, step]);
  const stepContents = [
    <div className="rs-choice-grid" key="region">{(['US', 'Global'] as Region[]).map((item, i) => <button type="button" aria-pressed={region === item} data-magnetic key={item} className={`rs-choice ${region === item ? 'selected' : ''}`} onClick={() => setRegion(item)}><span className="rs-choice-icon">{i === 0 ? 'US' : '↗'}</span><strong>{item === 'US' ? 'United States' : 'Global talent'}</strong><small>{item === 'US' ? 'US-based rate baseline' : 'Worldwide rate baseline'}</small></button>)}</div>,
    <div className="rs-pill-row" key="level">{(['Mid', 'Senior', 'Lead'] as Level[]).map(item => <button type="button" aria-pressed={level === item} data-magnetic key={item} className={`rs-pill ${level === item ? 'selected' : ''}`} onClick={() => setLevel(item)}>{item}<span>{item === 'Mid' ? '1.0×' : item === 'Senior' ? '1.35×' : '1.65×'}</span></button>)}</div>,
    <Slider key="hours" id="rs-hours" label="Estimated project effort" value={hours} min={20} max={400} step={10} unit="hours" onChange={setHours} tip="A planning estimate for the total focused work in this project."/>,
    <Slider key="capacity" id="rs-capacity" label="Focused capacity per week" value={capacity} min={5} max={40} step={1} unit="hours / week" onChange={setCapacity} tip="The weekly hours available to move this project forward."/>,
  ];
  const directDays = estimate.direct.workDays + estimate.direct.leadDays;
  const agencyDays = estimate.agency.workDays + estimate.agency.leadDays;
  return <section className="rs-workspace" aria-label="Rate Study project estimator">
    <header className="rs-head"><div><span className="rs-kicker">THE PROJECT ESTIMATOR</span><h2><span data-reveal>Make the work</span><br/><em data-reveal>add up.</em></h2><p>Compare two ways to get the same work done.</p></div><div className="rs-head-mark" aria-hidden="true">RS<span>↘</span></div></header>
    <div className="rs-layout"><div className="rs-builder">
      <div className="rs-step-top"><span>YOUR PROJECT</span><span>0{step + 1} <i>/ 04</i></span></div>
      <nav className="rs-step-nav" aria-label="Estimator steps">{steps.map((name, i) => <button type="button" key={name} data-magnetic className={`rs-step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`} onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}: ${name}`}><span className="rs-step-dot">{i < step ? '✓' : i + 1}</span><span className="rs-step-name">{name}</span></button>)}</nav>
      <div className="rs-panel"><div className="rs-panel-title"><div className="rs-icon"><svg viewBox="0 0 24 24" aria-hidden="true">{icons[step]}</svg></div><div><span className="rs-overline">STEP 0{step + 1}</span><h3>{['Where are you hiring?', 'What level of experience?', 'How much work is involved?', 'How quickly can it move?'][step]}</h3></div></div><div className="rs-panel-body">{stepContents[step]}</div></div>
      <div className="rs-navigation"><button type="button" data-magnetic className="rs-back" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>← <span>Previous</span></button><button type="button" data-magnetic className="rs-next" onClick={() => {if(step<3){setStep(step+1);return}resultsRef.current?.focus({preventScroll:true});resultsRef.current?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'})}}>{step === 3 ? <>See estimate <span>↓</span></> : <>Continue <span>→</span></>}</button></div>
      <p className="rs-step-note">Your choices update the comparison instantly.</p>
    </div>
    <aside className="rs-results" aria-label="Estimate comparison" ref={resultsRef} tabIndex={-1}><div className="rs-results-heading"><div><span className="rs-kicker">YOUR ESTIMATE</span><h3>The difference,<br/>in real terms.</h3></div><div className="rs-view-toggle" role="group" aria-label="Results view">{(['Calculator', 'Spreadsheet'] as const).map(item => <button type="button" aria-pressed={view === item} data-magnetic key={item} onClick={() => setView(item)} className={view === item ? 'active' : ''}>{view === item && <motion.span className="rs-view-active" layoutId="rs-active-view" transition={{ type: 'spring', stiffness: 360, damping: 30 }}/>}<span>{item}</span></button>)}</div></div>
      <p className="rs-methodology"><strong>Model assumptions</strong><span>$500 agency setup · 25% markup · 2-day direct / 7-day agency lead time</span></p>
      <div className="rs-view-stage">
        <div className="rs-view-content" aria-hidden={view !== 'Calculator'}><div className="rs-dash">
          <div className="rs-savings"><span className="rs-overline">MONEY SAVED <Tip text="Agency cost minus direct cost for the same hours of work."/></span><strong><Counter value={estimate.moneySaved} format={money}/></strong><small>estimated difference per project</small></div>
          <div className="rs-metric-grid"><div><span>TIME SAVED <Tip text="Seven business days of agency lead time minus two for direct hiring."/></span><strong><Counter value={estimate.daysSaved} format={n=>String(Math.round(n))}/> <small>days</small></strong><Progress value={estimate.daysSaved} max={estimate.agency.leadDays} color="#d88b64"/></div><div><span>TIME TO IMPACT <Tip text={`Direct: ${directDays} business days from decision to delivery, including lead time. Agency: ${agencyDays} days. The bar compares the two timelines.`}/></span><strong><Counter value={directDays} format={n=>String(Math.round(n))}/> <small>days</small></strong><Progress value={directDays} max={agencyDays} color="#b8c9a2"/></div></div>
          <div className="rs-scenario-grid"><Scenario label="DIRECT" sub="Independent" estimate={estimate.direct} tint="copper"/><Scenario label="AGENCY" sub="Managed" estimate={estimate.agency} tint="sage"/></div>
        </div></div>
        <div className="rs-view-content" aria-hidden={view !== 'Spreadsheet'}><div className="rs-ledger-wrap"><table className="rs-ledger"><thead><tr><th>ESTIMATE</th><th>DIRECT</th><th>AGENCY</th></tr></thead><tbody>
          <tr><th>Hourly baseline</th><td>{money(estimate.direct.hourlyRate)} / hr</td><td>{money(estimate.agency.hourlyRate)} / hr</td></tr>
          <tr><th>Labor</th><td>{money(estimate.direct.laborCost)}</td><td>{money(estimate.agency.laborCost)}</td></tr>
          <tr><th>Agency fee (25%)</th><td>$0</td><td>{money(estimate.agency.laborCost*.25)}</td></tr><tr><th>Setup</th><td>$0</td><td>$500</td></tr>
          <tr className="rs-total"><th>Total estimate</th><td>{money(estimate.direct.totalCost)}</td><td>{money(estimate.agency.totalCost)}</td></tr>
          <tr><th>Work days</th><td>{estimate.direct.workDays}</td><td>{estimate.agency.workDays}</td></tr><tr><th>Lead days</th><td>{estimate.direct.leadDays}</td><td>{estimate.agency.leadDays}</td></tr>
          <tr><th>Time to impact</th><td>{directDays} days</td><td>{agencyDays} days</td></tr></tbody></table><p className="rs-ledger-saving">Modeled difference <strong>{money(estimate.moneySaved)}</strong></p>
        </div></div></div>
      <div className="rs-disclaimer"><span>✳</span><p>Planning estimates, not a market quote. Both scenarios assume the same work quality. Actual rates and timelines vary.</p></div>
    </aside></div>
  </section>;
}

function Scenario({ label, sub, estimate, tint }: { label: string; sub: string; estimate: ScenarioEstimate; tint: string }) {
  return <div className={`rs-scenario ${tint}`}><div className="rs-scenario-head"><div><b>{label}</b><small>{sub}</small></div><span>01 / 02</span></div><strong>{money(estimate.totalCost)}</strong><small className="rs-scenario-caption">project estimate</small><div className="rs-scenario-rule"/><div className="rs-scenario-row"><span>Modeled hourly</span><b>{money(estimate.hourlyRate)} / hr</b></div><div className="rs-scenario-row"><span>Work duration</span><b>{estimate.workDays} days</b></div><div className="rs-scenario-row"><span>Lead time</span><b>{estimate.leadDays} business days</b></div></div>;
}
