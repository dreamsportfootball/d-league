import React from 'react';
import { FileText, ExternalLink } from 'lucide-react';
import { getSeasonConfig } from '../config/seasons';

const files: {title: string; format: string; description: string; url: string | null}[] = [
  {title:'季中新增球員資料',format:'Excel',description:'新增尚未登錄於其他 D LEAGUE 球隊的球員。',url:null},
  {title:'球員轉會三方同意書',format:'PDF',description:'跨隊轉會時，由球員及雙方球隊領隊簽署。',url:null},
];
const procedures = [
  ['01','新增球員','由領隊填寫季中新增球員 Excel 名冊，依主辦指示提交完整資料及清晰近照。球員須未登錄於其他 D LEAGUE 球隊。'],
  ['02','刪除球員','由領隊 LINE 私訊主辦單位，提供球員姓名及背號，不需填寫表單。'],
  ['03','跨隊轉會','由球員本人、原球隊領隊及新球隊領隊共同簽署三方同意書，再由轉入球隊領隊提交申請，並 LINE 告知新背號。'],
];
const rules = [
  {title:'球員登錄資格',items:[
    '異動後每隊須維持 12–20 名球員，每位球員僅能登錄於一支 D LEAGUE 球隊。',
    '以 2026/11/01 為年齡基準：年滿 15 歲可登錄各級別；年滿 14 歲但未滿 15 歲者，經教練推薦及主辦審核後僅得登錄 L3；未滿 14 歲不得登錄。',
    '未滿 18 歲球員須繳交未成年球員參賽家長同意書。',
    '仍登錄於台灣企業甲級足球聯賽參賽球隊，或仍處於職業足球球隊有效合約期間的球員，不具登錄及出賽資格。',
    '登錄資料須包含姓名、出生日期、清晰近照、固定背號及其他指定資料。背號限 1–99，同隊不得重複；變更背號須事先經主辦確認，其他資料異動亦須通知主辦。'
  ]},
  {title:'申請及生效規定',items:[
    '申請須於指定期間內完整提交資料，資料不完整視為尚未完成申請。',
    '轉會生效前仍可代表原球隊出賽；生效後不得再代表原球隊。未經主辦核准，不得代表新球隊出賽。',
    '補賽或調整賽程如落於轉會期間，生效前依原名單出賽，生效後依異動後名單出賽。',
    '原有紅黃牌、停賽及紀律紀錄不因轉會、更改背號或名單異動而消除。',
    '同級別轉會的有效進球合併計算；跨級別轉會則分開計算，原級別有效進球仍保留。'
  ]},
  {title:'轉會窗以外的特殊補登',items:[
    '非轉會期間不得任意新增、更換或借用其他球隊球員。',
    '如因重大傷病或其他特殊原因需補登，須檢附相關資料向主辦申請；補登球員須未登錄於任何 D LEAGUE 球隊，不得從其他參賽球隊轉入。'
  ]}
];
const TransferDocumentsPage: React.FC = () => {
  const regulationsUrl = getSeasonConfig('2026-27').regulationsUrl;
  return (
    <div className="min-h-screen bg-white text-brand-black">
      <div className="container mx-auto max-w-5xl px-4 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16">
        <header className="mb-10 md:mb-14">
          <p className="mb-3 text-xs font-bold tracking-[0.2em] text-brand-blue">D LEAGUE 2026/27</p>
          <h1 className="font-display text-4xl font-black md:text-6xl">轉會文件</h1>
          <p className="mt-4 text-sm leading-relaxed text-neutral-600 md:text-base">球員新增、刪除及跨隊轉會申請方式與相關文件。</p>
        </header>
        <section aria-labelledby="transfer-window" className="mb-12">
          <h2 id="transfer-window" className="mb-4 text-xl font-black md:text-2xl">名單異動及轉會期間</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[{league:'L1 / L2',dates:'2027/01/11 – 01/20',effective:'2027/01/21'},{league:'L3',dates:'2027/02/01 – 02/10',effective:'2027/02/11'}].map(item=>(
              <div key={item.league} className="rounded-xl border border-neutral-200 bg-neutral-50 p-5 md:p-6">
                <p className="mb-3 font-display text-xl font-black text-brand-blue">{item.league}</p>
                <p className="text-xs text-neutral-500">申請期間</p>
                <p className="mt-1 text-lg font-bold tabular-nums">{item.dates}</p>
                <p className="mt-4 text-sm text-neutral-600">核准後生效日：<strong className="text-brand-black">{item.effective}</strong></p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-neutral-600">跨級別轉會以轉入球隊所屬級別的轉會期間為準。</p>
        </section>
        <section aria-labelledby="transfer-process" className="mb-12">
          <h2 id="transfer-process" className="mb-4 text-xl font-black md:text-2xl">申請方式</h2>
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {procedures.map(([number,title,description])=>(
              <div key={number} className="flex gap-4 py-5 md:py-6">
                <span className="font-display text-lg font-black text-brand-blue">{number}</span>
                <div><h3 className="mb-2 text-lg font-bold">{title}</h3><p className="text-sm leading-relaxed text-neutral-600 md:text-base">{description}</p></div>
              </div>
            ))}
          </div>
        </section>
        <section aria-labelledby="transfer-download" className="mb-12">
          <h2 id="transfer-download" className="mb-4 text-xl font-black md:text-2xl">文件下載</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {files.map(file=>(
              <div key={file.title} className="flex min-w-0 flex-col rounded-xl border border-neutral-200 p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-neutral-500"><FileText size={19} aria-hidden="true" />{file.format}</div>
                <h3 className="font-bold">{file.title}</h3>
                <p className="mb-4 mt-2 text-sm leading-relaxed text-neutral-600">{file.description}</p>
                {file.url ? <a href={file.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-md bg-brand-blue px-4 text-sm font-bold text-white">開啟文件 <ExternalLink size={15} aria-hidden="true" /></a> : <span className="mt-auto self-start rounded-md bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-600">尚未開放下載</span>}
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-neutral-500">填妥文件後請由領隊私下提交主辦單位，勿公開傳送球員個人資料。</p>
        </section>
        <section aria-labelledby="transfer-rules" className="mb-12">
          <h2 id="transfer-rules" className="mb-4 text-xl font-black md:text-2xl">相關規定</h2>
          <div className="space-y-6 text-sm leading-relaxed text-neutral-600 md:text-base">
            {rules.map(rule=><div key={rule.title}><h3 className="mb-2 font-bold text-brand-black">{rule.title}</h3><ul className="list-disc space-y-2 pl-5">{rule.items.map(item=><li key={item}>{item}</li>)}</ul></div>)}
          </div>
        </section>
        {regulationsUrl && <div className="border-t border-neutral-200 pt-6 text-sm text-neutral-600"><p>完整規定以 2026/27 賽季競賽規程為準。</p><a href={regulationsUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-2 font-bold text-brand-blue hover:underline">查看正式競賽規程 <ExternalLink size={15} aria-hidden="true" /></a></div>}
      </div>
    </div>
  );
};
export default TransferDocumentsPage;
