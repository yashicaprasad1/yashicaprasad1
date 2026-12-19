import {describe,it,expect} from 'vitest';
import {underwater,monthlyEpisodes,completedMonthlyRows,calendarReturn,currentMonthCandle,monthlySeasonality,returnSummary} from '../lib/monthly';
const bars=(prices:number[])=>prices.map((close,i)=>({date:`2025-${String(i+1).padStart(2,'0')}-02`,close}));
describe('monthly risk rules',()=>{
 it('counts positive and negative months, including flat months in the win-rate denominator',()=>{
  const summary=returnSummary([10,-5,0,null,NaN]);
  expect(summary).toMatchObject({up:1,down:1,flat:1,count:3});
  expect(summary.winRate).toBeCloseTo(100/3);
  expect(summary.average).toBeCloseTo(5/3);
 });
 it('excludes unfinished months and uses each calendar month’s available history',()=>{
  const r=monthlySeasonality([{date:'2024-01-02',close:100,changePct:10},{date:'2025-01-02',close:100,changePct:-2},{date:'2025-02-03',close:100,changePct:6},{date:'2026-01-02',close:100,changePct:90}],'2026-01');
  expect(r.months[0]).toMatchObject({up:1,down:1,count:2,winRate:50,average:4});
  expect(r.months[1]).toMatchObject({count:1,winRate:100,average:6});
  expect(r.months[2]).toMatchObject({count:0,winRate:null,average:null});
 });
 it('summarizes compounded returns only for complete years',()=>{
  const full=bars(Array(12).fill(100)).map(b=>({...b,changePct:1}));
  const r=monthlySeasonality([...full,{date:'2026-01-02',close:100,changePct:-50}]);
  expect(r.annual).toMatchObject({up:1,down:0,count:1,winRate:100});
  expect(r.annual.average).toBeCloseTo((1.01**12-1)*100);
 });
 it('resets daily running peak to the selected window',()=>{expect(underwater(bars([100,80,120,90])).map(p=>p.drawdown)).toEqual([0,-19.999999999999996,0,-25]);expect(underwater(bars([80,120,90]))[0]?.drawdown).toBe(0);});
 it('stores exact episode metrics and a separate active period',()=>{const r=monthlyEpisodes(bars([100,80,90,100,75]));expect(r.episodes[0]).toEqual({start:'2025-01-02',end:'2025-02-02',length:1,recoveryBy:'2025-04-02',recoveryTime:2,underwaterPeriod:3,drawdown:-19.999999999999996});expect(r.activeEpisode).toEqual({start:'2025-04-02',end:'2025-05-02',length:1,recoveryBy:null,recoveryTime:null,underwaterPeriod:1,drawdown:-25});});
 it('keeps only the five worst recovered episodes plus the current active episode',()=>{const r=monthlyEpisodes(bars([100,90,100,80,100,70,100,60,100,50,100,40,100,30]));expect(r.episodes).toHaveLength(5);expect(r.episodes.map(e=>Math.round(e.drawdown))).toEqual([-60,-50,-40,-30,-20]);expect(Math.round(r.activeEpisode?.drawdown??0)).toBe(-70);});
 it('excludes the current incomplete month and uses previous monthly close',()=>{expect(completedMonthlyRows(bars([100,110,120]),'2025-03-15')).toEqual([{date:'2025-01-02',close:100,change_pct:null},{date:'2025-02-02',close:110,change_pct:10.000000000000009}]);});
 it('does not invent a full-year return for incomplete history',()=>{expect(calendarReturn(bars([100]).map(b=>({...b,changePct:2})),'2025')).toBeNull();expect(calendarReturn(bars(Array(12).fill(100)).map(b=>({...b,changePct:0})),'2025')).toBe(0);});
 it('calculates current-month return from the previous monthly close through the latest daily close',()=>{
  const monthly=[{date:'2026-11-02',close:100,changePct:4}];
  const daily=[{date:'2026-11-30',close:110},{date:'2026-12-01',close:112},{date:'2026-12-11',close:120}];
  const current=currentMonthCandle(monthly,daily);
  expect(current).toMatchObject({date:'2026-12-01',close:120,asOf:'2026-12-11'});
  expect(current?.changePct).toBeCloseTo(20);
 });
 it('does not replace an already stored month with a partial month',()=>{
  expect(currentMonthCandle([{date:'2026-12-01',close:110,changePct:10}],[{date:'2026-12-11',close:120}])).toBeNull();
 });
});
