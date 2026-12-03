import React, { useState, useEffect, useCallback } from 'react';
import {
  createBankTransfer,
  updateBankTransfer,
  type BankTransfer,
  type BankTransferMovement,
  type BankTransferType,
} from '@/services/bankTransfer';
import { useFamily } from '@/contexts/FamilyContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { extractErrorMessage } from '@cointrack/utils';
import { Alert, Button, Input, Modal, Select } from '@/components/ui';

export type BankTransferModalMode = 'create' | 'edit';

interface ModalBankTransferProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transfer?: BankTransfer | null;
  mode: BankTransferModalMode;
}

interface PersonOption {
  id: string;
  name: string;
}

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const TYPE_OPTIONS: { value: BankTransferType; label: string }[] = [
  { value: 'PIX', label: 'PIX' },
  { value: 'TED', label: 'TED' },
  { value: 'TEF', label: 'TEF' },
];

const MOVEMENT_OPTIONS: { value: BankTransferMovement; label: string }[] = [
  { value: 'ENVIO', label: 'Envio' },
  { value: 'RECEBIDO', label: 'Recebido' },
];

const ModalBankTransfer: React.FC<ModalBankTransferProps> = ({
  isOpen,
  onClose,
  onSuccess,
  transfer = null,
  mode,
}) => {
  const toast = useToast();
  const { selectedFamily, isLoading: isFamilyLoading } = useFamily();
  const { user } = useAuth();

  const isEdit = mode === 'edit';
  const isCreate = mode === 'create';

  const [type, setType] = useState<BankTransferType>('PIX');
  const [movement, setMovement] = useState<BankTransferMovement>('ENVIO');
  const [fee, setFee] = useState('0.00');
  const [personId, setPersonId] = useState('');
  const [recipient, setRecipient] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [transferDate, setTransferDate] = useState(getTodayISO());
  const [persons, setPersons] = useState<PersonOption[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFeeEnabled = type === 'TED' && movement === 'ENVIO';

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (transfer && isEdit) {
      setType(transfer.type);
      setMovement(transfer.movement);
      setFee(
        transfer.type === 'TED' && transfer.movement === 'ENVIO'
          ? String(transfer.fee ?? 0)
          : '0.00'
      );
      setPersonId(transfer.person_id || '');
      setRecipient(transfer.recipient || '');
      setDescription(transfer.description || '');
      setAmount(String(transfer.amount ?? ''));
      setTransferDate(transfer.transfer_date || getTodayISO());
    } else {
      setType('PIX');
      setMovement('ENVIO');
      setFee('0.00');
      setPersonId('');
      setRecipient('');
      setDescription('');
      setAmount('');
      setTransferDate(getTodayISO());
    }
  }, [isOpen, transfer, isEdit]);

  useEffect(() => {
    if (!isFeeEnabled) {
      setFee('0.00');
    }
  }, [isFeeEnabled]);

  const fetchMetadata = useCallback(() => {
    if (isFamilyLoading) return;

    if (selectedFamily?.members && selectedFamily.members.length > 0) {
      const familyPersons = selectedFamily.members.map((member) => ({
        id: member.person_id,
        name: member.person_name,
      }));
      setPersons(familyPersons);
      if (isCreate && familyPersons.length === 1) {
        setPersonId(familyPersons[0].id);
      }
    } else if (user) {
      setPersons([{ id: user.id, name: user.name }]);
      if (isCreate) {
        setPersonId(user.id);
      }
    }
  }, [selectedFamily, isFamilyLoading, user, isCreate]);

  useEffect(() => {
    if (isOpen) {
      fetchMetadata();
    }
  }, [isOpen, fetchMetadata]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!personId) {
      setError('Selecione uma pessoa.');
      return;
    }
    if (!recipient.trim()) {
      setError('Informe o destinatário/origem (Para).');
      return;
    }
    if (!description.trim()) {
      setError('Informe a descrição.');
      return;
    }

    const numericAmount = amount ? parseFloat(amount) : 0;
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('O valor da transferência deve ser maior que zero.');
      return;
    }

    const numericFee = isFeeEnabled && fee ? parseFloat(fee) : 0;
    if (Number.isNaN(numericFee) || numericFee < 0) {
      setError('A taxa não pode ser negativa.');
      return;
    }

    if (!transferDate) {
      setError('Informe a data da transferência.');
      return;
    }

    const payload = {
      type,
      movement,
      fee: isFeeEnabled ? numericFee : 0,
      person_id: personId,
      recipient: recipient.trim(),
      description: description.trim(),
      amount: numericAmount,
      transfer_date: transferDate,
    };

    setIsSaving(true);
    try {
      if (isEdit && transfer?.id) {
        await updateBankTransfer(transfer.id, payload);
        toast.success('Transferência atualizada com sucesso.');
      } else {
        await createBankTransfer(payload);
        toast.success('Transferência cadastrada com sucesso.');
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao salvar transferência.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Atualizar Transferência' : 'Nova Transferência'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error" message={error} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Tipo"
            value={type}
            onChange={(e) => setType(e.target.value as BankTransferType)}
            required
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            label="Movimento"
            value={movement}
            onChange={(e) => setMovement(e.target.value as BankTransferMovement)}
            required
          >
            {MOVEMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <Select
          label="Pessoa"
          value={personId}
          onChange={(e) => setPersonId(e.target.value)}
          required
        >
          <option value="">Selecione uma pessoa</option>
          {persons.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </Select>

        <Input
          label="De / Para"
          type="text"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          maxLength={60}
          placeholder="Destinatário ou origem da transferência"
          required
        />

        <Input
          label="Descrição"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={150}
          placeholder="Ex: Pagamento de aluguel"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Valor (R$)"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0,00"
            required
          />

          <Input
            label="Taxa (R$)"
            type="number"
            step="0.01"
            min="0"
            value={isFeeEnabled ? fee : '0.00'}
            onChange={(e) => setFee(e.target.value)}
            disabled={!isFeeEnabled}
            placeholder="0,00"
          />

          <Input
            label="Data"
            type="date"
            value={transferDate}
            onChange={(e) => setTransferDate(e.target.value)}
            required
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving}>
            {isEdit ? 'Atualizar' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ModalBankTransfer;
