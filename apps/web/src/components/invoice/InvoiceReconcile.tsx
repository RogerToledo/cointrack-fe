import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/router';
import { getInvoice, InvoicePurchase } from '@/services/invoice';
import { getCreditCards, CreditCard } from '@/services/creditCard';
import { createPurchase, deletePurchase } from '@/services/purchase';
import {
  formatBRL,
  formatDateBR,
  formatMonthLabel,
  getCurrentMonth,
  extractErrorMessage,
} from '@cointrack/utils';
import { parseMonthFromQuery } from '@/utils/competence';
import { useToast } from '@/contexts/ToastContext';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Plus,
  Save,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  PageHeader,
  TableSkeleton,
  inputBaseClasses,
} from '@/components/ui';
import ModalReconcilePurchase from './ModalReconcilePurchase';
import ModalSaveReconcile from './ModalSaveReconcile';
import {
  ReconcileCheckState,
  ReconcileDraftPurchase,
  getDraftInvoiceValue,
  parseBRLAmount,
} from './reconcileTypes';

type ReconcileStep = 'checking' | 'consolidated';

function getPurchaseInvoiceValue(purchase: InvoicePurchase): number {
  return purchase.installment_value > 0 ? purchase.installment_value : purchase.amount;
}

function getUncheckedReason(state: ReconcileCheckState): string {
  if (!state.bank && !state.cointrack) {
    return 'Não marcado em nenhum';
  }
  if (!state.bank) {
    return 'Falta na Fatura do Banco';
  }
  return 'Falta na Fatura do CoinTrack';
}

