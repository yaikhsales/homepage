import React, { useState } from 'react';
import { ScanLine, MonitorPlay, ClipboardList, Building2, Store, Wrench, Package, Home, LayoutGrid, UserRound, ShieldCheck, Phone, BarChart3, Timer, ShoppingBag, Boxes, Plus, Bell, ArrowLeft, FileText, Heart, MessageCircle, Share2, Play } from 'lucide-react';
import { DASHBOARD_DATA } from '../data/module';
import './YaiMobileWorkspace.css';
import ServiceMarket from './ServiceMarket';
import PhsarMarket from './PhsarMarket';
import YaiShortVideoFeed from './YaiShortVideoFeed';
import { useTranslation } from '../translate/TranslationContext';
import { DeviceFlag, useDeviceLang } from './deviceLang';
import { m4Job, m4Busy, m4BusyLine, isGeneral, PRIVATE, MONEY } from '../chatbot/m4-gate';

const asset = path => `${process.env.PUBLIC_URL}/${path}`;
const modules = DASHBOARD_DATA.flatMap(section => section.groups.flatMap(group => group.modules));
const corporate = [ ['YACC', 'accountant', FileText], ['YHR', 'yhr', UserRound], ['YADMIN', 'support-ticket', Building2], ['YCSR', 'digital-audit', ClipboardList] ];
const production = [ ['QMS', 'yqms', ShieldCheck], ['Call out', 'call-out', Phone], ['FC', 'fc', BarChart3], ['CE', 'ce', FileText], ['YTM', 'ytm', Timer], ['4DP', '4dp', LayoutGrid], ['YPI', 'ypi', Timer], ['MRP', 'mrp', Package], ['YM SHOP', 'y-shop', ShoppingBag], ['YTM SHOP', 'ytm-shop', Boxes] ];
const markets = [ ['Phsar Market', Store, 'Products from your community — produce, food, crafts and local goods.', '128 shops'], ['Service Market', Wrench, 'Find maintenance, transport, cleaning and other workplace services.', '3 requests'], ['Factory Supply Market', Package, 'Source consumables, spare parts and maintenance materials.', '2 orders'], ['My Yai', null, 'Your assistant for work, learning and everyday questions.', 'ask me'] ];

