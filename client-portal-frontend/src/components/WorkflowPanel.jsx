import React from 'react';
import {
    Play,
    Trash2,
    Clock,
    Activity,
    MoreHorizontal,
    FileText
} from 'lucide-react';

const WorkflowPanel = () => {
    // Mock active workflow
    const activeWorkflow = {
        name: 'Lead Enrichment',
        description: 'Automatically scrapes LinkedIn for new leads, enriches profile data, and syncs with Salesforce.',
        status: 'success',
        lastRun: '2 mins ago',
        runs: 142,
        avgTime: '12s'
    };

    return (
        <aside className="w-80 bg-[var(--bg-panel)] border-l border-[var(--border-subtle)] hidden lg:flex flex-col h-full">
            {/* Header */}
            <div className="p-5 border-b border-[var(--border-subtle)] flex items-start justify-between">
                <div>
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">{activeWorkflow.name}</h2>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="w-2 h-2 rounded-full bg-[var(--accent-green)] shadow-[0_0_8px_rgba(0,128,0,0.4)]"></span>
                        <span className="text-xs font-medium text-[var(--accent-green)] uppercase tracking-wide">Active</span>
                    </div>
                </div>
                <button className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors">
                    <MoreHorizontal size={20} />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">

                {/* Description */}
                <div>
                    <h3 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase mb-2">Description</h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {activeWorkflow.description}
                    </p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-subtle)]">
                        <div className="flex items-center gap-2 mb-1 text-[var(--text-tertiary)]">
                            <Clock size={14} />
                            <span className="text-xs font-medium">Last Run</span>
                        </div>
                        <p className="text-sm font-bold text-[var(--text-primary)]">{activeWorkflow.lastRun}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-subtle)]">
                        <div className="flex items-center gap-2 mb-1 text-[var(--text-tertiary)]">
                            <Activity size={14} />
                            <span className="text-xs font-medium">Total Runs</span>
                        </div>
                        <p className="text-sm font-bold text-[var(--text-primary)]">{activeWorkflow.runs}</p>
                    </div>
                </div>

                {/* Recent Activity (Mock) */}
                <div>
                    <h3 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase mb-3">Recent Logs</h3>
                    <div className="space-y-2">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="flex items-center gap-3 p-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--accent-blue)] transition-colors cursor-pointer group">
                                <div className="p-1.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-tertiary)] group-hover:text-[var(--accent-blue)] transition-colors">
                                    <FileText size={14} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">Execution #{1000 + i}</p>
                                    <p className="text-[10px] text-[var(--text-tertiary)]">Success • 12ms</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

            </div>

            {/* Footer Actions */}
            <div className="p-5 border-t border-[var(--border-subtle)] space-y-3 bg-[var(--bg-panel)]">
                <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[var(--accent-blue)] hover:bg-opacity-90 text-white font-medium shadow-md transition-all active:scale-[0.98]">
                    <Play size={16} fill="currentColor" />
                    <span>Run Workflow</span>
                </button>
                <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--accent-red)] font-medium transition-colors">
                    <Trash2 size={16} />
                    <span>Delete</span>
                </button>
            </div>
        </aside>
    );
};

export default WorkflowPanel;
