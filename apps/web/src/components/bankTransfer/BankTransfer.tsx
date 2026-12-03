import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
  getBankTransfersByMonth,
  deleteBankTransfer,
  type BankTransfer as BankTransferItem,
  type BankTransferMovement,
} from '@/services/bankTransfer';
import { formatBRL, formatDateBR, extractErrorMessage } from '@cointrack/utils';
import { parseMonthFromQuery } from '@/utils/competence';
import { useToast } from '@/contexts/ToastContext';
import {
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  MonthNavigator,
  PageHeader,
  TableSkeleton,
} from '@/components/ui';
import ModalBankTransfer, { type BankTransferModalMode } from './ModalBankTransfer';

const getCurrentMonthStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

const MOVEMENT_BADGE: Record<
  BankTransferMovement,
  { label: string; variant: 'danger' | 'success' }
> = {
  ENVIO: { label: 'Envio', variant: 'danger' },
  RECEBIDO: { label: 'Recebido', variant: 'success' },
};

function BankTransfer() {
  const router = useRouter();
  const toast = useToast();
  const [selectedMonth, setSelectedMonth] = useState<string>(
    () => parseMonthFromQuery(router.query) ?? getCurrentMonthStr()
  );

  useEffect(() => {
    if (!router.isReady) return;
    const fromQuery = parseMonthFromQuery({
      month: router.query.month,
      year: router.query.year,
    });
    if (fromQuery) {
      setSelectedMonth(fromQuery);
    }
  }, [router.isReady, router.query.month, router.query.year]);
  const [transfers, setTransfers] = useState<BankTransferItem[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [totalSent, setTotalSent] = useState(0);
  const [totalReceived, setTotalReceived] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<BankTransferModalMode>('create');
  const [selectedTransfer, setSelectedTransfer] = useState<BankTransferItem | null>(null);

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = useCallback(async (monthStr: string) => {
    setLoading(true);
    setError(null);
    try {
      const [yearStr, mStr] = monthStr.split('-');
      const year = parseInt(yearStr, 10);
      const month = parseInt(mStr, 10);
      const data = await getBankTransfersByMonth(month, year);
      const msg = data?.message;
      if (msg && typeof msg === 'object' && !Array.isArray(msg) && 'responses' in msg) {
        setTransfers(msg.responses || []);
        setTotalAmount(msg.total_amount ?? 0);
        setTotalSent(msg.total_sent ?? 0);
        setTotalReceived(msg.total_received ?? 0);
      } else {
        setTransfers([]);
        setTotalAmount(0);
        setTotalSent(0);
        setTotalReceived(0);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar transferências.'));
      setTransfers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(selectedMonth);
  }, [selectedMonth, fetchData]);

  const handleOpenModal = (
    mode: BankTransferModalMode,
    transfer: BankTransferItem | null = null
  ) => {
    setModalMode(mode);
    setSelectedTransfer(transfer);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTransfer(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      await deleteBankTransfer(deleteTargetId);
      setDeleteTargetId(null);
      toast.success('Transferência excluída com sucesso.');
      await fetchData(selectedMonth);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Erro ao excluir a transferência.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const isEmpty = !loading && !error && transfers.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transferências"
        subtitle="Registre movimentações bancárias (PIX, TED e TEF) e acompanhe o impacto nos ganhos"
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <MonthNavigator value={selectedMonth} onChange={setSelectedMonth} />
            <Button
              icon={<Plus className="w-4 h-4" />}
              onClick={() => handleOpenModal('create')}
            >
              Nova transferência
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="sm" className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center flex-shrink-0">
            <ArrowLeftRight className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Total de Transferências do Mês</p>
            <p className="text-lg font-bold text-foreground tabular-nums">
              {formatBRL(totalAmount)}
            </p>
          </div>
        </Card>

        <Card padding="sm" className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-danger-light flex items-center justify-center flex-shrink-0">
            <ArrowUpCircle className="w-5 h-5 text-danger" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Total Enviado</p>
            <p className="text-lg font-bold text-danger tabular-nums">
              {formatBRL(totalSent)}
            </p>
          </div>
        </Card>

        <Card padding="sm" className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-success-light flex items-center justify-center flex-shrink-0">
            <ArrowDownCircle className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Total Recebido</p>
            <p className="text-lg font-bold text-success tabular-nums">
              {formatBRL(totalReceived)}
            </p>
          </div>
        </Card>
      </div>

      <Card padding="none">
        {loading && <TableSkeleton rows={5} />}

        {!loading && error && (
          <div className="p-6">
            <Alert variant="error" message={error} />
          </div>
        )}

        {isEmpty && (
          <EmptyState
            icon={<ArrowLeftRight className="w-6 h-6" />}
            title="Nenhuma transferência encontrada"
            description="Não há transferências registradas no mês selecionado."
            action={
              <Button
                icon={<Plus className="w-4 h-4" />}
                onClick={() => handleOpenModal('create')}
              >
                Nova transferência
              </Button>
            }
          />
        )}

        {!loading && !error && transfers.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="py-3.5 px-4">Tipo</th>
                  <th className="py-3.5 px-4">Movimento</th>
                  <th className="py-3.5 px-4">Pessoa</th>
                  <th className="py-3.5 px-4">Para</th>
                  <th className="py-3.5 px-4">Descrição</th>
                  <th className="py-3.5 px-4 text-right">Valor</th>
                  <th className="py-3.5 px-4 text-right">Taxa</th>
                  <th className="py-3.5 px-4">Data</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transfers.map((item) => {
                  const badgeInfo = MOVEMENT_BADGE[item.movement] || {
                    label: item.movement,
                    variant: 'info' as const,
                  };
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-secondary/30 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-semibold text-foreground">
                        {item.type}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={badgeInfo.variant}>{badgeInfo.label}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-foreground">{item.person}</td>
                      <td className="py-3.5 px-4 text-foreground">{item.recipient}</td>
                      <td className="py-3.5 px-4 text-muted">{item.description}</td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-foreground">
                        {formatBRL(item.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-muted">
                        {formatBRL(item.fee)}
                      </td>
                      <td className="py-3.5 px-4 text-muted tabular-nums">
                        {formatDateBR(item.transfer_date)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <IconButton
                            tone="edit"
                            title="Atualizar"
                            aria-label="Atualizar"
                            onClick={() => handleOpenModal('edit', item)}
                          >
                            <Pencil className="w-4 h-4" />
                          </IconButton>
                          <IconButton
                            tone="delete"
                            title="Deletar"
                            aria-label="Deletar"
                            onClick={() => setDeleteTargetId(item.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ModalBankTransfer
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={() => fetchData(selectedMonth)}
        transfer={selectedTransfer}
        mode={modalMode}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
        title="Excluir transferência"
        description="Tem certeza que deseja excluir esta transferência? O impacto correspondente em Ganhos será estornado automaticamente."
        confirmLabel="Excluir"
        tone="danger"
        loading={isDeleting}
      />
    </div>
  );
}

export default BankTransfer;
