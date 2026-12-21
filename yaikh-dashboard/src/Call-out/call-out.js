import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from '../translate/TranslationContext';

const CallOut = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [qualityAlerts, setQualityAlerts] = useState([]);

    const loadQualityAlerts = useCallback(async () => {
        try {
            const responses = await Promise.all(['first-output', 'endline'].map(mode => fetch(`/api/yqms/sewing?mode=${mode}`, { credentials: 'same-origin', cache: 'no-store' })));
            const payloads = await Promise.all(responses.map(response => response.json()));
            const failed = payloads.find(payload => !payload.ok);
            if (failed) throw new Error(failed.error || 'Could not load live quality call-outs.');
            const first = payloads[0].records.filter(row => row.decision !== 'approved').map(row => ({ ...row, kind: 'startup' }));
            const endline = payloads[1].records.filter(row => row.result !== 'pass' && row.repairStatus === 'open').map(row => ({ ...row, kind: 'endline' }));
            setQualityAlerts([...first, ...endline].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        } catch (error) { setQualityAlerts([]); }
    }, []);
    useEffect(() => { loadQualityAlerts(); }, [loadQualityAlerts]);

    const handleRefresh = () => {
        loadQualityAlerts();
    };

    // Demo call-out board (simulated factory — invented orders). Each cell = one call-out:
    // ok (green), query (orange), defect / stop (red). The column takes its worst cell.
    // Same orders as YQMS → QC File / YPI tech-packs (YAIAA46–51), so the modules match.
    const ORDERS = ['YAIAA46', 'YAIAA47', 'YAIAA48', 'YAIAA49', 'YAIAA50', 'YAIAA51'];
    const pattern = (seed, n) => Array.from({ length: n }, (_, k) => {
        const v = (seed * 37 + k * 11) % 23;
        return { order: `${ORDERS[(seed + k) % ORDERS.length]}-${1 + ((seed + k) % 3)}`, status: v < 3 ? 'red' : v < 8 ? 'orange' : 'green' };
    });
    const generateLineData = () => {
        const data = {};
        for (let i = 1; i <= 7; i++) data[`Line ${i}`] = pattern(i, 3); // 7 sewing lines (L01–L07), as in HR
        return data;
    };
    const worst = (items) => (items.some(x => x.status === 'red') ? 'red' : items.some(x => x.status === 'orange') ? 'orange' : 'green');

    // Helper function to translate line titles
    const translateLineTitle = (title) => {
        if (title.startsWith('Line ')) {
            const lineNum = title.replace('Line ', '');
            return t(`line${lineNum}`);
        }
        return title;
    };

    const sewingData = generateLineData();

    const finishingInputData = Object.fromEntries('ABCDEFGHIJ'.split('').map((a, i) => [a, pattern(40 + i, 2)]));

    const packingData = Object.fromEntries('ABCDEFGHIJ'.split('').map((a, i) => [a, pattern(70 + i, 2)]));

    // Row-label column (was an empty 150px spacer): Khmer above English, sticky on scroll.
    const renderEmptyColumn = (maxItems = 3, unitKm = 'ខ្សែ', unitEn = 'Line') => {
        const Lbl = ({ km, en }) => (
            <span className="leading-tight text-center"><span className="block text-[10px] text-gray-400">{km}</span><span className="block text-xs font-semibold text-white">{en}</span></span>
        );
        return (
            <div key="labels" className="sticky left-0 z-10 flex flex-col border-r border-gray-600 w-[96px] max-w-[96px] flex-shrink-0 box-border bg-gray-800">
                <div className="bg-gray-800 border-b border-gray-600 p-1 text-center min-h-[80px] flex items-center justify-center">
                    <Lbl km="ស្ថានភាព" en="Status" />
                </div>
                <div className="bg-gray-800 border-b border-gray-600 p-2 text-center min-h-[40px] flex items-center justify-center">
                    <Lbl km={unitKm} en={unitEn} />
                </div>
                <div className="flex-1 bg-gray-900">
                    {Array.from({ length: maxItems }).map((_, idx) => (
                        <div key={idx} className="p-1 border-b border-gray-700 text-center min-h-[40px] flex items-center justify-center">
                            <Lbl km={`ម៉ូដ ${idx + 1}`} en={`Style ${idx + 1}`} />
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const CELL = { green: { icon: '✅', text: 'text-green-300' }, orange: { icon: '❓', text: 'text-orange-300' }, red: { icon: '❌', text: 'text-red-300' } };
    const renderGridColumn = (title, items, columnColor = null) => {
        // Determine colors for data area based on columnColor
        let dataBgColor = 'bg-gray-900';
        let textColor = 'text-white';
        let borderColor = 'border-gray-600';
        let emojiIcon = null;
        let statusIcon = null;
        
        if (columnColor === 'green') {
            dataBgColor = 'bg-green-900/20';
            textColor = 'text-green-300';
            borderColor = 'border-green-500';
            emojiIcon = '😊'; // Happy icon for green
            statusIcon = '✅'; // Checkmark icon for green
        } else if (columnColor === 'red') {
            dataBgColor = 'bg-red-900/20';
            textColor = 'text-red-300';
            borderColor = 'border-red-500';
            emojiIcon = '😢'; // Crying icon for red
            statusIcon = '❌'; // X icon for red
        } else if (columnColor === 'orange') {
            dataBgColor = 'bg-orange-900/20';
            textColor = 'text-orange-300';
            borderColor = 'border-orange-500';
            emojiIcon = '😟'; // Worried icon for orange
            statusIcon = '❓'; // Question mark icon for orange
        }
        
        return (
        <div key={title} className={`flex flex-col border-r ${borderColor} w-[150px] max-w-[150px] flex-shrink-0 box-border`}>
            {/* Icon Row */}
            <div className="bg-gray-800 border-b border-gray-600 p-1 text-center min-h-[80px] flex items-center justify-center">
                {emojiIcon ? (
                    <span className="text-6xl">
                        {emojiIcon}
                    </span>
                ) : (
                    <div className="w-10 h-10"></div>
                )}
            </div>
            {/* Line Header Row */}
            <div className="bg-gray-800 border-b border-gray-600 p-2 text-center min-h-[40px] flex items-center justify-center">
                <span className="text-white font-semibold text-sm whitespace-nowrap">{translateLineTitle(title)}</span>
            </div>
            {/* Data Rows */}
            <div className={`flex-1 ${dataBgColor}`}>
                {items.length > 0 ? (
                    items.map((item, idx) => (
                        <div 
                            key={idx} 
                            className={`px-2 py-1 border-b border-gray-700 text-xs ${CELL[item.status]?.text || textColor} flex items-center justify-center gap-1.5 min-h-[40px]`}
                        >
                            <span className="text-xl">{CELL[item.status]?.icon || statusIcon}</span>
                            <span className="font-mono text-[11px]">{item.order}</span>
                        </div>
                    ))
                ) : (
                    <div className={`p-2 ${textColor}/50 text-xs text-center min-h-[40px] flex items-center justify-center`}>-</div>
                )}
            </div>
        </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-gray-900 flex flex-col overflow-hidden z-[100]">
            <style>{`
                .scrollbar-thin::-webkit-scrollbar {
                    height: 8px;
                }
                .scrollbar-thin::-webkit-scrollbar-track {
                    background: #1f2937;
                }
                .scrollbar-thin::-webkit-scrollbar-thumb {
                    background: #4b5563;
                    border-radius: 4px;
                }
                .scrollbar-thin::-webkit-scrollbar-thumb:hover {
                    background: #6b7280;
                }
            `}</style>
            {/* Top Filter Bar */}
            <div className="bg-gray-800 border-b border-gray-700 px-4 py-2.5 flex items-center gap-2 flex-wrap">
                <span className="text-gray-300 text-sm font-semibold">Call-out board · Sewing · Finishing · Packing</span>
                <span className="text-xs text-gray-400 ml-2">✅ OK · ❓ Query · ❌ Defect / stop</span>
                <button
                    onClick={handleRefresh}
                    className="px-4 py-1.5 rounded text-sm font-medium bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors flex items-center gap-1.5"
                >
                    <RefreshCw size={16} />
                    {t('refresh')}
                </button>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto bg-gray-900 p-4">
                {qualityAlerts.length > 0 && (
                <section className="mb-6 rounded-xl border border-emerald-700 bg-gray-800 p-4 text-white">
                    <h2 className="text-lg font-bold mb-2">Live sewing quality call-outs</h2>
                    <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{qualityAlerts.map(row => <div key={row._id} className="rounded-lg border border-gray-600 bg-gray-900 p-3 text-sm">
                        <b>{row.kind === 'startup' ? 'Startup review / hold' : 'End-line repair / recheck'} · {row.line}</b>
                        <p>MO {row.mo} · {row.style}{row.pieceId ? ` · Piece ${row.pieceId}` : ''}</p>
                        <p>To: {row.kind === 'startup' ? 'QA leader / manager, sewing supervisor and line leader' : `Line leader and sewing supervisor${row.machine ? ', mechanic' : ''}; QA leader for recurrence`}</p>
                        <p>{row.defects?.join(', ') || (row.decision === 'pending-qa' ? 'Awaiting QA review' : 'Check startup cause')}</p>
                        <button className="text-emerald-300 font-bold" onClick={() => navigate(row.kind === 'startup' ? '/dashboard/yqms/first-output-sewing' : '/dashboard/yqms/endline-check')}>Open quality record →</button>
                    </div>)}</div>
                </section>
                )}
                {/* Sewing Section */}
                <div className="mb-5">
                    <div className="text-white font-bold text-base mb-2 px-1">{t('sewing')}</div>
                    <div className="bg-gray-800 border border-gray-700 overflow-hidden">
                        <div className="flex overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
                            {renderEmptyColumn(Math.max(...Object.values(sewingData).map(items => items.length)))}
                            {Object.entries(sewingData).map(([line, items]) => {
                                return renderGridColumn(line, items, worst(items));
                            })}
                        </div>
                    </div>
                </div>

                {/* Finishing Input Section */}
                <div className="mb-5">
                    <div className="text-white font-bold text-base mb-2 px-1">Finishing </div>
                    <div className="bg-gray-800 border border-gray-700 overflow-hidden">
                        <div className="flex overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
                            {renderEmptyColumn(Math.max(...Object.values(finishingInputData).map(items => items.length)), 'តំបន់', 'Area')}
                            {Object.entries(finishingInputData).map(([area, items]) => {
                                return renderGridColumn(area, items, worst(items));
                            })}
                        </div>
                    </div>
                </div>

                {/* Packing Section */}
                <div className="mb-5">
                    <div className="text-white font-bold text-base mb-2 px-1">{t('packing')}</div>
                    <div className="bg-gray-800 border border-gray-700 overflow-hidden">
                        <div className="flex overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
                            {renderEmptyColumn(Math.max(...Object.values(packingData).map(items => items.length)), 'តំបន់', 'Area')}
                            {Object.entries(packingData).map(([area, items]) => {
                                return renderGridColumn(area, items, worst(items));
                            })}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default CallOut;

