import { useState, useEffect } from 'react';
import { InvoicePurchase } from '@/services/invoice';
import { formatBRL, formatDateBR } from '@cointrack/utils';
import { Alert, Badge, Button, Checkbox, Modal } from '@/components/ui';
import { Send, Trash2 } from 'lucide-react';
import { ReconcileDraftPurchase, getDraftInvoiceValue } from './reconcileTypes';

interface ModalSaveReconcileProps {
  isOpen: boolean;
  onClose: () => void;
  addedPurchases: ReconcileDraftPurchase[];
  purchasesToDelete: InvoicePurchase[];
  onSubmit: (selectedDraftIds: string[], selectedDeleteIds: string[]) => Promise<void>;
  submitting: boolean;
  error: string | null;
  onClearError: () => void;
}

function ModalSaveReconcile({
  isOpen,
  onClose,
  addedPurchases,
  purchasesToDelete,
  onSubmit,
  submitting,
  error,
  onClearError,
}: ModalSaveReconcileProps) {
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);
  const [selectedDeleteIds, setSelectedDeleteIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedDraftIds(addedPurchases.map((item) => item.tempId));
    setSelectedDeleteIds(purchasesToDelete.map((item) => item.id));
  }, [isOpen, addedPurchases, purchasesToDelete]);

  const allDraftsSelected =
    addedPurchases.length > 0 && selectedDraftIds.length === addedPurchases.length;

  const toggleDraft = (tempId: string) => {
    setSelectedDraftIds((prev) =>
      prev.includes(tempId) ? prev.filter((id) => id !== tempId) : [...prev, tempId]
    );
  };

  const toggleAllDrafts = () => {
    if (allDraftsSelected) {
      setSelectedDraftIds([]);
    } else {
      setSelectedDraftIds(addedPurchases.map((item) => item.tempId));
    }
  };

  const toggleDelete = (purchaseId: string) => {
    setSelectedDeleteIds((prev) =>
      prev.includes(purchaseId)
        ? prev.filter((id) => id !== purchaseId)
        : [...prev, purchaseId]
    );
  };

  const totalSelectedAdded = addedPurchases
    .filter((item) => selectedDraftIds.includes(item.tempId))
    .reduce((sum, item) => sum + getDraftInvoiceValue(item), 0);

  const totalSelectedDeleted = purchasesToDelete
    .filter((item) => selectedDeleteIds.includes(item.id))
    .reduce(
      (sum, item) => sum + (item.installment_value > 0 ? item.installment_value : item.amount),
      0
    );

  const nothingSelected =
    selectedDraftIds.length === 0 && selectedDeleteIds.length === 0;

  const handleConfirm = async () => {
    await onSubmit(selectedDraftIds, selectedDeleteIds);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? () => {} : onClose}
      title="Salvar Conferência da Fatura"
      subtitle="Selecione os registros adicionados que deseja salvar no CoinTrack e clique em Enviar"
      size="xl"
      footer={
        <>
          <div className="mr-auto text-xs text-muted">
            {selectedDraftIds.length > 0 && (
              <span>
                <strong className="text-foreground">{selectedDraftIds.length}</strong>{' '}
                {selectedDraftIds.length === 1 ? 'compra a salvar' : 'compras a salvar'} (
                {formatBRL(totalSelectedAdded)})
              </span>
            )}
            {selectedDraftIds.length > 0 && selectedDeleteIds.length > 0 && (
              <span className="mx-1.5">•</span>
            )}
            {selectedDeleteIds.length > 0 && (
              <span className="text-danger">
                <strong>{selectedDeleteIds.length}</strong>{' '}
                {selectedDeleteIds.length === 1 ? 'exclusão' : 'exclusões'} (
                {formatBRL(totalSelectedDeleted)})
              </span>
            )}
            {nothingSelected && (
              <span>Nenhum registro selecionado para envio.</span>
            )}
          </div>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={handleConfirm}
            loading={submitting}
            disabled={nothingSelected}
            icon={<Send className="w-4 h-4" />}
          >
            Enviar
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {error && (
          <Alert variant="error" message={error} onDismiss={onClearError} />
        )}

        {/* Registros adicionados para salvar */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                Registros Adicionados ({addedPurchases.length})
              </h4>
              <p className="text-xs text-muted">
                Marque os lançamentos que devem ser cadastrados no CoinTrack.
              </p>
            </div>
            {addedPurchases.length > 0 && (
              <Checkbox
                id="select-all-drafts"
                label={allDraftsSelected ? 'Desmarcar todos' : 'Selecionar todos'}
                checked={allDraftsSelected}
                onChange={toggleAllDrafts}
                disabled={submitting}
              />
            )}
          </div>

          {addedPurchases.length === 0 ? (
            <div className="rounded-xl border border-border bg-background/60 px-4 py-5 text-center text-sm text-muted">
              Nenhuma nova compra foi adicionada durante a conferência.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-background/80">
                    <th className="w-12 px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted">
                      Salvar
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Descrição
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Local
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                      Valor
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Parcelas
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Data
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {addedPurchases.map((item) => {
                    const isChecked = selectedDraftIds.includes(item.tempId);
                    const invoiceValue = getDraftInvoiceValue(item);
                    return (
                      <tr
                        key={item.tempId}
                        className={`transition-colors ${
                          isChecked ? 'bg-primary-light/40' : 'hover:bg-background/60'
                        }`}
                      >
                        <td className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleDraft(item.tempId)}
                            disabled={submitting}
                            aria-label={`Selecionar ${item.description} para salvar`}
                            className="w-4 h-4 rounded border-border text-primary accent-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          <div>{item.description}</div>
                          <div className="text-xs text-muted">
                            {item.person_name} • {item.purchase_type_name}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted">{item.place || '-'}</td>
                        <td className="px-4 py-3 text-right font-semibold text-foreground tabular-nums">
                          <div>{formatBRL(invoiceValue)}</div>
                          {item.installment_number > 1 && (
                            <div className="text-xs font-normal text-muted">
                              Total: {formatBRL(item.amount)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {item.installment_number > 1 ? (
                            <Badge variant="info">{item.installment_number}x</Badge>
                          ) : (
                            <Badge variant="neutral">À vista</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted tabular-nums">
                          {formatDateBR(item.date)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Registros marcados para exclusão na consolidação */}
        {purchasesToDelete.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-border">
            <div className="flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-danger" />
              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Registros Marcados para Exclusão ({purchasesToDelete.length})
                </h4>
                <p className="text-xs text-muted">
                  Estes lançamentos existentes do CoinTrack serão excluídos ao clicar em Enviar. Desmarque se desejar mantê-los.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-danger/30">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-danger-light/40">
                    <th className="w-12 px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted">
                      Excluir
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Descrição
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Local
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                      Valor
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Parcelas
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Data
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {purchasesToDelete.map((purchase) => {
                    const isChecked = selectedDeleteIds.includes(purchase.id);
                    const value =
                      purchase.installment_value > 0
                        ? purchase.installment_value
                        : purchase.amount;
                    return (
                      <tr
                        key={purchase.id}
                        className={`transition-colors ${
                          isChecked ? 'bg-danger-light/30' : 'hover:bg-background/60'
                        }`}
                      >
                        <td className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleDelete(purchase.id)}
                            disabled={submitting}
                            aria-label={`Confirmar exclusão de ${purchase.description}`}
                            className="w-4 h-4 rounded border-border text-danger accent-danger focus:ring-2 focus:ring-danger/20 cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          <div>{purchase.description}</div>
                          {purchase.installment_number > 1 && (
                            <div className="text-xs text-warning">
                              Atenção: compra parcelada (remove todas as parcelas)
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted">{purchase.place || '-'}</td>
                        <td className="px-4 py-3 text-right font-semibold text-foreground tabular-nums">
                          {formatBRL(value)}
                        </td>
                        <td className="px-4 py-3">
                          {purchase.installment_info ? (
                            <Badge variant="info">{purchase.installment_info}</Badge>
                          ) : purchase.installment_number > 1 ? (
                            <Badge variant="info">{purchase.installment_number}x</Badge>
                          ) : (
                            <Badge variant="neutral">À vista</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted tabular-nums">
                          {formatDateBR(purchase.date)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default ModalSaveReconcile;
