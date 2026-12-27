'use client';
import { CompanyDateInput } from '@/components/ui/company-date-input';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { FileText, Download, AlertTriangle } from 'lucide-react';
import { useLanguageStore } from '@/store/language-store';

interface ReportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  companyId: string;
}

/**
 * Default export window: first day of the current UTC month through today (UTC).
 * Derived from the clock so the modal never opens on a stale/fake period.
 */
function defaultDateRange(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return {
    start: start.toISOString().slice(0, 10),
    end: now.toISOString().slice(0, 10),
  };
}

export function ReportExportModal({ isOpen, onClose, companyId }: ReportExportModalProps) {
  const t = useLanguageStore((s) => s.t);
  const [type, setType] = useState<string>('trial_balance');
  const [format, setFormat] = useState<string>('csv');
  const [defaultRange] = useState(defaultDateRange);
  const [startDate, setStartDate] = useState<string>(defaultRange.start);
  const [endDate, setEndDate] = useState<string>(defaultRange.end);
  const [loading, setLoading] = useState<boolean>(false);

  const handleExport = () => {
    if (!startDate || !endDate) return;
    setLoading(true);
    const params = new URLSearchParams({
      companyId,
      type,
      format,
      startDate,
      endDate,
    });

    // Disparar la descarga en una ventana nueva de forma segura
    window.open(`/api/reports/export?${params.toString()}`, '_blank');
    setLoading(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle data-context-help="reports.generate" className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            {t('reports.exportModalTitle')}
          </DialogTitle>
          <DialogDescription>
            {t('reports.exportModalDescription')}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Tipo de Reporte */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="type" className="text-right text-sm font-medium">
              {t('reports.reportType')}
            </Label>
            <div className="col-span-3">
              <Select value={type} onValueChange={setType}>
                <SelectTrigger data-context-help="reports.type" id="type">
                  <SelectValue placeholder={t('reports.reportTypePlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="trial_balance">{t('reports.trialBalance')}</SelectItem>
                  <SelectItem value="income_statement">{t('reports.incomeStatementPL')}</SelectItem>
                  <SelectItem value="balance_sheet">{t('reports.balanceSheet')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Formato */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="format" className="text-right text-sm font-medium">
              {t('reports.format')}
            </Label>
            <div className="col-span-3">
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger data-context-help="reports.format" id="format">
                  <SelectValue placeholder={t('reports.formatPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">{t('reports.formatCsv')}</SelectItem>
                  <SelectItem value="print">{t('reports.formatPrint')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Fechas */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="startDate" className="text-right text-sm font-medium">
              {t('reports.from')}
            </Label>
            <CompanyDateInput
              id="startDate"
              value={startDate}
              onValueChange={dateValue => setStartDate(dateValue)}
              className="col-span-3 min-w-0"
            />
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="endDate" className="text-right text-sm font-medium">
              {t('reports.to')}
            </Label>
            <CompanyDateInput
              id="endDate"
              value={endDate}
              onValueChange={dateValue => setEndDate(dateValue)}
              className="col-span-3 min-w-0"
            />
          </div>

          {/* Advertencia de Uso Interno */}
          <Alert className="bg-warning/15 border-warning/40">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <AlertTitle className="text-warning text-xs font-bold">
              {t('reports.internalUseOnly')}
            </AlertTitle>
            <AlertDescription className="text-warning text-xxs leading-tight mt-1">
              {t('reports.draftDisclaimer')}
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" data-context-help="journal.cancel" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button data-context-help="reports.generate" onClick={handleExport} disabled={loading || !startDate || !endDate} className="gap-2">
            <Download className="w-4 h-4" />
            {loading ? t('reports.exporting') : t('reports.exportReport')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
