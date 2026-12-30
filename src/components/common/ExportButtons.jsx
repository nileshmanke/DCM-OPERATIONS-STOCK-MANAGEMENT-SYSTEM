import React from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';

export function ExportButtons({ onCsv, onExcel, onPrint, disabled = false }) {
  return (
    <div className="flex shrink-0 items-center gap-2 whitespace-nowrap no-print">
      {onCsv && (
        <button
          type="button"
          onClick={onCsv}
          disabled={disabled}
          className="erp-btn-secondary px-3 py-2 text-xs"
        >
          <Download className="h-3.5 w-3.5 text-slate-500" />
          CSV
        </button>
      )}
      {onExcel && (
        <button
          type="button"
          onClick={onExcel}
          disabled={disabled}
          className="erp-btn-secondary px-3 py-2 text-xs"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
          Excel
        </button>
      )}
      {onPrint && (
        <button
          type="button"
          onClick={onPrint}
          disabled={disabled}
          className="erp-btn-secondary px-3 py-2 text-xs"
        >
          <Printer className="h-3.5 w-3.5 text-slate-500" />
          Print
        </button>
      )}
    </div>
  );
}