function InvoiceReconcile() {
  const router = useRouter();
  const toast = useToast();

  const [purchases, setPurchases] = useState<InvoicePurchase[]>([]);
  const [creditCard, setCreditCard] = useState<CreditCard | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [currentMonth, setCurrentMonth] = useState<string>(() => getCurrentMonth());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estado dos checkboxes por compra existente (ambos desmarcados inicialmente)
  const [checks, setChecks] = useState<Record<string, ReconcileCheckState>>({});
  // Compras adicionadas em rascunho durante a conferência
  const [addedPurchases, setAddedPurchases] = useState<ReconcileDraftPurchase[]>([]);
  // IDs de compras existentes que o usuário decidiu excluir na etapa de consolidação
  const [markedForDeleteIds, setMarkedForDeleteIds] = useState<string[]>([]);

  // Navegação de etapa (conferência vs consolidação) e modais
  const [step, setStep] = useState<ReconcileStep>('checking');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Auxiliares de ordenação e valor opcional da fatura do banco
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [bankInvoiceInput, setBankInvoiceInput] = useState<string>('');

  const resolvedMonth = useMemo(() => {
    if (!router.isReady) return getCurrentMonth();
    return (
      parseMonthFromQuery({
        month: router.query.month,
        year: router.query.year,
      }) ?? getCurrentMonth()
    );
  }, [router.isReady, router.query.month, router.query.year]);

  const cardIdFromQuery =
    router.isReady && typeof router.query.creditCardId === 'string'
      ? router.query.creditCardId
      : '';

  const fetchCardAndInvoice = useCallback(async () => {
    if (!router.isReady) return;
    setLoading(true);
    setError(null);
    setCurrentMonth(resolvedMonth);

    try {
      const cardsData = await getCreditCards();
      const loadedCards = Array.isArray(cardsData?.message) ? cardsData.message : [];

      const resolvedCardId = cardIdFromQuery || loadedCards[0]?.id || '';

      if (!resolvedCardId) {
        setPurchases([]);
        setCreditCard(null);
        setSelectedCardId('');
        setLoading(false);
        return;
      }

      setSelectedCardId(resolvedCardId);

      const foundCard = loadedCards.find((c) => c.id === resolvedCardId) || null;
      setCreditCard(foundCard);

      const data = await getInvoice(resolvedMonth, resolvedCardId);
      const loadedPurchases = Array.isArray(data?.message?.purchases)
        ? data.message.purchases
        : [];
      setPurchases(loadedPurchases);

      // Inicializa ambos os checkboxes desmarcados para cada compra da fatura
      const initialChecks: Record<string, ReconcileCheckState> = {};
      for (const purchase of loadedPurchases) {
        initialChecks[purchase.id] = { bank: false, cointrack: false };
      }
      setChecks(initialChecks);
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar fatura para conferência.'));
      setPurchases([]);
    } finally {
      setLoading(false);
    }
  }, [router.isReady, cardIdFromQuery, resolvedMonth]);

  useEffect(() => {
    fetchCardAndInvoice();
  }, [fetchCardAndInvoice]);

  const handleToggleCheck = (purchaseId: string, field: 'bank' | 'cointrack') => {
    setChecks((prev) => {
      const current = prev[purchaseId] ?? { bank: false, cointrack: false };
      const updated = { ...current, [field]: !current[field] };
      // Se ambos ficarem marcados, remove eventual marcação de exclusão
      if (updated.bank && updated.cointrack) {
        setMarkedForDeleteIds((ids) => ids.filter((id) => id !== purchaseId));
      }
      return {
        ...prev,
        [purchaseId]: updated,
      };
    });
  };

  const handleAddDraft = (draft: ReconcileDraftPurchase) => {
    setAddedPurchases((prev) => [...prev, draft]);
    toast.success('Compra adicionada à conferência (em rascunho).');
  };

  const handleRemoveDraft = (tempId: string) => {
    setAddedPurchases((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const handleSetItemAction = (purchaseId: string, action: 'keep' | 'delete') => {
    if (action === 'delete') {
      setMarkedForDeleteIds((prev) =>
        prev.includes(purchaseId) ? prev : [...prev, purchaseId]
      );
    } else {
      setMarkedForDeleteIds((prev) => prev.filter((id) => id !== purchaseId));
    }
  };

  const handleSort = (field: 'date' | 'amount') => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder(field === 'amount' ? 'desc' : 'asc');
    }
  };

  const handleBackToInvoice = () => {
    const query = new URLSearchParams();
    query.set('month', currentMonth);
    if (selectedCardId) {
      query.set('creditCardId', selectedCardId);
    }
    router.push(`/invoice?${query.toString()}`);
  };

  const sortedPurchases = useMemo(() => {
    return [...purchases].sort((a, b) => {
      const dir = sortOrder === 'asc' ? 1 : -1;
      if (sortBy === 'amount') {
        return (getPurchaseInvoiceValue(a) - getPurchaseInvoiceValue(b)) * dir;
      }
      const aDate = a.date ? new Date(a.date).getTime() : 0;
      const bDate = b.date ? new Date(b.date).getTime() : 0;
      return (aDate - bDate) * dir;
    });
  }, [purchases, sortBy, sortOrder]);

  const uncheckedPurchases = useMemo(() => {
    return sortedPurchases.filter((purchase) => {
      const state = checks[purchase.id] ?? { bank: false, cointrack: false };
      return !(state.bank && state.cointrack);
    });
  }, [sortedPurchases, checks]);

  const fullyCheckedCount = purchases.length - uncheckedPurchases.length;

  const purchasesMarkedForDelete = useMemo(() => {
    return uncheckedPurchases.filter((p) => markedForDeleteIds.includes(p.id));
  }, [uncheckedPurchases, markedForDeleteIds]);

  const originalTotal = useMemo(() => {
    return purchases.reduce((sum, p) => sum + getPurchaseInvoiceValue(p), 0);
  }, [purchases]);

  const addedTotal = useMemo(() => {
    return addedPurchases.reduce((sum, d) => sum + getDraftInvoiceValue(d), 0);
  }, [addedPurchases]);

  const markedDeleteTotal = useMemo(() => {
    return purchasesMarkedForDelete.reduce(
      (sum, p) => sum + getPurchaseInvoiceValue(p),
      0
    );
  }, [purchasesMarkedForDelete]);

  const projectedTotal = Math.round((originalTotal + addedTotal - markedDeleteTotal) * 100) / 100;

  const parsedBankInvoiceTotal = useMemo(() => {
    const val = parseBRLAmount(bankInvoiceInput);
    return isNaN(val) ? null : val;
  }, [bankInvoiceInput]);

  const bankDifference = useMemo(() => {
    if (parsedBankInvoiceTotal === null) return null;
    return Math.round((parsedBankInvoiceTotal - projectedTotal) * 100) / 100;
  }, [parsedBankInvoiceTotal, projectedTotal]);

  const handleSaveSubmit = async (
    selectedDraftIds: string[],
    selectedDeleteIds: string[]
  ) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const draftsToCreate = addedPurchases.filter((d) =>
      selectedDraftIds.includes(d.tempId)
    );
    const createdTempIds: string[] = [];
    const deletedIds: string[] = [];
    const failures: string[] = [];

    for (const draft of draftsToCreate) {
      try {
        await createPurchase(
          draft.description,
          draft.amount,
          draft.date,
          draft.installment_number,
          draft.place,
          false,
          draft.payment_type_id,
          draft.credit_card_id,
          draft.purchase_type_id,
          draft.person_id
        );
        createdTempIds.push(draft.tempId);
      } catch (err) {
        failures.push(
          `Incluir "${draft.description}": ${extractErrorMessage(err, 'erro ao salvar')}`
        );
      }
    }

    for (const purchaseId of selectedDeleteIds) {
      const target = purchases.find((p) => p.id === purchaseId);
      try {
        await deletePurchase(purchaseId);
        deletedIds.push(purchaseId);
      } catch (err) {
        failures.push(
          `Excluir "${target?.description || purchaseId}": ${extractErrorMessage(
            err,
            'erro ao excluir'
          )}`
        );
      }
    }

    setIsSubmitting(false);

    if (failures.length > 0) {
      // Remove os que já deram certo para evitar duplicidade em nova tentativa
      if (createdTempIds.length > 0) {
        setAddedPurchases((prev) =>
          prev.filter((item) => !createdTempIds.includes(item.tempId))
        );
      }
      if (deletedIds.length > 0) {
        setPurchases((prev) => prev.filter((item) => !deletedIds.includes(item.id)));
        setMarkedForDeleteIds((prev) =>
          prev.filter((id) => !deletedIds.includes(id))
        );
      }
      setSubmitError(
        `Algumas operações falharam:\n${failures.join(' | ')}`
      );
      return;
    }

    const parts: string[] = [];
    if (createdTempIds.length > 0) {
      parts.push(
        `${createdTempIds.length} ${
          createdTempIds.length === 1 ? 'compra incluída' : 'compras incluídas'
        }`
      );
    }
    if (deletedIds.length > 0) {
      parts.push(
        `${deletedIds.length} ${
          deletedIds.length === 1 ? 'compra excluída' : 'compras excluídas'
        }`
      );
    }

    toast.success(
      parts.length > 0
        ? `Conferência salva com sucesso (${parts.join(' e ')})!`
        : 'Conferência finalizada!'
    );

    setIsSaveModalOpen(false);
    handleBackToInvoice();
  };

  const cardSubtitle = creditCard
    ? `${formatMonthLabel(currentMonth)} — ${creditCard.card_name || creditCard.owner} •••• ${creditCard.final_card_num}`
    : formatMonthLabel(currentMonth);

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          step === 'checking'
            ? 'Conferir Fatura'
            : 'Consolidação da Conferência'
        }
        subtitle={cardSubtitle}
        actions={
          step === 'checking' ? (
            <>
              <Button
                variant="ghost"
                onClick={handleBackToInvoice}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Voltar
              </Button>
              <Button
                variant="secondary"
                onClick={() => setIsAddModalOpen(true)}
                disabled={!selectedCardId}
                icon={<Plus className="w-4 h-4" />}
              >
                Incluir Compra
              </Button>
              <Button
                variant="primary"
                onClick={() => setStep('consolidated')}
                disabled={loading}
                icon={<ClipboardCheck className="w-4 h-4" />}
              >
                Consolidar
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={() => setStep('checking')}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Voltar à Conferência
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setSubmitError(null);
                  setIsSaveModalOpen(true);
                }}
                icon={<Save className="w-4 h-4" />}
              >
                Salvar
              </Button>
            </>
          )
        }
      />

      {/* Resumo da Conferência */}
      <Card padding="md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Fatura CoinTrack
            </p>
            <p className="text-xl font-bold text-foreground tabular-nums mt-0.5">
              {formatBRL(originalTotal)}
            </p>
            <p className="text-xs text-muted mt-0.5">
              {fullyCheckedCount} de {purchases.length} conferidos nos 2 checkboxes
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Adicionados / Exclusões
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <Badge variant="info">
                +{addedPurchases.length}{' '}
                {addedPurchases.length === 1 ? 'incluída' : 'incluídas'} (
                {formatBRL(addedTotal)})
              </Badge>
              {purchasesMarkedForDelete.length > 0 && (
                <Badge variant="danger">
                  -{purchasesMarkedForDelete.length}{' '}
                  {purchasesMarkedForDelete.length === 1 ? 'exclusão' : 'exclusões'} (
                  {formatBRL(markedDeleteTotal)})
                </Badge>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Total Previsto
            </p>
            <p className="text-xl font-bold text-primary tabular-nums mt-0.5">
              {formatBRL(projectedTotal)}
            </p>
            {bankDifference !== null && (
              <div className="mt-0.5">
                {Math.abs(bankDifference) < 0.01 ? (
                  <Badge variant="success" dot>
                    Valores batem!
                  </Badge>
                ) : (
                  <span className="text-xs font-medium text-warning tabular-nums">
                    Diferença: {bankDifference > 0 ? '+' : ''}
                    {formatBRL(bankDifference)}
                  </span>
                )}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="bank-invoice-total"
              className="block text-xs font-medium uppercase tracking-wider text-muted mb-1"
            >
              Valor Fatura Banco (opcional)
            </label>
            <input
              id="bank-invoice-total"
              type="text"
              inputMode="decimal"
              value={bankInvoiceInput}
              onChange={(e) => setBankInvoiceInput(e.target.value)}
              placeholder="Ex: 1520,40"
              className={`${inputBaseClasses} py-2`}
            />
          </div>
        </div>
      </Card>

      {error && (
        <Alert variant="error" message={error} onDismiss={() => setError(null)} />
      )}

      {loading && <TableSkeleton rows={6} columns={7} />}

      {/* ETAPA 1: CONFERÊNCIA LINHA A LINHA */}
      {!loading && step === 'checking' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Marque os dois checkboxes conforme confirmar cada lançamento na fatura do banco e no CoinTrack.
            </p>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
              <button
                type="button"
                onClick={() => handleSort('date')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  sortBy === 'date'
                    ? 'bg-card text-foreground shadow-xs font-semibold'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                Data
                {sortBy === 'date' ? (
                  sortOrder === 'asc' ? (
                    <ArrowUp className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDown className="w-3.5 h-3.5" />
                  )
                ) : (
                  <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleSort('amount')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  sortBy === 'amount'
                    ? 'bg-card text-foreground shadow-xs font-semibold'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                Valor
                {sortBy === 'amount' ? (
                  sortOrder === 'asc' ? (
                    <ArrowUp className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDown className="w-3.5 h-3.5" />
                  )
                ) : (
                  <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                )}
              </button>
            </div>
          </div>

          {purchases.length === 0 && addedPurchases.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-8 h-8" />}
              title="Nenhuma compra nesta fatura"
              description="Você pode usar o botão Incluir Compra para adicionar lançamentos que constam na fatura do banco."
              action={
                <Button
                  variant="primary"
                  onClick={() => setIsAddModalOpen(true)}
                  icon={<Plus className="w-4 h-4" />}
                >
                  Incluir Compra
                </Button>
              }
            />
          ) : (
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-background/80">
                      <th className="px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-muted whitespace-nowrap">
                        Fatura do Banco
                      </th>
                      <th className="px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-muted whitespace-nowrap">
                        Fatura do CoinTrack
                      </th>
                      <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Descrição
                      </th>
                      <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Local
                      </th>
                      <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                        <button
                          type="button"
                          onClick={() => handleSort('amount')}
                          className="inline-flex items-center gap-1 hover:text-primary transition-colors ml-auto"
                        >
                          Valor
                          {sortBy === 'amount' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                          )}
                        </button>
                      </th>
                      <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Parcelas
                      </th>
                      <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        <button
                          type="button"
                          onClick={() => handleSort('date')}
                          className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                        >
                          Data
                          {sortBy === 'date' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                          )}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {sortedPurchases.map((purchase) => {
                      const state = checks[purchase.id] ?? {
                        bank: false,
                        cointrack: false,
                      };
                      const bothChecked = state.bank && state.cointrack;
                      return (
                        <tr
                          key={purchase.id}
                          className={`transition-colors ${
                            bothChecked
                              ? 'bg-success-light/40'
                              : 'hover:bg-background/70'
                          }`}
                        >
                          <td className="px-4 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={state.bank}
                              onChange={() =>
                                handleToggleCheck(purchase.id, 'bank')
                              }
                              aria-label={`Fatura do Banco: ${purchase.description}`}
                              className="w-4 h-4 rounded border-border text-primary accent-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                            />
                          </td>
                          <td className="px-4 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={state.cointrack}
                              onChange={() =>
                                handleToggleCheck(purchase.id, 'cointrack')
                              }
                              aria-label={`Fatura do CoinTrack: ${purchase.description}`}
                              className="w-4 h-4 rounded border-border text-primary accent-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-foreground font-medium">
                            {purchase.description}
                          </td>
                          <td className="px-6 py-4 text-muted">
                            {purchase.place || '-'}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-foreground tabular-nums">
                            {formatBRL(getPurchaseInvoiceValue(purchase))}
                          </td>
                          <td className="px-6 py-4">
                            {purchase.installment_info ? (
                              <Badge variant="info">
                                {purchase.installment_info}
                              </Badge>
                            ) : purchase.installment_number > 1 ? (
                              <Badge variant="info">
                                {purchase.installment_number}x
                              </Badge>
                            ) : (
                              <Badge variant="neutral">À vista</Badge>
                            )}
                          </td>
                          <td className="px-6 py-4 text-muted tabular-nums">
                            {formatDateBR(purchase.date)}
                          </td>
                        </tr>
                      );
                    })}

                    {/* Compras adicionadas em rascunho */}
                    {addedPurchases.map((draft) => {
                      const invoiceVal = getDraftInvoiceValue(draft);
                      return (
                        <tr
                          key={draft.tempId}
                          className="bg-accent-light/40 transition-colors"
                        >
                          <td className="px-4 py-4 text-center">
                            <input
                              type="checkbox"
                              checked
                              disabled
                              aria-label={`Fatura do Banco (incluído): ${draft.description}`}
                              className="w-4 h-4 rounded border-border text-primary accent-primary opacity-75 cursor-not-allowed"
                            />
                          </td>
                          <td className="px-4 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={false}
                              disabled
                              aria-label={`Fatura do CoinTrack (pendente de envio): ${draft.description}`}
                              className="w-4 h-4 rounded border-border text-primary accent-primary opacity-50 cursor-not-allowed"
                            />
                          </td>
                          <td className="px-6 py-4 text-foreground font-medium">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span>{draft.description}</span>
                              <Badge variant="info">Incluído</Badge>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-muted">
                            {draft.place || '-'}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-foreground tabular-nums">
                            <div>{formatBRL(invoiceVal)}</div>
                            {draft.installment_number > 1 && (
                              <div className="text-xs font-normal text-muted">
                                Total: {formatBRL(draft.amount)}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {draft.installment_number > 1 ? (
                              <Badge variant="info">
                                {draft.installment_number}x
                              </Badge>
                            ) : (
                              <Badge variant="neutral">À vista</Badge>
                            )}
                          </td>
                          <td className="px-6 py-4 text-muted tabular-nums">
                            <div className="flex items-center justify-between gap-2">
                              <span>{formatDateBR(draft.date)}</span>
                              <IconButton
                                tone="delete"
                                onClick={() => handleRemoveDraft(draft.tempId)}
                                title="Remover rascunho"
                                aria-label={`Remover rascunho ${draft.description}`}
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
            </Card>
          )}
        </>
      )}

      {/* ETAPA 2: CONSOLIDAÇÃO / VERIFICAÇÃO */}
      {!loading && step === 'consolidated' && (
        <div className="space-y-6">
          {/* Seção 1: Registros adicionados */}
          <Card padding="none" className="overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-border bg-background/60">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Registros Adicionados ({addedPurchases.length})
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Compras presentes na fatura do banco que ainda não estão cadastradas no CoinTrack.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsAddModalOpen(true)}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                Incluir Compra
              </Button>
            </div>

            {addedPurchases.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-muted">
                Nenhuma nova compra foi adicionada na conferência.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-background/80">
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Descrição
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Local
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                        Valor
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Parcelas
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Data
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                        Ação
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {addedPurchases.map((draft) => {
                      const invoiceVal = getDraftInvoiceValue(draft);
                      return (
                        <tr
                          key={draft.tempId}
                          className="hover:bg-background/60 transition-colors"
                        >
                          <td className="px-6 py-4 font-medium text-foreground">
                            <div>{draft.description}</div>
                            <div className="text-xs text-muted">
                              {draft.person_name} • {draft.purchase_type_name}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-muted">
                            {draft.place || '-'}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-foreground tabular-nums">
                            <div>{formatBRL(invoiceVal)}</div>
                            {draft.installment_number > 1 && (
                              <div className="text-xs font-normal text-muted">
                                Total: {formatBRL(draft.amount)}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {draft.installment_number > 1 ? (
                              <Badge variant="info">
                                {draft.installment_number}x
                              </Badge>
                            ) : (
                              <Badge variant="neutral">À vista</Badge>
                            )}
                          </td>
                          <td className="px-6 py-4 text-muted tabular-nums">
                            {formatDateBR(draft.date)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <IconButton
                              tone="delete"
                              onClick={() => handleRemoveDraft(draft.tempId)}
                              title="Remover da lista"
                              aria-label={`Remover ${draft.description}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </IconButton>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Seção 2: Registros não marcados nos 2 checkboxes */}
          <Card padding="none" className="overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-border bg-background/60">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Não Marcados nos 2 Checkboxes ({uncheckedPurchases.length})
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Revise os lançamentos do CoinTrack que não foram confirmados em ambas as faturas e escolha manter ou excluir cada item.
                </p>
              </div>
            </div>

            {uncheckedPurchases.length === 0 ? (
              <div className="px-6 py-8 flex items-center justify-center gap-2 text-sm font-medium text-success-foreground bg-success-light/40">
                <CheckCircle2 className="w-4 h-4 text-success" />
                Todos os lançamentos existentes do CoinTrack foram marcados nos 2 checkboxes!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-background/80">
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Situação
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Descrição
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Local
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                        Valor
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Parcelas
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                        Data
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                        Decisão
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {uncheckedPurchases.map((purchase) => {
                      const state = checks[purchase.id] ?? {
                        bank: false,
                        cointrack: false,
                      };
                      const willDelete = markedForDeleteIds.includes(purchase.id);
                      return (
                        <tr
                          key={purchase.id}
                          className={`transition-colors ${
                            willDelete
                              ? 'bg-danger-light/40'
                              : 'hover:bg-background/60'
                          }`}
                        >
                          <td className="px-6 py-4">
                            <Badge variant="warning" dot>
                              {getUncheckedReason(state)}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 font-medium text-foreground">
                            <div>{purchase.description}</div>
                            {willDelete && purchase.installment_number > 1 && (
                              <div className="inline-flex items-center gap-1 text-xs text-warning mt-1">
                                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                                Compra parcelada: excluir remove todas as parcelas
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-muted">
                            {purchase.place || '-'}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-foreground tabular-nums">
                            {formatBRL(getPurchaseInvoiceValue(purchase))}
                          </td>
                          <td className="px-6 py-4">
                            {purchase.installment_info ? (
                              <Badge variant="info">
                                {purchase.installment_info}
                              </Badge>
                            ) : purchase.installment_number > 1 ? (
                              <Badge variant="info">
                                {purchase.installment_number}x
                              </Badge>
                            ) : (
                              <Badge variant="neutral">À vista</Badge>
                            )}
                          </td>
                          <td className="px-6 py-4 text-muted tabular-nums">
                            {formatDateBR(purchase.date)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetItemAction(purchase.id, 'keep')
                                }
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                                  !willDelete
                                    ? 'bg-card text-foreground shadow-xs font-semibold'
                                    : 'text-muted hover:text-foreground'
                                }`}
                              >
                                Manter
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetItemAction(purchase.id, 'delete')
                                }
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                                  willDelete
                                    ? 'bg-danger text-white shadow-xs font-semibold'
                                    : 'text-muted hover:text-danger'
                                }`}
                              >
                                Excluir
                              </button>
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
        </div>
      )}

      {/* Modal de Incluir Compra (rascunho) */}
      <ModalReconcilePurchase
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddDraft={handleAddDraft}
        defaultCreditCardId={selectedCardId}
        defaultMonth={currentMonth}
      />

      {/* Modal de Salvar (seleção dos registros adicionados + envio) */}
      <ModalSaveReconcile
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        addedPurchases={addedPurchases}
        purchasesToDelete={purchasesMarkedForDelete}
        onSubmit={handleSaveSubmit}
        submitting={isSubmitting}
        error={submitError}
        onClearError={() => setSubmitError(null)}
      />
    </div>
  );
}

export default InvoiceReconcile;
