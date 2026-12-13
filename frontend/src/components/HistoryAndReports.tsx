import React, { useState } from 'react';
import { HistoricalRun, LivePerformanceMetrics, SimulationConfig } from '../types/traffic';
import { getBackendCsvExportUrl } from '../api/trafficApi';
import {
    FileText,
    Download,
    Trash2,
    Printer,
    Calendar,
    Eye,
    CheckCircle,
    BarChart,
    BookOpen,
} from 'lucide-react';

interface HistoryAndReportsProps {
    historyRuns: HistoricalRun[];
    onSaveCurrentRun: () => void;
    onClearHistory: () => void;
    currentMetrics: LivePerformanceMetrics;
    currentConfig: SimulationConfig;
}

export const HistoryAndReports: React.FC<HistoryAndReportsProps> = ({
                                                                        historyRuns,
                                                                        onSaveCurrentRun,
                                                                        onClearHistory,
                                                                        currentMetrics,
                                                                        currentConfig,
                                                                    }) => {
    const [selectedRunForReport, setSelectedRunForReport] = useState<HistoricalRun | null>(null);
    const [showReportModal, setShowReportModal] = useState<boolean>(false);

