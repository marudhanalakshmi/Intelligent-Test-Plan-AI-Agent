import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { FileText, Trash2, Eye, X, Download, Copy, Clock, ChevronRight, Bot } from 'lucide-react';
import { testplanApi } from '../services/api';

function formatDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

const providerBadge = {
    groq: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    ollama: 'bg-green-500/20 text-green-400 border-green-500/30',
};

export default function History() {
    const [plans, setPlans] = useState([]);
    const [selected, setSelected] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        testplanApi.getHistory()
            .then(data => { setPlans(data); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    const viewPlan = async (id) => {
        try {
            const plan = await testplanApi.getById(id);
            setSelected(plan);
        } catch { toast.error('Failed to load plan'); }
    };

    const deletePlan = async (id, e) => {
        e.stopPropagation();
        await testplanApi.delete(id);
        setPlans(ps => ps.filter(p => p.id !== id));
        if (selected?.id === id) setSelected(null);
        toast.success('Deleted');
    };

    const copyContent = () => {
        navigator.clipboard.writeText(selected.content);
        toast.success('Copied!');
    };

    const downloadContent = () => {
        const blob = new Blob([selected.content], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url;
        a.download = `TestPlan-${selected.ticketId || 'export'}.md`;
        a.click(); URL.revokeObjectURL(url);
    };

    return (
        <div className="flex h-full animate-fade-in">
            {/* List panel */}
            <div className="w-80 border-r border-gray-800 flex flex-col">
                <div className="p-6 border-b border-gray-800">
                    <h2 className="text-xl font-bold text-white">History</h2>
                    <p className="text-sm text-gray-400">{plans.length} test plan{plans.length !== 1 ? 's' : ''}</p>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-1">
                    {loading && (
                        <div className="text-center py-12 text-gray-500">Loading…</div>
                    )}
                    {!loading && plans.length === 0 && (
                        <div className="text-center py-12">
                            <FileText size={36} className="text-gray-700 mx-auto mb-3" />
                            <p className="text-gray-500 text-sm">No test plans yet</p>
                            <p className="text-gray-600 text-xs mt-1">Generate your first plan from the Dashboard</p>
                        </div>
                    )}
                    {plans.map(plan => (
                        <button key={plan.id} onClick={() => viewPlan(plan.id)}
                            className={`w-full text-left px-3 py-3 rounded-xl transition-all group ${selected?.id === plan.id ? 'bg-blue-600/20 border border-blue-500/30' : 'hover:bg-gray-800 border border-transparent'}`}>
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`badge border text-xs ${providerBadge[plan.provider] || 'bg-gray-700 text-gray-400 border-gray-600'}`}>{plan.provider}</span>
                                        <span className="font-mono text-blue-400 text-xs font-semibold">{plan.ticketId}</span>
                                    </div>
                                    <p className="text-gray-300 text-sm truncate">{plan.ticketSummary || plan.preview}</p>
                                    <p className="text-gray-500 text-xs mt-1 flex items-center gap-1"><Clock size={10} />{formatDate(plan.createdAt)}</p>
                                </div>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button className="btn-ghost p-1 text-red-400 hover:text-red-300" onClick={e => deletePlan(plan.id, e)}><Trash2 size={13} /></button>
                                    <ChevronRight size={14} className="text-gray-600" />
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Content panel */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {selected ? (
                    <>
                        <div className="p-5 border-b border-gray-800 flex items-center justify-between flex-shrink-0">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="font-mono text-blue-400 font-semibold">{selected.ticketId}</span>
                                    <span className={`badge border ${providerBadge[selected.provider] || ''}`}>{selected.provider} · {selected.model}</span>
                                </div>
                                <p className="text-gray-400 text-sm mt-0.5">{selected.ticketSummary}</p>
                            </div>
                            <div className="flex gap-2">
                                <button className="btn-secondary flex items-center gap-1.5 text-sm" onClick={copyContent}><Copy size={13} />Copy</button>
                                <button className="btn-secondary flex items-center gap-1.5 text-sm" onClick={downloadContent}><Download size={13} />.md</button>
                                <button className="btn-ghost" onClick={() => setSelected(null)}><X size={16} /></button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto p-8">
                            <div className="prose-custom max-w-none">
                                <ReactMarkdown>{selected.content}</ReactMarkdown>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                            <div className="w-16 h-16 rounded-2xl bg-gray-800/80 flex items-center justify-center mx-auto mb-4">
                                <Eye size={28} className="text-gray-600" />
                            </div>
                            <p className="text-gray-400 font-medium">Select a test plan</p>
                            <p className="text-gray-600 text-sm mt-1">Click any plan from the list to view it</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
