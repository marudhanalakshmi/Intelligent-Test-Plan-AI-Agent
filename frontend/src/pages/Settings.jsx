import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Save, Link, TestTube, Upload, Trash2, Star, CheckCircle2, XCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { settingsApi, templatesApi } from '../services/api';

export default function Settings() {
    const [jira, setJira] = useState({ baseUrl: '', email: '', apiToken: '' });
    const [llm, setLlm] = useState({ provider: 'groq', groqApiKey: '', groqModel: 'llama-3.3-70b-versatile', ollamaBaseUrl: 'http://localhost:11434', ollamaModel: 'llama3', temperature: 0.3 });
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState({ jira: false, testJira: false, llm: false, upload: false });
    const [jiraStatus, setJiraStatus] = useState(null);
    const [showToken, setShowToken] = useState(false);
    const [showGroqKey, setShowGroqKey] = useState(false);

    useEffect(() => {
        settingsApi.getJira().then(s => setJira(j => ({ ...j, baseUrl: s.baseUrl, email: s.email, apiToken: s.hasToken ? '***configured***' : '' }))).catch(() => { });
        settingsApi.getLlm().then(s => setLlm(l => ({ ...l, ...s, groqApiKey: s.hasGroqKey ? '***configured***' : '' }))).catch(() => { });
        templatesApi.list().then(setTemplates).catch(() => { });
    }, []);

    const saveJira = async () => {
        setLoading(l => ({ ...l, jira: true }));
        try {
            await settingsApi.saveJira(jira);
            toast.success('JIRA settings saved');
        } catch (err) { toast.error(err.error || 'Failed to save'); }
        finally { setLoading(l => ({ ...l, jira: false })); }
    };

    const testJira = async () => {
        setLoading(l => ({ ...l, testJira: true })); setJiraStatus(null);
        try {
            const res = await settingsApi.testJira();
            setJiraStatus(res);
            res.success ? toast.success(`Connected as ${res.displayName}`) : toast.error(res.error);
        } catch (err) { setJiraStatus({ success: false, error: 'Connection failed' }); }
        finally { setLoading(l => ({ ...l, testJira: false })); }
    };

    const saveLlm = async () => {
        setLoading(l => ({ ...l, llm: true }));
        try {
            await settingsApi.saveLlm(llm);
            toast.success('LLM settings saved');
        } catch (err) { toast.error(err.error || 'Failed to save'); }
        finally { setLoading(l => ({ ...l, llm: false })); }
    };

    const uploadTemplate = async (e) => {
        const file = e.target.files?.[0]; if (!file) return;
        setLoading(l => ({ ...l, upload: true }));
        try {
            const fd = new FormData(); fd.append('template', file);
            await templatesApi.upload(fd);
            toast.success('Template uploaded!');
            templatesApi.list().then(setTemplates).catch(() => { });
        } catch (err) { toast.error(err.error || 'Upload failed'); }
        finally { setLoading(l => ({ ...l, upload: false })); e.target.value = ''; }
    };

    const setDefault = async (id) => {
        await templatesApi.setDefault(id);
        setTemplates(ts => ts.map(t => ({ ...t, isDefault: t.id === id })));
        toast.success('Default template updated');
    };

    const deleteTemplate = async (id) => {
        await templatesApi.delete(id);
        setTemplates(ts => ts.filter(t => t.id !== id));
        toast.success('Template deleted');
    };

    return (
        <div className="p-8 max-w-3xl mx-auto animate-fade-in space-y-6">
            <div className="mb-6">
                <h2 className="text-3xl font-bold text-white">Settings</h2>
                <p className="text-gray-400">Configure JIRA, LLM provider, and test plan templates</p>
            </div>

            {/* JIRA Settings */}
            <div className="card p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2"><Link size={18} className="text-blue-400" />JIRA Configuration</h3>
                <div className="space-y-4">
                    <div>
                        <label className="label">JIRA Base URL</label>
                        <input id="jira-url" className="input" placeholder="https://company.atlassian.net" value={jira.baseUrl} onChange={e => setJira(j => ({ ...j, baseUrl: e.target.value }))} />
                    </div>
                    <div>
                        <label className="label">Email</label>
                        <input id="jira-email" className="input" type="email" placeholder="you@company.com" value={jira.email} onChange={e => setJira(j => ({ ...j, email: e.target.value }))} />
                    </div>
                    <div>
                        <label className="label">API Token</label>
                        <div className="relative">
                            <input id="jira-token" className="input pr-10" type={showToken ? 'text' : 'password'} placeholder="your-jira-api-token" value={jira.apiToken} onChange={e => setJira(j => ({ ...j, apiToken: e.target.value }))} />
                            <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300" onClick={() => setShowToken(s => !s)}>{showToken ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            Get your token at <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">Atlassian Account Settings</a>
                        </p>
                    </div>

                    {jiraStatus && (
                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${jiraStatus.success ? 'bg-green-500/10 border border-green-500/30 text-green-400' : 'bg-red-500/10 border border-red-500/30 text-red-400'}`}>
                            {jiraStatus.success ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                            {jiraStatus.success ? `Connected as ${jiraStatus.displayName}` : jiraStatus.error}
                        </div>
                    )}

                    <div className="flex gap-3">
                        <button id="test-jira-btn" className="btn-secondary flex items-center gap-2 text-sm" onClick={testJira} disabled={loading.testJira}>
                            {loading.testJira ? <Loader2 size={14} className="animate-spin" /> : <TestTube size={14} />} Test Connection
                        </button>
                        <button id="save-jira-btn" className="btn-primary flex items-center gap-2 text-sm" onClick={saveJira} disabled={loading.jira}>
                            {loading.jira ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
                        </button>
                    </div>
                </div>
            </div>

            {/* LLM Settings */}
            <div className="card p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span className="text-xl">🤖</span> LLM Provider
                </h3>

                {/* Provider Toggle */}
                <div className="flex gap-2 mb-5">
                    {['groq', 'ollama'].map(p => (
                        <button key={p} onClick={() => setLlm(l => ({ ...l, provider: p }))}
                            className={`flex-1 py-3 rounded-xl text-sm font-medium border transition-all ${llm.provider === p ? 'bg-blue-600/20 border-blue-500/50 text-blue-400' : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-600'}`}>
                            {p === 'groq' ? '⚡ Groq (Cloud — Fast)' : '🦙 Ollama (Local — Private)'}
                        </button>
                    ))}
                </div>

                {llm.provider === 'groq' ? (
                    <div className="space-y-4">
                        <div>
                            <label className="label">Groq API Key</label>
                            <div className="relative">
                                <input id="groq-key" className="input pr-10" type={showGroqKey ? 'text' : 'password'} placeholder="gsk_..." value={llm.groqApiKey} onChange={e => setLlm(l => ({ ...l, groqApiKey: e.target.value }))} />
                                <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300" onClick={() => setShowGroqKey(s => !s)}>{showGroqKey ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">Get key at <a href="https://console.groq.com" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">console.groq.com</a></p>
                        </div>
                        <div>
                            <label className="label">Model</label>
                            <select className="input" value={llm.groqModel} onChange={e => setLlm(l => ({ ...l, groqModel: e.target.value }))}>
                                <option value="llama-3.3-70b-versatile">llama-3.3-70b-versatile (Recommended)</option>
                                <option value="llama-3.1-8b-instant">llama-3.1-8b-instant (Fast)</option>
                                <option value="mixtral-8x7b-32768">mixtral-8x7b-32768</option>
                                <option value="gemma2-9b-it">gemma2-9b-it</option>
                            </select>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div>
                            <label className="label">Ollama Base URL</label>
                            <input id="ollama-url" className="input" placeholder="http://localhost:11434" value={llm.ollamaBaseUrl} onChange={e => setLlm(l => ({ ...l, ollamaBaseUrl: e.target.value }))} />
                        </div>
                        <div>
                            <label className="label">Model Name</label>
                            <input id="ollama-model" className="input" placeholder="llama3" value={llm.ollamaModel} onChange={e => setLlm(l => ({ ...l, ollamaModel: e.target.value }))} />
                            <p className="text-xs text-gray-500 mt-1">Run: <code className="text-blue-300 bg-gray-900 px-1 rounded">ollama pull llama3</code></p>
                        </div>
                    </div>
                )}

                <div className="mt-4">
                    <label className="label">Temperature: {llm.temperature}</label>
                    <input type="range" min="0" max="1" step="0.1" value={llm.temperature}
                        onChange={e => setLlm(l => ({ ...l, temperature: parseFloat(e.target.value) }))}
                        className="w-full accent-blue-500" />
                    <div className="flex justify-between text-xs text-gray-500 mt-1"><span>0 — Precise</span><span>1 — Creative</span></div>
                </div>

                <div className="mt-5">
                    <button id="save-llm-btn" className="btn-primary flex items-center gap-2 text-sm" onClick={saveLlm} disabled={loading.llm}>
                        {loading.llm ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save LLM Settings
                    </button>
                </div>
            </div>

            {/* Templates */}
            <div className="card p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2"><Upload size={18} className="text-blue-400" />Test Plan Templates</h3>

                <label className="block w-full border-2 border-dashed border-gray-700 hover:border-blue-500/50 rounded-xl p-6 text-center cursor-pointer transition-all duration-200 hover:bg-blue-500/5">
                    <input type="file" accept=".pdf" className="hidden" onChange={uploadTemplate} />
                    {loading.upload ? (
                        <><Loader2 size={28} className="animate-spin text-blue-400 mx-auto mb-2" /><p className="text-blue-400 font-medium">Parsing PDF…</p></>
                    ) : (
                        <><Upload size={28} className="text-gray-500 mx-auto mb-2" /><p className="text-gray-300 font-medium">Drop PDF template here</p><p className="text-gray-500 text-sm mt-1">Max 5MB · Your TestPlan.pdf works perfectly</p></>
                    )}
                </label>

                {templates.length > 0 && (
                    <div className="mt-4 space-y-2">
                        {templates.map(t => (
                            <div key={t.id} className="flex items-center justify-between px-4 py-3 rounded-xl bg-gray-900 border border-gray-800 hover:border-gray-700 transition-all">
                                <div className="flex items-center gap-3">
                                    {t.isDefault && <Star size={13} className="text-yellow-400 fill-yellow-400 flex-shrink-0" />}
                                    <div>
                                        <p className="text-sm font-medium text-gray-200">{t.name}</p>
                                        {t.sections?.length > 0 && <p className="text-xs text-gray-500">{t.sections.length} sections detected</p>}
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    {!t.isDefault && <button className="btn-ghost text-xs flex items-center gap-1 text-yellow-400 hover:text-yellow-300" onClick={() => setDefault(t.id)}><Star size={12} />Default</button>}
                                    <button className="btn-ghost text-xs flex items-center gap-1 text-red-400 hover:text-red-300" onClick={() => deleteTemplate(t.id)}><Trash2 size={12} /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
