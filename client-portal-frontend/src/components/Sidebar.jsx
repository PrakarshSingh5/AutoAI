import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus,
    Search,
    Settings,
    LogOut,
    LayoutGrid,
    Zap,
    MoreHorizontal,
    Trash2,
    Moon,
    Sun,
    MessageSquare
} from 'lucide-react';
import DeleteAccountDialog from './DeleteAccountDialog';
import apiClient from '../api/axiosClient';

const API_URL = import.meta.env.VITE_SERVER_URL;

const Sidebar = ({ isOpen, onClose, onNewChat, onSwitchConversation, currentConversationId }) => {
    const navigate = useNavigate();
    // Mock data for workflows
    const workflows = [
        { id: 1, name: 'Lead Enrichment', status: 'success' },
        { id: 2, name: 'Customer Onboarding', status: 'running' },
        { id: 3, name: 'Invoice Processing', status: 'failed' },
        { id: 4, name: 'Social Media Auto-Post', status: 'success' },
    ];

    const [settingsOpen, setSettingsOpen] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [conversations, setConversations] = useState([]);
    const [loadingConversations, setLoadingConversations] = useState(true);
    const [showAllHistory, setShowAllHistory] = useState(false);

    const settingsRef = useRef(null);
    const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

    // Fetch conversations on mount
    useEffect(() => {
        fetchConversations();
    }, []);

    const fetchConversations = async () => {
        try {
            setLoadingConversations(true);
            const response = await apiClient.get(`${API_URL}/chat`);
            setConversations(response.data || []);
        } catch (error) {
            console.error('Error fetching conversations:', error);
            setConversations([]);
        } finally {
            setLoadingConversations(false);
        }
    };

    useEffect(() => {
        const root = window.document.documentElement;
        if (theme === 'dark') {
            root.setAttribute('data-theme', 'dark');
        } else {
            root.removeAttribute('data-theme');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    };

    // Close settings on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (settingsRef.current && !settingsRef.current.contains(event.target)) {
                setSettingsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const getStatusColor = (status) => {
        switch (status) {
            case 'success': return 'bg-[var(--accent-green)]';
            case 'running': return 'bg-[var(--accent-blue)]';
            case 'failed': return 'bg-[var(--accent-red)]';
            default: return 'bg-[var(--text-tertiary)]';
        }
    };

    const confirmDeleteAccount = async () => {
        setIsDeleting(true);
        try {
            await apiClient.delete(`${API_URL}/auth/delete`);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            navigate('/signin');
        } catch (error) {
            console.error("Delete failed", error);
            alert("Failed to delete account. Please try again.");
        } finally {
            setIsDeleting(false);
            setShowDeleteModal(false);
        }
    };


    const handleLogout = async () => {
        try {
            // Call backend to clear the httpOnly cookie
            await apiClient.post('/auth/logout');
        } catch (error) {
            console.error('Logout error:', error);
            // Continue with logout even if API call fails
        } finally {
            // Clear localStorage (no token to remove anymore, just user data)
            localStorage.removeItem('user');
            localStorage.removeItem('currentConversationId');
            navigate('/signin');
        }
    };

    const handleNewChat = () => {
        if (onNewChat) {
            onNewChat();
            // Refresh conversations list after a short delay to allow backend to create the conversation
            setTimeout(() => {
                fetchConversations();
            }, 500);
        }
    };

    console.log("hi checkoutthis", conversations);
    const handleDeleteConversation = async (conversationId, e) => {
        e.stopPropagation(); // Prevent triggering the conversation switch

        if (!confirm('Delete this conversation? This action cannot be undone.')) {
            return;
        }

        try {
            await apiClient.delete(`${API_URL}/chat/${conversationId}`);
            // Refresh the conversations list
            fetchConversations();

            // Only create a new chat if we deleted the currently active conversation
            if (conversationId === currentConversationId && onNewChat) {
                onNewChat();
            }
        } catch (error) {
            console.error('Error deleting conversation:', error);
            alert('Failed to delete conversation. Please try again.');
        }
    };

    return (
        <>
            <aside
                className={`
        fixed inset-y-0 left-0 z-40 w-72 bg-[var(--bg-panel)] border-r border-[var(--border-subtle)]
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 md:static flex flex-col shadow-xl md:shadow-none
      `}
            >
                {/* Header / User Profile */}
                <div className="p-4 border-b border-[var(--border-subtle)]">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)] flex items-center justify-center text-white font-bold shadow-sm">
                            US
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-semibold truncate text-[var(--text-primary)]">User Name</h3>
                            <p className="text-xs truncate text-[var(--text-secondary)]">Pro Plan</p>
                        </div>
                        <button className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors">
                            <MoreHorizontal size={16} />
                        </button>
                    </div>
                </div>

                {/* Navigation & Workflows */}
                <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">

                    {/* New Chat Button */}
                    <button
                        onClick={handleNewChat}
                        className="w-full flex items-center gap-3 px-3 py-2.5 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-panel)] border border-[var(--border-subtle)] hover:border-[var(--accent-blue)] rounded-lg transition-all shadow-sm group"
                    >
                        <div className="p-1 rounded bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] overflow-hidden">
                            <Plus size={16} className="group-hover:scale-110 transition-transform" />
                        </div>
                        <span className="text-sm font-medium text-[var(--text-primary)]">New Chat</span>
                    </button>

                    {/* History Section */}
                    <div>
                        <h2 className="px-2 mb-2 text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">History</h2>
                        <div className="space-y-1">
                            {loadingConversations ? (
                                <div className="px-3 py-2 text-xs text-[var(--text-tertiary)]">Loading...</div>
                            ) : conversations.length === 0 ? (
                                <div className="px-3 py-2 text-xs text-[var(--text-tertiary)]">No conversations yet</div>
                            ) : (
                                <>
                                    {conversations.slice(0, showAllHistory ? conversations.length : 5).map((conversation) => (
                                        <div
                                            key={conversation.id}
                                            className="group relative"
                                        >

                                            <button
                                                onClick={() => {
                                                    if (onSwitchConversation) {
                                                        onSwitchConversation(conversation.id);
                                                    }
                                                }}
                                                className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] rounded-md transition-colors text-left"
                                            >
                                                <MessageSquare size={14} className="flex-shrink-0" />
                                                <span className="truncate flex-1">{conversation.title || 'Untitled Chat'}</span>
                                            </button>
                                            <button
                                                onClick={(e) => handleDeleteConversation(conversation.id, e)}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md opacity-0 group-hover:opacity-100 hover:bg-[var(--accent-red)]/10 text-[var(--text-tertiary)] hover:text-[var(--accent-red)] transition-all"
                                                title="Delete conversation"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}

                                    {/* Show More/Less Button */}
                                    {conversations.length > 5 && (
                                        <button
                                            onClick={() => setShowAllHistory(!showAllHistory)}
                                            className="w-full px-3 py-2 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] rounded-md transition-colors text-left font-medium"
                                        >
                                            {showAllHistory ? '← Show Less' : `Show ${conversations.length - 5} More →`}
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    {/* Automation (Workflows) Section */}
                    <div>
                        <div className="flex items-center justify-between px-2 mb-2">
                            <h2 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">Automation</h2>
                            <button className="text-[var(--text-tertiary)] hover:text-[var(--accent-blue)] transition-colors">
                                <Plus size={16} />
                            </button>
                        </div>

                        {/* Search */}
                        <div className="relative mb-3 px-1">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[var(--text-tertiary)]" size={14} />
                            <input
                                type="text"
                                placeholder="Search..."
                                className="w-full pl-8 pr-3 py-1.5 text-sm bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-md text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
                            />
                        </div>

                        {/* Workflow List */}
                        <div className="space-y-1">
                            {workflows.map((wf) => (
                                <div
                                    key={wf.id}
                                    className="group flex items-center justify-between px-3 py-2 rounded-md hover:bg-[var(--bg-tertiary)] cursor-pointer transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <Zap size={15} className={`text-[var(--text-secondary)] group-hover:text-[var(--accent-blue)] transition-colors`} />
                                        <span className="text-sm text-[var(--text-primary)]">{wf.name}</span>
                                    </div>
                                    <div className={`w-2 h-2 rounded-full ${getStatusColor(wf.status)} shadow-[0_0_8px_rgba(0,0,0,0.1)]`} />
                                </div>
                            ))}
                        </div>
                    </div>

                </div>

                {/* Footer Actions with Popover */}
                <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-panel)] relative" ref={settingsRef}>

                    {/* Settings Popover Menu */}
                    {settingsOpen && (
                        <div className="absolute bottom-full left-3 right-3 mb-2 bg-[var(--bg-panel)] border border-[var(--border-subtle)] rounded-lg shadow-lg overflow-hidden animate-fade-in z-50">
                            <div className="p-1 space-y-0.5">
                                {/* Manage Services */}
                                <button
                                    onClick={() => navigate('/services')}
                                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] rounded-md transition-colors text-left"
                                >
                                    <LayoutGrid size={16} />
                                    <span>Manage Services</span>
                                </button>

                                {/* Theme Toggle */}
                                <button
                                    onClick={toggleTheme}
                                    className="w-full flex items-center justify-between px-3 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] rounded-md transition-colors text-left"
                                >
                                    <div className="flex items-center gap-3">
                                        {theme === 'light' ? <Sun size={16} /> : <Moon size={16} />}
                                        <span>Theme</span>
                                    </div>
                                    <span className="text-xs font-medium opacity-60">{theme === 'light' ? 'Light' : 'Dark'}</span>
                                </button>

                                <div className="h-px bg-[var(--border-subtle)] my-1 mx-2"></div>

                                {/* Logout */}
                                <button
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] rounded-md transition-colors text-left"
                                >
                                    <LogOut size={16} />
                                    <span>Logout</span>
                                </button>

                                {/* Delete Account */}
                                <button
                                    onClick={() => { setSettingsOpen(false); setShowDeleteModal(true); }}
                                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--accent-red)] hover:bg-[var(--bg-tertiary)] rounded-md transition-colors text-left"
                                >
                                    <Trash2 size={16} />
                                    <span>Delete Account</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Main Settings Trigger Button */}
                    <button
                        onClick={() => setSettingsOpen(!settingsOpen)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors border border-transparent ${settingsOpen ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Settings size={16} />
                            <span>Settings</span>
                        </div>
                        {/* Show current theme icon as a small indicator */}
                        {theme === 'light' ? <Sun size={14} className="opacity-50" /> : <Moon size={14} className="opacity-50" />}
                    </button>
                </div>
            </aside>

            <DeleteAccountDialog
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={confirmDeleteAccount}
                isLoading={isDeleting}
            />
        </>
    );
};

export default Sidebar;
