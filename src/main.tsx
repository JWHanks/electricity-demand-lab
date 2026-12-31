import React,{Suspense,lazy,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {siteURL,markReady} from './data.ts';
import {useChoices,geographies,researchSectors} from './common.tsx';
const Explorer=lazy(()=>import('./Explorer.tsx'));
const NormalWeather=lazy(()=>import('./NormalWeather.tsx'));
const Weather=lazy(()=>import('./Weather.tsx'));
const Forecast=lazy(()=>import('./Forecast.tsx'));
function Home(){useChoices({geo:{default:'IN',values:Object.keys(geographies)},sector:{default:'ALL',values:Object.keys(researchSectors)}});useEffect(markReady,[]);return null;}
function Methods(){useEffect(markReady,[]);return null;}
class Boundary extends React.Component<{children:React.ReactNode},{error:boolean}>{state={error:false};static getDerivedStateFromError(){return {error:true};}render(){return this.state.error?<section className="workspace error" role="alert"><h2>The interactive view could not be displayed</h2><p>Reload this page or use the methods page to download the archived data. The static research text remains available.</p><a href={siteURL('methods/index.html')}>Methods and downloads</a></section>:this.props.children;}}
const target=document.getElementById('app');if(target){const page=target.dataset.page;createRoot(target).render(<Boundary><Suspense fallback={<div className="load-state" role="status">Opening the interactive view…</div>}>{page==='data'?<Explorer/>:page==='normal-weather'?<NormalWeather/>:page==='weather'?<Weather/>:page==='forecast'?<Forecast/>:page==='methods'?<Methods/>:<Home/>}</Suspense></Boundary>);}
