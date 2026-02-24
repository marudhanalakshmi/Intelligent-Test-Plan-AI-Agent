import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import History from './pages/History';

export default function App() {
    return (
        <div className="flex h-screen bg-gray-950 text-gray-100 overflow-hidden font-sans">
            <Toaster
                position="top-right"
                toastOptions={{
                    style: { background: '#1f2937', color: '#f9fafb', border: '1px solid #374151' },
                    success: { iconTheme: { primary: '#3b82f6', secondary: '#fff' } },
                }}
            />
            <Sidebar />
            <main className="flex-1 overflow-y-auto">
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/history" element={<History />} />
                </Routes>
            </main>
        </div>
    );
}
