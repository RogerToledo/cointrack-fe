import React, { useState, useEffect } from 'react';
import {
  createPotMovement,
  updatePotMovement,
  type PotMovement,
  type PotType,
} from '@/services/pot';
import { useToast } from '@/contexts/ToastContext';
import { extractErrorMessage } from '@cointrack/utils';
import { Alert, Button, Input, Modal, Select } from '@/components/ui';

export type MovementModalMode = 'create' | 'view' | 'edit';

interface ModalPotMovementProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  potId: string;
  movement?: PotMovement | null;
  initialType?: PotType;
  mode: MovementModalMode;
}

const POT_TYPE_OPTIONS: { value: PotType; label: string }[] = [
  { value: 'APLICACAO', label: 'Aplicação' },
  { value: 'RESGATE', label: 'Resgate' },
  { value: 'AJUSTE', label: 'Ajuste' },
];

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const ModalPotMovement: React.FC<ModalPotMovementProps> = ({
  isOpen,
  onClose,
  onSuccess,
  potId,
  movement = null,
  initialType = 'APLICACAO',
  mode,
}) => {
  const toast = useToast();
  const isViewOnly = mode === 'view';
  const isEdit = mode === 'edit';
  const isCreate = mode === 'create';

  const [type, setType] = useState<PotType>(initialType);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (movement && !isCreate) {
      setType(movement.type || 'APLICACAO');
      setAmount(movement.amount?.toString() || '');
      setDate(movement.date ? movement.date.split('T')[0] : getTodayISO());
    } else {
      setType(initialType);
      setAmount('');
      setDate(getTodayISO());
    }
  }, [isOpen, movement, initialType, isCreate]);

  const getTitle = () => {
    if (isViewOnly) return 'Detalhes da Movimentação';
    if (isEdit) return 'Atualizar Movimentação';
    if (type === 'APLICACAO') return 'Aplicar no Cofrinho';
    if (type === 'RESGATE') return 'Resgatar do Cofrinho';
    return 'Ajuste no Cofrinho';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewOnly) return;
    setError(null);

    const numericAmount = parseFloat(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }
    if (!date) {
      setError('Informe a data.');
      return;
    }

    setIsSaving(true);
    try {
      if (isEdit && movement) {
        await updatePotMovement({
          id: movement.id,
          type,
          amount: numericAmount,
          date,
        });
        toast.success('Movimentação atualizada com sucesso!');
      } else {
        await createPotMovement(potId, {
          type,
          amount: numericAmount,
          date,
        });
        toast.success('Movimentação registrada com sucesso!');
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao salvar movimentação.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={getTitle()}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error" message={error} />}

        <Select
          label="Tipo"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as PotType)}
          required
          disabled={isSaving || isViewOnly}
        >
          {POT_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Valor (R$)"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0,00"
            required
            disabled={isSaving || isViewOnly}
          />

          <Input
            label="Data"
            name="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            disabled={isSaving || isViewOnly}
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSaving}>
            {isViewOnly ? 'Fechar' : 'Cancelar'}
          </Button>
          {!isViewOnly && (
            <Button type="submit" loading={isSaving}>
              {isEdit ? 'Salvar alterações' : 'Confirmar'}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default ModalPotMovement;
