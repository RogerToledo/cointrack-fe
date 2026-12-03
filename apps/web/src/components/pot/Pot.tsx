import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
  getPots,
  deletePot,
  type Pot as PotItem,
} from '@/services/pot';
import { formatBRL, formatDateBR, extractErrorMessage } from '@cointrack/utils';
import { useToast } from '@/contexts/ToastContext';
import {
  Eye,
  FileText,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  PageHeader,
  Pagination,
  TableSkeleton,
} from '@/components/ui';
import ModalPot, { type PotModalMode } from './ModalPot';

function Pot() {
  const router = useRouter();
  const toast = useToast();
  const [pots, setPots] = useState<PotItem[]>([]);
  const [totalPot, setTotalPot] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<PotModalMode>('create');
  const [selectedPot, setSelectedPot] = useState<PotItem | null>(null);

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = useCallback(async (targetPage: number = 1) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPots(targetPage, 20);
      const msg = data?.message;
      if (msg && typeof msg === 'object' && !Array.isArray(msg) && 'responses' in msg) {
        setPots(msg.responses || []);
        setTotalPot(msg.total_pot ?? 0);
        setPage(msg.page || 1);
        setTotalPages(msg.total_pages || 1);
      } else {
        setPots([]);
        setTotalPot(0);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar cofrinhos.'));
      setPots([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
    fetchData(1);
  }, [fetchData]);

  const handleOpenModal = (mode: PotModalMode, pot: PotItem | null = null) => {
    setModalMode(mode);
    setSelectedPot(pot);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedPot(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      await deletePot(deleteTargetId);
      setDeleteTargetId(null);
      toast.success('Cofrinho excluído com sucesso.');
      await fetchData(page);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Erro ao excluir o cofrinho.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const isEmpty = !loading && !error && pots.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cofrinho"
        subtitle="Gerencie seus cofrinhos e acompanhe o saldo acumulado"
        actions={
          <Button icon={<Plus className="w-4 h-4" />} onClick={() => handleOpenModal('create')}>
            Novo cofrinho
          </Button>
        }
      />

      <div className="flex items-center">
        <Card padding="sm" className="inline-flex items-center gap-3.5 min-w-[240px]">
          <div className="w-10 h-10 rounded-xl bg-success-light flex items-center justify-center flex-shrink-0">
            <PiggyBank className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Total Cofrinho</p>
            <p className="text-lg font-bold text-success tabular-nums">
              {formatBRL(totalPot)}
            </p>
          </div>
        </Card>
      </div>

      {error && <Alert variant="error" message={error} />}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : isEmpty ? (
        <EmptyState
          icon={<PiggyBank className="w-8 h-8" />}
          title="Nenhum cofrinho cadastrado"
          description="Crie seu primeiro cofrinho para começar a guardar e acompanhar seus rendimentos."
          action={
            <Button icon={<Plus className="w-4 h-4" />} onClick={() => handleOpenModal('create')}>
              Novo cofrinho
            </Button>
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-background border-b border-border text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-6 py-3.5">Pessoa</th>
                  <th className="px-6 py-3.5">Descrição</th>
                  <th className="px-6 py-3.5 text-right">Valor Total</th>
                  <th className="px-6 py-3.5">Data de atualização</th>
                  <th className="px-6 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pots.map((pot) => (
                  <tr key={pot.id} className="hover:bg-background/60 transition-colors">
                    <td className="px-6 py-4 font-medium text-foreground">{pot.person}</td>
                    <td className="px-6 py-4 text-foreground">{pot.description}</td>
                    <td className="px-6 py-4 text-right font-semibold text-success tabular-nums">
                      {formatBRL(pot.total_amount)}
                    </td>
                    <td className="px-6 py-4 text-muted tabular-nums">
                      {formatDateBR(pot.updated_at)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          tone="accent"
                          title="Extrato"
                          aria-label="Extrato"
                          onClick={() => router.push(`/pot/${pot.id}`)}
                        >
                          <FileText size={16} />
                        </IconButton>
                        <IconButton
                          tone="view"
                          title="Visualizar"
                          aria-label="Visualizar"
                          onClick={() => handleOpenModal('view', pot)}
                        >
                          <Eye size={16} />
                        </IconButton>
                        <IconButton
                          tone="edit"
                          title="Atualizar"
                          aria-label="Atualizar"
                          onClick={() => handleOpenModal('edit', pot)}
                        >
                          <Pencil size={16} />
                        </IconButton>
                        <IconButton
                          tone="delete"
                          title="Deletar"
                          aria-label="Deletar"
                          onClick={() => setDeleteTargetId(pot.id)}
                        >
                          <Trash2 size={16} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-border">
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(nextPage) => fetchData(nextPage)}
              />
            </div>
          )}
        </Card>
      )}

      <ModalPot
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={() => fetchData(page)}
        pot={selectedPot}
        mode={modalMode}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
        title="Excluir cofrinho"
        description="Tem certeza que deseja excluir este cofrinho? Todas as movimentações e os reflexos vinculados em Ganhos serão estornados."
        confirmLabel="Excluir"
        tone="danger"
        loading={isDeleting}
      />
    </div>
  );
}

export default Pot;
