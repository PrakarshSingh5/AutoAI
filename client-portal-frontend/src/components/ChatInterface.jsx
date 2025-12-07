import React, { useState, useRef, useEffect } from 'react';
import {
    Send,
    Paperclip,
    Zap,
    Bot,
    User,
    MoreVertical,
    Sparkles
} from 'lucide-react';
import apiClient from '../api/axiosClient';


const ChatInterface = ({ initialConversationId }) => {
    const [messages, setMessages] = useState([
        {
            id: 1,
            sender: 'assistant',
            text: "Hello! I'm AutoAI. How can I help you automate your workflows today?",
            timestamp: '10:30 AM'
        }
    ]);
    const [input, setInput] = useState('');
    const [currentConversationId, setCurrentConversationId] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Load or create conversation on mount
    useEffect(() => {
        loadOrCreateConversation();
    }, []);

    const loadOrCreateConversation = async () => {
        // If initialConversationId is provided, load that specific conversation
        if (initialConversationId) {
            try {
                console.log("Loading specific conversation:", initialConversationId);
                const res = await apiClient.get(`/chat/${initialConversationId}`);
                setCurrentConversationId(initialConversationId);

                if (res.data.messages && res.data.messages.length > 0) {
                    const loadedMessages = res.data.messages.map(msg => ({
                        id: msg.id,
                        sender: msg.role === "user" ? "user" : "assistant",
                        text: msg.content,
                        timestamp: new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit"
                        })
                    }));
                    setMessages(loadedMessages);
                } else {
                    setMessages([
                        {
                            id: 1,
                            sender: 'assistant',
                            text: "Hello! I'm AutoAI. How can I help you automate your workflows today?",
                            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                        }
                    ]);
                }
                return;
            } catch (err) {
                console.error("Error loading specific conversation:", err);
            }
        }

        // If initialConversationId is null, it means "New Chat" was clicked
        // Don't create a conversation yet - wait for the user to send a message
        if (initialConversationId === null) {
            console.log("New Chat - waiting for user to send first message");
            setCurrentConversationId(null);
            setMessages([
                {
                    id: 1,
                    sender: 'assistant',
                    text: "Hello! I'm AutoAI. How can I help you automate your workflows today?",
                    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                }
            ]);
            return;
        }

        // Otherwise (initialConversationId is undefined - first load)
        // Try to load the latest conversation, but DON'T create one if none exists
        try {
            console.log("Loading conversations...");
            const res = await apiClient.get("/chat");
            console.log("Conversations response:", res.data);

            if (res.data && Array.isArray(res.data) && res.data.length > 0) {
                const latest = res.data[0];
                setCurrentConversationId(latest.id);
                console.log("Loaded existing conversation ID:", latest.id);

                // Load messages from the latest conversation
                if (latest.messages && latest.messages.length > 0) {
                    const loadedMessages = latest.messages.map(msg => ({
                        id: msg.id,
                        sender: msg.role === "user" ? "user" : "assistant",
                        text: msg.content,
                        timestamp: new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit"
                        })
                    }));
                    console.log("Loaded messages:", loadedMessages);
                    setMessages(loadedMessages);
                } else {
                    // Conversation exists but no messages - show welcome message
                    setMessages([
                        {
                            id: 1,
                            sender: 'assistant',
                            text: "Hello! I'm AutoAI. How can I help you automate your workflows today?",
                            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                        }
                    ]);
                }
            } else {
                // No conversations found - show welcome message but DON'T create a conversation yet
                console.log("No conversations found - waiting for user to send first message");
                setCurrentConversationId(null);
                setMessages([
                    {
                        id: 1,
                        sender: 'assistant',
                        text: "Hello! I'm AutoAI. How can I help you automate your workflows today?",
                        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                    }
                ]);
            }
        } catch (err) {
            console.error("Error loading conversations:", err);
            // On error, show welcome message but DON'T create a conversation
            setCurrentConversationId(null);
            setMessages([
                {
                    id: 1,
                    sender: 'assistant',
                    text: "Hello! I'm AutoAI. How can I help you automate your workflows today?",
                    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                }
            ]);
        }
    };

    const createNewConversation = async () => {
        try {
            console.log("Creating new conversation...");
            const res = await apiClient.post("/chat/new", {
                title: "New Chat"
            });
            console.log("New conversation created:", res.data);

            // Backend returns the full conversation object with id
            setCurrentConversationId(res.data.id);
            console.log("Set conversation ID:", res.data.id);

            setMessages([
                {
                    id: 1,
                    sender: 'assistant',
                    text: "Hello! I'm AutoAI. How can I help you automate your workflows today?",
                    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                }
            ]);
        } catch (err) {
            console.error("Error creating conversation:", err);
            console.error("Error response:", err.response?.data);
            console.error("Error status:", err.response?.status);

            setMessages([
                {
                    id: 1,
                    sender: 'assistant',
                    text: "Failed to create conversation. Please make sure you're logged in and try again.",
                    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                }
            ]);
        }
    };

    const switchConversation = async (conversationId) => {
        try {
            const res = await apiClient.get(`/chat/${conversationId}`);
            setCurrentConversationId(conversationId);
            setMessages(res.data.messages.map(msg => ({
                id: msg.id,
                sender: msg.role === "user" ? "user" : "assistant",
                text: msg.content,
                timestamp: new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                })
            })));
        } catch (err) {
            console.error("Error switching conversation:", err);
        }
    };

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessageText = input.trim();
        const timestamp = new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

        setMessages(prev => [...prev, {
            id: Date.now(),
            sender: "user",
            text: userMessageText,
            timestamp
        }]);

        setInput("");
        setIsLoading(true);

        try {
            // If no conversation exists, create one first
            let conversationId = currentConversationId;

            if (!conversationId) {
                const newConvRes = await apiClient.post("/chat/new", {
                    title: "New Chat"
                });
                conversationId = newConvRes.data.id;
                setCurrentConversationId(conversationId);
            }

            const aiMsgId = Date.now() + 1;
            setMessages(prev => [
                ...prev,
                {
                    id: aiMsgId,
                    sender: "assistant",
                    text: "", // Start with empty text, not "Thinking..."
                    timestamp
                }
            ]);

            // EventSource automatically sends cookies with same-origin requests
            const url = `http://localhost:5001/api/chat/stream?message=${encodeURIComponent(userMessageText)}&conversationId=${conversationId}`;

            const es = new EventSource(url, { withCredentials: true });
            window._activeStream = es;

            es.onmessage = (event) => {
                const data = JSON.parse(event.data);

                if (data.done) {
                    es.close();
                    setIsLoading(false);
                    return;
                }

                if (data.error) {
                    console.error("Stream error:", data.error);
                    setMessages(prev =>
                        prev.map(msg =>
                            msg.id === aiMsgId ?
                                { ...msg, text: `Error: ${data.error}` } : msg
                        )
                    );
                    es.close();
                    setIsLoading(false);
                    return;
                }

                if (data.token) {
                    setMessages(prev =>
                        prev.map(msg =>
                            msg.id === aiMsgId ?
                                { ...msg, text: msg.text + data.token } : msg
                        )
                    );
                }
            };

            es.onerror = (error) => {
                console.error("EventSource error:", error);
                setMessages(prev =>
                    prev.map(msg =>
                        msg.id === aiMsgId ?
                            { ...msg, text: "Connection error. Please try again." } : msg
                    )
                );
                es.close();
                setIsLoading(false);
            };
        } catch (err) {
            console.error("Chat error:", err);
            console.error("Error details:", err.response?.data);
            console.error("Error status:", err.response?.status);

            const errorMessage = err.response?.data?.error || err.message || "Error connecting to server. Please check your connection.";

            setMessages(prev => [
                ...prev,
                {
                    id: Date.now() + 2,
                    sender: "assistant",
                    text: errorMessage,
                    timestamp
                }
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="flex h-screen bg-[var(--bg-primary)]">

            {/* Main Chat Area */}
            <div className="flex flex-col flex-1 relative overflow-hidden">

                {/* Header */}
                <header className="flex items-center justify-between px-6 py-4 bg-[var(--bg-panel)]/80 backdrop-blur-md border-b border-[var(--border-subtle)]">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)] text-white shadow-lg shadow-[var(--accent-blue)]/20">
                            <Bot size={20} />
                        </div>
                        <div>
                            <h1 className="text-sm font-bold text-[var(--text-primary)]">AutoAI Assistant</h1>
                            <div className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-green)] animate-pulse"></span>
                                <span className="text-xs font-medium text-[var(--accent-green)]">
                                    {isLoading ? "Thinking..." : "Online"}
                                </span>
                            </div>
                        </div>
                    </div>
                    <button className="p-2 hover:bg-[var(--bg-tertiary)] rounded-full text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors">
                        <MoreVertical size={20} />
                    </button>
                </header>

                {/* Chat Area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {messages.map((msg) => {
                        const isAi = msg.sender === 'assistant';
                        return (
                            <div
                                key={msg.id}
                                className={`flex w-full ${isAi ? 'justify-start' : 'justify-end'} animate-fade-in`}
                            >
                                <div className={`flex max-w-[80%] md:max-w-[70%] gap-3 ${isAi ? 'flex-row' : 'flex-row-reverse'}`}>

                                    {/* Avatar */}
                                    <div className={`
                                        w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1
                                        ${isAi
                                            ? 'bg-[var(--bg-panel)] border border-[var(--border-subtle)] text-[var(--accent-blue)]'
                                            : 'bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)] text-white shadow-md'}
                                    `}>
                                        {isAi ? <Sparkles size={14} /> : <User size={14} />}
                                    </div>

                                    {/* Bubble */}
                                    <div className={`
                                        p-4 rounded-2xl text-sm leading-relaxed shadow-sm relative group
                                        ${isAi
                                            ? 'bg-[var(--bg-panel)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-tl-none'
                                            : 'bg-[var(--accent-blue)] text-white rounded-tr-none shadow-md shadow-[var(--accent-blue)]/10'}
                                    `}>
                                        {msg.text}
                                        <span className={`
                                            text-[10px] absolute bottom-1 ${isAi ? 'right-3 text-[var(--text-tertiary)]' : 'left-3 text-white/70'} opacity-0 group-hover:opacity-100 transition-opacity
                                        `}>
                                            {msg.timestamp}
                                        </span>
                                    </div>

                                </div>
                            </div>
                        );
                    })}

                    {/* Loading indicator */}
                    {isLoading && (
                        <div className="flex justify-start animate-fade-in">
                            <div className="flex gap-3 max-w-[80%] md:max-w-[70%]">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 bg-[var(--bg-panel)] border border-[var(--border-subtle)] text-[var(--accent-blue)]">
                                    <Sparkles size={14} />
                                </div>
                                <div className="p-4 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-subtle)] rounded-tl-none">
                                    <div className="flex gap-1">
                                        <span className="w-2 h-2 rounded-full bg-[var(--accent-blue)] animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                        <span className="w-2 h-2 rounded-full bg-[var(--accent-blue)] animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                        <span className="w-2 h-2 rounded-full bg-[var(--accent-blue)] animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-6 bg-gradient-to-t from-[var(--bg-primary)] to-transparent">
                    <div className="max-w-4xl mx-auto relative group">
                        <div className="absolute inset-0 bg-gradient-to-r from-[var(--accent-blue)] via-[var(--accent-purple)] to-[var(--accent-blue)] rounded-xl opacity-0 group-focus-within:opacity-20 blur-xl transition-opacity duration-500"></div>

                        <div className="relative flex items-end gap-2 bg-[var(--bg-panel)]/80 backdrop-blur-xl border border-[var(--border-strong)] rounded-xl p-2 shadow-lg hover:shadow-xl transition-shadow duration-300">

                            <button className="p-2.5 text-[var(--text-tertiary)] hover:text-[var(--accent-blue)] hover:bg-[var(--bg-tertiary)] rounded-lg transition-colors">
                                <Paperclip size={20} />
                            </button>

                            <textarea
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Chat with me or trigger an automation..."
                                disabled={isLoading}
                                className="
                                    w-full  
                                    bg-transparent 
                                    border-none 
                                    outline-none 
                                    focus:outline-none 
                                    focus:ring-0 
                                    focus:border-none
                                    text-[var(--text-primary)] 
                                    placeholder-[var(--text-tertiary)] 
                                    resize-none 
                                    py-2.5 
                                    max-h-32 
                                    text-sm
                                    disabled:opacity-50
                                "
                                rows={1}
                                style={{ minHeight: '44px' }}
                            />

                            <div className="flex items-center gap-1">
                                <button className="p-2 text-[var(--text-tertiary)] hover:text-[var(--accent-orange)] hover:bg-[var(--bg-tertiary)] rounded-lg transition-colors" title="Quick Automations">
                                    <Zap size={20} />
                                </button>
                                <button
                                    onClick={handleSend}
                                    disabled={!input.trim() || isLoading}
                                    className={`
                                        p-2.5 rounded-lg transition-all duration-200
                                        ${input.trim() && !isLoading
                                            ? 'bg-[var(--accent-blue)] text-white shadow-lg shadow-[var(--accent-blue)]/25 hover:scale-105 active:scale-95'
                                            : 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)] cursor-not-allowed'}
                                    `}
                                >
                                    <Send size={18} fill={input.trim() && !isLoading ? "currentColor" : "none"} />
                                </button>
                            </div>

                        </div>
                        <p className="text-center text-[10px] text-[var(--text-tertiary)] mt-3">
                            AutoAI can make mistakes. Please verify important workflows.
                        </p>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default ChatInterface;