import React, { useState, useEffect } from 'react';
import {
    Plug, Check, X, Settings, Plus, Zap, Mail, MessageSquare,
    FileSpreadsheet, Send, Webhook, ArrowLeft, Shield, Globe,
    Database, Cloud
} from 'lucide-react';
import { useNavigate } from "react-router-dom";
import apiClient from "../api/axiosClient";

const API_URL = import.meta.env.VITE_SERVER_URL;

const ServiceIcons = {
    gmail: Mail,
    slack: MessageSquare,
    google_sheets: FileSpreadsheet,
    sendgrid: Send,
    webhook: Webhook,
    default: Plug
};

const ServicesManager = () => {
    const navigate = useNavigate();
    const [availableServices, setAvailableServices] = useState([]);
    const [connectedServices, setConnectedServices] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchServices();
    }, []);

    const fetchServices = async () => {
        setIsLoading(true);
        try {
            const [available, connected] = await Promise.all([
                apiClient.get(`${API_URL}/services/available`),
                apiClient.get(`${API_URL}/services/connected`)
            ]);
            setAvailableServices(available.data);
            setConnectedServices(connected.data);
        } catch (error) {
            console.error("Error fetching services:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleConnectClick = (service) => {
        if (service.name === "google_sheets") {
            const userStr = localStorage.getItem("user");
            if (!userStr) {
                navigate("/signin");
                return;
            }
            try {
                const user = JSON.parse(userStr);
                const oauthUrl = `${API_URL}/oauth/google-sheets?userId=${encodeURIComponent(user.id)}`;
                window.location.href = oauthUrl;
            } catch (error) {
                console.error("Error parsing user:", error);
                navigate("/signin");
            }
            return;
        }
        // Placeholder for other services
        alert(`Integration for ${service.display_name} coming soon!`);
    };

    const handleDisconnect = async (serviceName) => {
        if (!confirm("Are you sure you want to disconnect this service?")) return;
        try {
            await apiClient.delete(`${API_URL}/services/${serviceName}`);
            fetchServices();
        } catch (error) {
            console.error("Error disconnecting service:", error);
            alert("Failed to disconnect service.");
        }
    };

    const isServiceConnected = (name) => connectedServices.some((s) => s.service_name === name);

    return (
        <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors duration-300">
            {/* Header / Nav */}
            <div className="sticky top-0 z-30 bg-[var(--bg-primary)]/80 backdrop-blur-md border-b border-[var(--border-subtle)] px-6 py-4">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate("/")}
                            className="p-2 -ml-2 rounded-full hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <div className="flex items-center gap-2">
                            <div className="p-2 rounded-lg bg-[var(--accent-blue)]/10 text-[var(--accent-blue)]">
                                <Zap size={20} />
                            </div>
                            <h1 className="text-xl font-bold tracking-tight">Service Manager</h1>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-6 py-10">

                {/* Hero Section */}
                <div className="mb-12 text-center max-w-2xl mx-auto animate-fade-in-up">
                    <h2 className="text-4xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-[var(--text-primary)] to-[var(--text-secondary)]">
                        Connect Your Tools
                    </h2>
                    <p className="text-[var(--text-secondary)] text-lg">
                        Seamlessly integrate your favorite applications to automate workflows and supercharge your productivity.
                    </p>
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--accent-blue)]"></div>
                    </div>
                ) : (
                    <>
                        {/* Connected Services Section */}
                        {connectedServices.length > 0 && (
                            <section className="mb-12 animate-fade-in">
                                <div className="flex items-center gap-2 mb-6 px-1">
                                    <div className="h-1.5 w-1.5 rounded-full bg-[var(--accent-green)]"></div>
                                    <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest">Active Connections</h3>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                    {connectedServices.map((s) => {
                                        const serviceInfo = availableServices.find(a => a.name === s.service_name);
                                        const Icon = ServiceIcons[s.service_name] || ServiceIcons.default;

                                        return (
                                            <div key={s.id} className="group relative bg-[var(--bg-panel)] border border-[var(--border-subtle)] hover:border-[var(--accent-green)]/30 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
                                                <div className="absolute top-4 right-4">
                                                    <span className="flex items-center gap-1 text-[10px] font-bold text-[var(--accent-green)] bg-[var(--accent-green)]/10 px-2 py-1 rounded-full">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-green)] animate-pulse"></span>
                                                        LIVE
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-4 mb-4">
                                                    <div className="w-12 h-12 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-primary)] shadow-inner">
                                                        <Icon size={24} />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-[var(--text-primary)]">{serviceInfo?.display_name || s.service_name}</h4>
                                                        <p className="text-xs text-[var(--text-secondary)]">Connected</p>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => handleDisconnect(s.service_name)}
                                                    className="w-full py-2.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-semibold hover:border-[var(--accent-red)] hover:text-[var(--accent-red)] hover:bg-[var(--accent-red)]/5 transition-colors flex items-center justify-center gap-2"
                                                >
                                                    Disconnect
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {/* Available Services Section */}
                        <section className="animate-fade-in">
                            <div className="flex items-center gap-2 mb-6 px-1">
                                <div className="h-1.5 w-1.5 rounded-full bg-[var(--accent-blue)]"></div>
                                <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest">Available Integrations</h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                {availableServices.map((service) => {
                                    const Icon = ServiceIcons[service.name] || ServiceIcons.default;
                                    const connected = isServiceConnected(service.name);

                                    // Skip rendering if already shown in connected list (optional preference, usually good to show state)
                                    // Here we render it but dimmed if connected, or simpler: just show available ones that aren't connected?
                                    // Let's show all, but visually distinguish.

                                    return (
                                        <div
                                            key={service.id}
                                            className={`
                                                relative bg-[var(--bg-panel)] border rounded-xl p-6 transition-all duration-200 flex flex-col justify-between h-full
                                                ${connected
                                                    ? 'border-[var(--border-subtle)] opacity-60 grayscale-[0.5]'
                                                    : 'border-[var(--border-subtle)] hover:border-[var(--accent-blue)]/50 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)]'
                                                }
                                            `}
                                        >
                                            <div>
                                                <div className="flex items-start justify-between mb-4">
                                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-[var(--text-primary)] shadow-sm ${connected ? 'bg-[var(--bg-tertiary)]' : 'bg-gradient-to-br from-[var(--bg-tertiary)] to-[var(--bg-panel)] border border-[var(--border-subtle)]'}`}>
                                                        <Icon size={28} strokeWidth={1.5} />
                                                    </div>
                                                    {connected && (
                                                        <div className="h-8 w-8 rounded-full bg-[var(--accent-green)]/10 flex items-center justify-center text-[var(--accent-green)]">
                                                            <Check size={16} />
                                                        </div>
                                                    )}
                                                </div>

                                                <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">{service.display_name}</h3>
                                                <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
                                                    {service.description || "Integrate this service to automate your workflows."}
                                                </p>
                                            </div>

                                            <div>
                                                {connected ? (
                                                    <button
                                                        disabled
                                                        className="w-full py-2.5 rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-tertiary)] text-sm font-medium cursor-not-allowed flex items-center justify-center gap-2"
                                                    >
                                                        Installed
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handleConnectClick(service)}
                                                        className="w-full py-2.5 rounded-lg bg-[var(--text-primary)] text-[var(--bg-primary)] hover:opacity-90 text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 group"
                                                    >
                                                        Connect <ArrowLeft size={16} className="rotate-180 group-hover:translate-x-1 transition-transform" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </>
                )}
            </div>
        </div>
    );
};

export default ServicesManager;
