import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import ChatInterface from './ChatInterface';
import WorkflowPanel from './WorkflowPanel';

const MainApp = () => {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [chatKey, setChatKey] = useState(Date.now());

    // Initialize from localStorage or undefined (not null, to load latest on first visit)
    const [currentConversationId, setCurrentConversationId] = useState(() => {
        const saved = localStorage.getItem('currentConversationId');
        return saved === 'null' ? null : saved || undefined;
    });

    // Save to localStorage whenever it changes
    const updateCurrentConversationId = (id) => {
        setCurrentConversationId(id);
        if (id === null) {
            localStorage.setItem('currentConversationId', 'null');
        } else if (id) {
            localStorage.setItem('currentConversationId', id);
        } else {
            localStorage.removeItem('currentConversationId');
        }
    };

    const handleNewChat = () => {
        // Clear current conversation and force ChatInterface to remount
        updateCurrentConversationId(null);
        setChatKey(Date.now());
    };

    const handleSwitchConversation = (conversationId) => {
        // Set the conversation ID and force ChatInterface to remount with this conversation
        updateCurrentConversationId(conversationId);
        setChatKey(Date.now());
    };

    return (
        <div className="flex h-screen bg-[var(--bg-primary)] overflow-hidden font-sans text-[var(--text-primary)]">

            {/* Mobile Menu Button */}
            <button
                className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-md bg-[var(--bg-panel)] shadow-md text-[var(--text-primary)] border border-[var(--border-subtle)]"
                onClick={() => setSidebarOpen(!sidebarOpen)}
            >
                <Menu size={20} />
            </button>

            {/* Left Sidebar */}
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                onNewChat={handleNewChat}
                onSwitchConversation={handleSwitchConversation}
                currentConversationId={currentConversationId}
            />

            {/* Main Content Area (Chat) */}
            <main className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-primary)] relative z-0">
                <ChatInterface key={chatKey} initialConversationId={currentConversationId} />
            </main>

            {/* Right Sidebar (Workflow Panel) */}
            <WorkflowPanel />

            {/* Overlay for mobile sidebar */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-30 md:hidden backdrop-blur-sm"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    );
};

export default MainApp;
