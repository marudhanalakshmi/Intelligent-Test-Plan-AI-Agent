import { useState, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import {
    Search, Ticket, Zap, FileText, ChevronRight, Loader2,
    Copy, Download, RefreshCw, AlertCircle, CheckCircle2, Clock,
    Tag, User, ArrowRight
} from 'lucide-react';
import { jiraApi, templatesApi, testplanApi, settingsApi } from '../services/api';

const STEPS = ['Fetch Ticket', 'Review Details', 'Generate', 'View Plan'];

const priorityColors = {
    Highest: 'bg-red-500/20 text-red-400 border-red-500/30',
    High: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    Medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    Low: 'bg-green-500/20 text-green-400 border-green-500/30',
    Lowest: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

export default function Dashboard() {
    const [step, setStep] = useState(1);
    const [ticketId, setTicketId] = useState('');
    const [ticketData, setTicketData] = useState(null);
    const [recentTickets, setRecentTickets] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [llmProvider, setLlmProvider] = useState('groq');
    const [loading, setLoading] = useState({ ticket: false, generate: false });
    const [testPlan, setTestPlan] = useState(null);
    const [generationInfo, setGenerationInfo] = useState(null);

    useEffect(() => {
        jiraApi.getRecent().then(setRecentTickets).catch(() => { });
        templatesApi.list().then(ts => {
            setTemplates(ts);
            const def = ts.find(t => t.isDefault);
            if (def) setSelectedTemplate(def.id);
        }).catch(() => { });
        settingsApi.getLlm().then(s => setLlmProvider(s.provider)).catch(() => { });
    }, []);

    const fetchTicket = useCallback(async () => {
        if (!ticketId.trim()) return toast.error('Enter a JIRA ticket ID');
        setLoading(l => ({ ...l, ticket: true }));
        try {
            const ticket = await jiraApi.fetchTicket(ticketId.trim().toUpperCase());
            setTicketData(ticket);
            setStep(2);
            toast.success(`Fetched ${ticket.key} ✓`);
            jiraApi.getRecent().then(setRecentTickets).catch(() => { });
        } catch (err) {
            toast.error(err.error || 'Failed to fetch ticket');
        } finally {
            setLoading(l => ({ ...l, ticket: false }));
        }
    }, [ticketId]);

    const generatePlan = async () => {
        setLoading(l => ({ ...l, generate: true }));
        setStep(3);
        try {
            const result = await testplanApi.generate({
                ticketData,
                templateId: selectedTemplate,
                provider: llmProvider,
            });
            setTestPlan(result.content);
            setGenerationInfo({ provider: result.provider, model: result.model });
            setStep(4);
            toast.success('Test plan generated!');
        } catch (err) {
            toast.error(err.error || 'Generation failed');
            setStep(2);
        } finally {
            setLoading(l => ({ ...l, generate: false }));
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(testPlan);
        toast.success('Copied to clipboard!');
    };

    const downloadMd = () => {
        const blob = new Blob([testPlan], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `TestPlan-${ticketData?.key || 'export'}.md`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Downloaded!');
    };

    const reset = () => {
        setStep(1); setTicketData(null); setTestPlan(null);
        setTicketId(''); setGenerationInfo(null);
    };

    return (
        <div className="p-8 max-w-5xl mx-auto animate-fade-in">
            {/* Header */}
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white mb-1">Generate Test Plan</h2>
                <p className="text-gray-400">From JIRA ticket → AI-powered, template-driven test plan</p>
            </div>

            {/* Progress Steps */}
            <div className="flex items-center gap-2 mb-8">
                {STEPS.map((s, i) => {
                    const n = i + 1;
                    const done = step > n;
                    const active = step === n;
                    return (
                        <div key={s} className="flex items-center gap-2">
                            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-300 ${done ? 'text-green-400' : active ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-gray-600'
                                }`}>
                                {done ? <CheckCircle2 size={14} /> : <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${active ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-500'}`}>{n}</span>}
                                {s}
                            </div>
                            {i < STEPS.length - 1 && <ChevronRight size={14} className="text-gray-700" />}
                        </div>
                    );
                })}
            </div>

            {/* Step 1: Fetch Ticket */}
            {step === 1 && (
                <div className="card p-6 animate-slide-up">
                    <div className="step-header">
                        <div className="step-number">1</div>
                        <div>
                            <h3 className="font-semibold text-white">Enter JIRA Ticket ID</h3>
                            <p className="text-sm text-gray-400">e.g. VWO-123, PROJ-456</p>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                            <input
                                id="ticket-input"
                                className="input pl-9"
                                placeholder="VWO-123"
                                value={ticketId}
                                onChange={e => setTicketId(e.target.value.toUpperCase())}
                                onKeyDown={e => e.key === 'Enter' && fetchTicket()}
                            />
                        </div>
                        <button id="fetch-btn" className="btn-primary flex items-center gap-2" onClick={fetchTicket} disabled={loading.ticket}>
                            {loading.ticket ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                            {loading.ticket ? 'Fetching…' : 'Fetch'}
                        </button>
                    </div>

                    {recentTickets.length > 0 && (
                        <div className="mt-4">
                            <p className="text-xs text-gray-500 mb-2 flex items-center gap-1"><Clock size={11} /> Recent</p>
                            <div className="flex flex-wrap gap-2">
                                {recentTickets.map(t => (
                                    <button key={t.ticketId} onClick={() => { setTicketId(t.ticketId); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-sm text-gray-300 hover:text-white transition-all border border-gray-700">
                                        <Ticket size={12} className="text-blue-400" />
                                        <span className="font-mono">{t.ticketId}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Step 2: Ticket Details */}
            {step >= 2 && ticketData && (
                <div className="space-y-4 animate-slide-up">
                    <div className="card p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <Ticket size={18} className="text-blue-400" />
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-blue-400 font-semibold">{ticketData.key}</span>
                                        <span className={`badge border ${priorityColors[ticketData.priority] || priorityColors.Medium}`}>{ticketData.priority}</span>
                                        <span className="badge bg-gray-700/50 border border-gray-600 text-gray-300">{ticketData.status}</span>
                                    </div>
                                    <h3 className="text-white font-semibold mt-1">{ticketData.summary}</h3>
                                </div>
                            </div>
                            <button className="btn-ghost text-xs flex items-center gap-1" onClick={reset}><RefreshCw size={12} />Reset</button>
                        </div>

                        {ticketData.description && (
                            <div className="mb-4">
                                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1"><FileText size={11} />Description</p>
                                <p className="text-gray-300 text-sm leading-relaxed bg-gray-900/50 rounded-lg p-3 border border-gray-800 line-clamp-4">
                                    {ticketData.description}
                                </p>
                            </div>
                        )}

                        {ticketData.acceptanceCriteria && (
                            <div className="mb-4 p-3 rounded-lg bg-green-500/5 border border-green-500/20">
                                <p className="text-xs text-green-400 uppercase tracking-wider mb-1 flex items-center gap-1"><CheckCircle2 size={11} />Acceptance Criteria</p>
                                <p className="text-gray-300 text-sm">{ticketData.acceptanceCriteria}</p>
                            </div>
                        )}

                        <div className="flex flex-wrap gap-4 text-xs text-gray-400">
                            {ticketData.assignee && <span className="flex items-center gap-1"><User size={11} />{ticketData.assignee}</span>}
                            {ticketData.labels?.length > 0 && ticketData.labels.map(l => (
                                <span key={l} className="flex items-center gap-1"><Tag size={11} />{l}</span>
                            ))}
                            <span className="flex items-center gap-1 text-gray-500">{ticketData.issueType}</span>
                        </div>
                    </div>

                    {/* Generate Controls */}
                    {step === 2 && (
                        <div className="card p-6 animate-slide-up">
                            <div className="step-header">
                                <div className="step-number">3</div>
                                <div>
                                    <h3 className="font-semibold text-white">Configure & Generate</h3>
                                    <p className="text-sm text-gray-400">Choose provider and template</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-5">
                                {/* Provider */}
                                <div>
                                    <label className="label">LLM Provider</label>
                                    <div className="flex gap-2">
                                        {['groq', 'ollama'].map(p => (
                                            <button key={p} onClick={() => setLlmProvider(p)}
                                                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${llmProvider === p ? 'bg-blue-600/20 border-blue-500/50 text-blue-400' : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-600'}`}>
                                                {p === 'groq' ? '⚡ Groq' : '🦙 Ollama'}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Template */}
                                <div>
                                    <label className="label">Template</label>
                                    <select className="input" value={selectedTemplate || ''} onChange={e => setSelectedTemplate(e.target.value || null)}>
                                        <option value="">Default Template</option>
                                        {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <button id="generate-btn" className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base"
                                onClick={generatePlan} disabled={loading.generate}>
                                <Zap size={18} />
                                Generate Test Plan
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Step 3: Generating */}
            {step === 3 && (
                <div className="card p-12 text-center animate-pulse-glow animate-slide-up">
                    <Loader2 size={48} className="animate-spin text-blue-500 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">Generating Test Plan…</h3>
                    <p className="text-gray-400 text-sm">AI is analyzing ticket <span className="text-blue-400 font-mono">{ticketData?.key}</span> and crafting a comprehensive test plan</p>
                    <p className="text-gray-600 text-xs mt-3">This may take up to 60 seconds</p>
                </div>
            )}

            {/* Step 4: Output */}
            {step === 4 && testPlan && (
                <div className="animate-slide-up space-y-4">
                    {/* Toolbar */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <CheckCircle2 size={18} className="text-green-400" />
                            <span className="text-white font-semibold">Test Plan Generated</span>
                            {generationInfo && (
                                <span className="badge bg-gray-800 border border-gray-700 text-gray-400">
                                    {generationInfo.provider} · {generationInfo.model}
                                </span>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <button className="btn-secondary flex items-center gap-2 text-sm" onClick={copyToClipboard}><Copy size={14} />Copy</button>
                            <button className="btn-secondary flex items-center gap-2 text-sm" onClick={downloadMd}><Download size={14} />Download .md</button>
                            <button className="btn-primary flex items-center gap-2 text-sm" onClick={reset}><RefreshCw size={14} />New Plan</button>
                        </div>
                    </div>
                    <div className="card p-8 prose-custom min-h-96">
                        <ReactMarkdown>{testPlan}</ReactMarkdown>
                    </div>
                </div>
            )}
        </div>
    );
}