export default function YaiMobileWorkspace({ variant = 'phone', onModuleClick }) {
  const [tab, setTab] = useState('Home');
  const [videoExpanded, setVideoExpanded] = useState(false);
  const [panel, setPanel] = useState(null);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [asking, setAsking] = useState(false);
  const { language, changeLanguage } = useTranslation();
  const [lang, , nextLang] = useDeviceLang();
  // My Yai answers here, on the device, in the device's language.
  const askYai = async e => {
    e.preventDefault();
    const question = query.trim();
    if (!question || asking) return;
    if (PRIVATE.test(question.toLowerCase()) || MONEY.test(question.toLowerCase())) { setMessage({ text: 'Pay, health and money questions are answered by HR and Accounting only.' }); return; }
    if (m4Busy()) { setMessage({ text: m4BusyLine(lang), said: true }); return; }
    setAsking(true); setMessage('');
    const reply = await m4Job('boss/query', { question, lang, ...(isGeneral(question) ? { general: true } : {}) }, 45000);
    const answer = typeof reply?.answer === 'string' ? reply.answer.trim() : '';
    setAsking(false);
    setMessage({ text: answer || m4BusyLine(lang), said: true });
  };
  const goHome = () => { setTab('Home'); setPanel(null); setMessage(''); setVideoExpanded(false); };
  const goBack = goHome;
  const openModule = id => { const module = modules.find(item => item.id === id); if (!module || !onModuleClick) return; if (lang !== language) changeLanguage(lang); onModuleClick(module); };
  const tile = ([title, id, Icon]) => <button key={id} className="ym-module" onClick={() => openModule(id)}><span><Icon size={21.6} strokeWidth={1.8} /></span><b>{title}</b></button>;
  return <div className={`ym-workspace ym-${variant}`} data-lang={lang} lang={lang} aria-label={`${variant === 'phone' ? 'Mobile' : 'iPad'} Yai application`}>
    <header className="ym-profile"><img src={asset('assets/about-us/teams/gamini.png')} alt="Gamini" /><div><b>Gamini Ka</b><span>Texlink · TL02</span></div><button aria-label="Notifications" onClick={() => setPanel({ title: 'Notifications', body: 'Your work notices and important updates appear here.' })}><Bell size={14.4} /></button><button className="ym-flag" type="button" aria-label="Change language" onClick={nextLang}><DeviceFlag code={lang} /></button><button aria-label="Quick actions" onClick={() => setTab('Services')}><Plus size={14.4} /></button></header>
    {(panel || tab !== 'Home' || videoExpanded) && <nav className="ym-top-navigation" aria-label={`${variant} workspace navigation`}><button aria-label="Go back to app home" onClick={goBack}><ArrowLeft size={16} />Back</button></nav>}
    <div className="ym-attendance"><span>Today <i /></span><span>00:00 / 08:00</span><span>Weekly 14:52 h</span><span>6.5 d</span></div>
    {videoExpanded ? <div className="ym-full-feed"><YaiShortVideoFeed lang={lang} expanded onClose={() => setVideoExpanded(false)} /></div> : <div className="ym-scroll">
      {panel?.title === 'Phsar Market' ? <PhsarMarket lang={lang} /> : panel?.title === 'Service Market' ? <ServiceMarket lang={lang} /> : panel ? <div className="ym-panel"><button className="ym-back" onClick={() => { setPanel(null); setMessage(''); }}><ArrowLeft size={14.4} /> Back</button><h4>{panel.title}</h4><p>{panel.body}</p>{panel.title === 'My Yai' && <form onSubmit={askYai}><label>Ask Yai<input value={query} onChange={e => setQuery(e.target.value)} placeholder="How can Yai help?" /></label><button type="submit" disabled={asking}>{asking ? 'Thinking…' : 'Ask'}</button>{message && <p className="ym-answer" role="status" {...(message.said ? { 'data-no-i18n': '' } : {})}>{message.text}</p>}</form>}{panel.title === 'My Requests' && <button className="ym-panel-action" onClick={() => openModule('support-ticket')}>Open support requests</button>}{panel.title === 'My Learn' && <button className="ym-panel-action" onClick={() => openModule('training')}>Open training</button>}</div> : tab === 'Profile' ? <div className="ym-panel"><img className="ym-profile-large" src={asset('assets/about-us/teams/gamini.png')} alt="Gamini" /><h4>Gamini Ka</h4><p>Texlink · TL02</p><p>My profile · language · workplace support</p><button className="ym-panel-action" onClick={() => openModule('yhr')}>Open YHR</button></div> : <>
        {tab === 'Home' && <div className="ym-hero"><div className="ym-video"><button type="button" className="ym-vcard" aria-label="Open the Yai video feed" onClick={() => setVideoExpanded(true)}><img src={asset('IMG/mobile/yai-feed-staff.webp')} alt="" /><span className="ym-vside"><span><Heart size={12} /><b>2.4k</b></span><span><MessageCircle size={12} /><b>318</b></span><span><Share2 size={12} /><b>Share</b></span></span><span className="ym-vmeta"><b>@yaikh2025 · Ai for garment factory</b><small>Run your factory from your phone</small></span><span className="ym-vplay"><Play size={14} fill="currentColor" /></span></button></div><div className="ym-markets">{markets.map(([title, Icon, body, count]) => <button key={title} onClick={() => setPanel({ title, body })}><span>{Icon ? <Icon size={22.8} /> : <img src={asset('assets/modules-image/top-bot.png')} alt="Yai" />}</span><b>{title}</b><small>{count}</small></button>)}</div></div>}
        <div className="ym-tools">{[['Scan', ScanLine, 'Read Yai QR codes and open the matching work item.'], ['My Learn', MonitorPlay, 'Training, learning records and workplace guidance.'], ['My Requests', ClipboardList, 'Support tickets and item requests.'], ['Organizations', Building2, 'Your workplace, HR and organization services.']].map(([title, Icon, body]) => <button key={title} onClick={() => setPanel({ title, body })}><span><Icon size={22.8} /></span><b>{title}</b></button>)}</div>
        <div className="ym-section-title ym-orange"><span />Corporate Services<span /></div><div className="ym-corporate">{corporate.map(tile)}</div>
        <div className="ym-section-title ym-green"><span />Production<span /></div><div className="ym-production">{production.map(tile)}</div>
        <div className="ym-interface-note">Interactive interface preview · modules open the connected workspace</div>
      </>}
    </div>}
    <nav className="ym-nav" aria-label={`${variant} app navigation`}>{[['Home', Home], ['Services', LayoutGrid], ['My Yai', null], ['Profile', UserRound]].map(([title, Icon]) => <button key={title} aria-label={title} aria-pressed={tab === title} className={tab === title ? 'active' : ''} onClick={() => { setTab(title); setPanel(title === 'My Yai' ? { title, body: 'Your assistant for work, learning and everyday questions.' } : null); }}><span>{Icon ? <Icon size={20.4} /> : <img src={asset('assets/modules-image/top-bot.png')} alt="" />}</span>{title}</button>)}</nav>
  </div>;
}
