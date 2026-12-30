import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AddDcmModal } from '../../components/forms/AddDcmModal';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { getOpeningStockForDate } from '../../services/stockCalculationService';
import { addDaysISO, formatDate, formatKg, getTodayISO } from '../../utils/formatters';

export function FeDcms() {
  const { currentUser, currentFe } = useAuth();
  const { dcms, fcs, fcMap, streamIndex, rmCommodities, addDcm } = useAppData();
  const feId = currentFe?.id || currentUser?.feId;
  const today = getTodayISO();
  const tomorrow = addDaysISO(today, 1);

  const [fcFilter, setFcFilter] = useState('ALL');
  const [primaryRmId, setPrimaryRmId] = useState(rmCommodities[0]?.id || 'RM001');
  const [addModalOpen, setAddModalOpen] = useState(false);

  const assignedDcms = useMemo(() => {
    return dcms
      .filter((d) => d.feId === feId)
      .filter((d) => (fcFilter === 'ALL' ? true : d.fcId === fcFilter))
      .map((d) => {
        const stockInfo = getOpeningStockForDate({
          streamIndex,
          dcm: d,
          dcmId: d.id,
          materialType: 'RM',
          commodityId: primaryRmId,
          targetDate: tomorrow,
        });
        return {
          ...d,
          fcName: fcMap.get(d.fcId)?.name || 'Unassigned',
          currentStock: stockInfo.openingStock,
          lastDate: stockInfo.fromDate,
        };
      });
  }, [dcms, feId, fcFilter, fcMap, streamIndex, primaryRmId, tomorrow]);

  const fcOptions = useMemo(() => {
    const ids = new Set(dcms.filter((d) => d.feId === feId).map((d) => d.fcId));
    return [...ids].map((id) => ({ id, name: fcMap.get(id)?.name || id }));
  }, [dcms, feId, fcMap]);

  const handleAddDcm = async (payload) => {
    const res = await addDcm(payload);
    if (!res.ok) {
      toast.error(res.error || 'Failed to add DCM.');
      return res;
    }
    toast.success(`Added new DCM "${payload.name}" (${res.dcm?.id}).`);
    return res;
  };

  const columns = [
    { key: 'id', label: 'DCM ID', render: (r) => <span className="font-mono text-xs font-semibold text-slate-600">{r.id}</span> },
    { key: 'name', label: 'DCM Name', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
    { key: 'fcName', label: 'FC Name' },
    { key: 'cluster', label: 'Cluster', render: (r) => r.cluster || '—' },
    { key: 'village', label: 'Village', render: (r) => r.village || '—' },
    {
      key: 'currentStock',
      label: `${rmCommodities.find((c) => c.id === primaryRmId)?.name || 'RM'} Stock`,
      align: 'right',
      render: (r) => <span className="font-bold text-slate-900">{formatKg(r.currentStock)}</span>,
    },
    {
      key: 'lastDate',
      label: 'Last Active',
      render: (r) => <span className="text-xs text-slate-500">{r.lastDate ? formatDate(r.lastDate) : 'No entries'}</span>,
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} size="xs" /> },
    {
      key: 'action',
      label: 'Action',
      sortable: false,
      searchable: false,
      align: 'right',
      render: (r) =>
        r.status === 'Active' ? (
          <Link
            to={`/fe/daily-entry?date=${today}&dcm=${r.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Enter Data
          </Link>
        ) : (
          <span className="text-xs text-slate-400">Inactive</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Assigned DCMs"
        subtitle={`${assignedDcms.length} collection centre(s) assigned to ${currentUser?.fullName}.`}
        actions={
          <button type="button" onClick={() => setAddModalOpen(true)} className="erp-btn-primary">
            <Plus className="h-4 w-4" />
            Add DCM
          </button>
        }
      />

      <DataTable
        data={assignedDcms}
        columns={columns}
        searchPlaceholder="Search DCM name, cluster, village..."
        toolbarLeft={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={fcFilter}
              onChange={(e) => setFcFilter(e.target.value)}
              className="erp-input w-auto py-1.5 text-xs"
            >
              <option value="ALL">All FCs</option>
              {fcOptions.map((fc) => (
                <option key={fc.id} value={fc.id}>{fc.name}</option>
              ))}
            </select>
            <select
              value={primaryRmId}
              onChange={(e) => setPrimaryRmId(e.target.value)}
              className="erp-input w-auto py-1.5 text-xs"
            >
              {rmCommodities.map((c) => (
                <option key={c.id} value={c.id}>Stock View: {c.name} (RM)</option>
              ))}
            </select>
          </div>
        }
      />

      <AddDcmModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleAddDcm}
        isAdmin={false}
        currentFe={currentFe}
        dcms={dcms}
        fcs={fcs}
        rmCommodities={rmCommodities}
      />
    </div>
  );
}
