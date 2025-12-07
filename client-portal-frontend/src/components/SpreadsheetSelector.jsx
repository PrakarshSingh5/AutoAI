import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Check, Loader2 } from 'lucide-react';
import apiClient from "../api/axiosClient";

const API_URL = import.meta.env.VITE_SERVER_URL;

const SpreadsheetSelector = ({ onSelect, selectedId }) => {
    const [spreadsheets, setSpreadsheets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchSpreadsheets();
    }, []);

    const fetchSpreadsheets = async () => {
        try {
            setLoading(true);
            const response = await apiClient.get(`${API_URL}/sheets/spreadsheets`);
            setSpreadsheets(response.data);
            setError(null);
        } catch (err) {
            console.error("Error fetching spreadsheets:", err);
            setError("Failed to load spreadsheets. Make sure Google Sheets is connected.");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center gap-2 text-gray-600">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading spreadsheets...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-red-600 text-sm">
                {error}
            </div>
        );
    }

    if (spreadsheets.length === 0) {
        return (
            <div className="text-gray-600 text-sm">
                No spreadsheets found. Create one in Google Sheets first.
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-sky-700">
                Select Google Sheet
            </label>
            <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto">
                {spreadsheets.map((sheet) => (
                    <button
                        key={sheet.id}
                        onClick={() => onSelect(sheet)}
                        className={`flex items-center gap-3 p-3 rounded-lg border transition-all text-left ${selectedId === sheet.id
                            ? "bg-sky-100 border-sky-400"
                            : "bg-white border-gray-300 hover:border-sky-400"
                            }`}
                    >
                        <FileSpreadsheet className="w-5 h-5 text-green-600 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">{sheet.name}</p>
                            <p className="text-xs text-gray-500">
                                Modified: {new Date(sheet.modifiedTime).toLocaleDateString()}
                            </p>
                        </div>
                        {selectedId === sheet.id && (
                            <Check className="w-5 h-5 text-sky-600 flex-shrink-0" />
                        )}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default SpreadsheetSelector;
