import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
  getPotMovements,
  deletePotMovement,
  type Pot,
  type PotMovement,
  type PotType,
} from '@/services/pot';
import { formatBRL, formatDateBR, extractErrorMessage } from '@cointrack/utils';
import { useToast } from '@/contexts/ToastContext';
import {
  ArrowDownCircle,
  ArrowLeft,
  ArrowUpCircle,
  Eye,
  Pencil,
  PiggyBank,
  SlidersHorizontal,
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
  Pagination,
  TableSkeleton,
} from '@/components/ui';
import ModalPotMovement, { type MovementModalMode } from './ModalPotMovement';

const getCurrentMonthStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

const POT_TYPE_BADGE: Record<
  PotType,
  { label: string; variant: 'success' | 'danger' | 'info' }
> = {
  APLICACAO: { label: 'Aplicação', variant: 'success' },
  RESGATE: { label: 'Resgate', variant: 'danger' },
  AJUSTE: { label: 'Ajuste', variant: 'info' },
};

interface PotStatementProps {
  potId: string;
}

function PotStatement({ potId }: PotStatementProps) {
  const router = useRouter();
  const toast = useToast();

  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthStr);
  const [pot, setPot] = useState<Pot | null>(null);
  const [movements, setMovements] = useState<PotMovement[]>([]);
  const [totalPot, setTotalPot] = useState(0);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<MovementModalMode>('create');
  const [selectedMovement, setSelectedMovement] = useState<PotMovement | null>(null);
  const [initialType, setInitialType] = useState<PotType>('APLICACAO');

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = useCallback(
    async (monthStr: string, targetPage: number = 1) => {
      if (!potId) return;
      setLoading(true);
      setError(null);
      const [yearStr, mStr] = monthStr.split('-');
      const year = Number(yearStr);
      const month = Number(mStr);

      try {
        const data = await getPotMovements(potId, month, year, targetPage, 10);
        const msg = data?.message;
        if (msg && typeof msg === 'object' && !Array.isArray(msg) && 'responses' in msg) {
          setPot(msg.pot ?? null);
          setMovements(msg.responses || []);
          setTotalPot(msg.total_pot ?? 0);
          setMonthlyTotal(msg.monthly_total ?? 0);
          setPage(msg.page || 1);
          setTotalPages(msg.total_pages || 1);
        } else {
          setMovements([]);
          setTotalPot(0);
          setMonthlyTotal(0);
        }
      } catch (err) {
        setError(extractErrorMessage(err, 'Erro ao carregar extrato do cofrinho.'));
        setMovements([]);
      } finally {
        setLoading(false);
      }
    },
    [potId]
  );

  useEffect(() => {
    setPage(1);
    fetchData(selectedMonth, 1);
  }, [selectedMonth, fetchData]);

  const handleOpenCreate = (type: PotType) => {
    setModalMode('create');
    setSelectedMovement(null);
    setInitialType(type);
    setIsModalOpen(true);
  };

  const handleOpenMovement = (mode: MovementModalMode, mov: PotMovement) => {
    setModalMode(mode);
    setSelectedMovement(mov);
    setInitialType(mov.type);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedMovement(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      await deletePotMovement(deleteTargetId);
      setDeleteTargetId(null);
      toast.success('Movimentação excluída com sucesso.');
      await fetchData(selectedMonth, page);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Erro ao excluir a movimentação.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const isEmpty = !loading && !error && movements.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={pot ? `Extrato — ${pot.description}` : 'Extrato do Cofrinho'}
        subtitle={pot ? `Titular: ${pot.person}` : 'Movimentações do cofrinho'}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="ghost"
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => router.push('/pot')}
            >
              Voltar
            </Button>
            <MonthNavigator value={selectedMonth} onChange={setSelectedMonth} />
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-4">
        <Card padding="sm" className="inline-flex items-center gap-3.5 min-w-[240px]">
          <div className="w-10 h-10 rounded-xl bg-success-light flex items-center justify-center flex-shrink-0">
            <PiggyBank className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Total do cofrinho</p>
            <p className="text-lg font-bold text-success tabular-nums">
              {formatBRL(totalPot)}
            </p>
          </div>
        </Card>

        <Card padding="sm" className="inline-flex items-center gap-3.5 min-w-[240px]">
          <div className="w-10 h-10 rounded-xl bg-background flex items-center justify-center flex-shrink-0 border border-border">
            <PiggyBank className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Total do mês</p>
            <p className="text-lg font-bold text-foreground tabular-nums">
              {formatBRL(monthlyTotal)}
            </p>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          icon={<ArrowUpCircle className="w-4 h-4" />}
          onClick={() => handleOpenCreate('APLICACAO')}
        >
          Aplicar
        </Button>
        <Button
          variant="secondary"
          icon={<ArrowDownCircle className="w-4 h-4" />}
          onClick={() => handleOpenCreate('RESGATE')}
        >
          Resgatar
        </Button>
        <Button
          variant="secondary"
          icon={<SlidersHorizontal className="w-4 h-4" />}
          onClick={() => handleOpenCreate('AJUSTE')}
        >
          Ajustar
        </Button>
      </div>

      {error && <Alert variant="error" message={error} />}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : isEmpty ? (
        <EmptyState
          icon={<PiggyBank className="w-8 h-8" />}
          title="Nenhuma movimentação encontrada"
          description="Não há movimentações neste cofrinho para o mês selecionado."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-background border-b border-border text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-6 py-3.5">Tipo</th>
                  <th className="px-6 py-3.5 text-right">Valor</th>
                  <th className="px-6 py-3.5">Data</th>
                  <th className="px-6 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movements.map((mov) => {
                  const badge = POT_TYPE_BADGE[mov.type] ?? {
                    label: mov.type,
                    variant: 'info' as const,
                  };
                  return (
                    <tr key={mov.id} className="hover:bg-background/60 transition-colors">
                      <td className="px-6 py-4">
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </td>
                      <td className="px-6 py-4 text-right font-semibold tabular-nums text-foreground">
                        {formatBRL(mov.amount)}
                      </td>
                      <td className="px-6 py-4 text-muted tabular-nums">
                        {formatDateBR(mov.date)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <IconButton
                            tone="view"
                            title="Visualizar"
                            aria-label="Visualizar"
                            onClick={() => handleOpenMovement('view', mov)}
                          >
                            <Eye size={16} />
                          </IconButton>
                          <IconButton
                            tone="edit"
                            title="Atualizar"
                            aria-label="Atualizar"
                            onClick={() => handleOpenMovement('edit', mov)}
                          >
                            <Pencil size={16} />
                          </IconButton>
                          <IconButton
                            tone="delete"
                            title="Deletar"
                            aria-label="Deletar"
                            onClick={() => setDeleteTargetId(mov.id)}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-border">
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(nextPage) => fetchData(selectedMonth, nextPage)}
              />
            </div>
          )}
        </Card>
      )}

      <ModalPotMovement
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={() => fetchData(selectedMonth, page)}
        potId={potId}
        movement={selectedMovement}
        initialType={initialType}
        mode={modalMode}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
        title="Excluir movimentação"
        description="Tem certeza que deseja excluir esta movimentação? O impacto no Cofrinho e em Ganhos será estornado."
        confirmLabel="Excluir"
        tone="danger"
        loading={isDeleting}
      />
    </div>
  );
}

export default PotStatement;
