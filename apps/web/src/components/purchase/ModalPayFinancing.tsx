import React, { useState, useEffect } from 'react';
import { formatBRL, extractErrorMessage } from '@cointrack/utils';
import { Alert, Button, Input, Modal } from '@/components/ui';

interface ModalPayFinancingProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: { amount: number; payment_date: string }) => Promise<void>;
  estimatedAmount: number;
  description?: string;
}

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const ModalPayFinancing: React.FC<ModalPayFinancingProps> = ({
  isOpen,
  onClose,
  onConfirm,
  estimatedAmount,
  description,
}) => {
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setPaidAmount(estimatedAmount > 0 ? estimatedAmount.toFixed(2) : '');
    setPaymentDate(getTodayISO());
  }, [isOpen, estimatedAmount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numericAmount = paidAmount ? parseFloat(paidAmount) : 0;
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('O valor pago deve ser maior que zero.');
      return;
    }

    if (!paymentDate) {
      setError('Informe a data de pagamento.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirm({
        amount: numericAmount,
        payment_date: paymentDate,
      });
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao confirmar pagamento.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Confirmar Pagamento de Financiamento"
      subtitle={description || undefined}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error" message={error} />}

        <div className="rounded-xl border border-border bg-background/70 px-4 py-3">
          <p className="text-xs font-medium text-muted">Valor Estimado</p>
          <p className="text-base font-semibold text-foreground tabular-nums">
            {formatBRL(estimatedAmount)}
          </p>
        </div>

        <Input
          id="financing-paid-amount"
          label="Valor Pago (R$)"
          type="number"
          step="0.01"
          min="0.01"
          value={paidAmount}
          onChange={(e) => setPaidAmount(e.target.value)}
          placeholder="0,00"
          required
        />

        <Input
          id="financing-payment-date"
          label="Data de Pagamento"
          type="date"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
          required
        />

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="success" loading={isSubmitting}>
            Confirmar Pagamento
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ModalPayFinancing;
