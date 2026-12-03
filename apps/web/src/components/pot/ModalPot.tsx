import React, { useState, useEffect, useCallback } from 'react';
import {
  createPot,
  updatePot,
  type Pot,
} from '@/services/pot';
import { useFamily } from '@/contexts/FamilyContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { extractErrorMessage } from '@cointrack/utils';
import { Alert, Button, Input, Modal, Select } from '@/components/ui';

export type PotModalMode = 'create' | 'view' | 'edit';

interface ModalPotProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pot?: Pot | null;
  mode: PotModalMode;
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

const ModalPot: React.FC<ModalPotProps> = ({
  isOpen,
  onClose,
  onSuccess,
  pot = null,
  mode,
}) => {
  const toast = useToast();
  const { selectedFamily, isLoading: isFamilyLoading } = useFamily();
  const { user } = useAuth();

  const isViewOnly = mode === 'view';
  const isEdit = mode === 'edit';
  const isCreate = mode === 'create';

  const [personId, setPersonId] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [persons, setPersons] = useState<PersonOption[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (pot && !isCreate) {
      setPersonId(pot.person_id || '');
      setDescription(pot.description || '');
    } else {
      setPersonId('');
      setDescription('');
      setAmount('');
      setDate(getTodayISO());
    }
  }, [isOpen, pot, isCreate]);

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

  const getTitle = () => {
    if (isViewOnly) return 'Detalhes do Cofrinho';
    if (isEdit) return 'Atualizar Cofrinho';
    return 'Novo Cofrinho';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewOnly) return;
    setError(null);

    if (!personId) {
      setError('Selecione uma pessoa.');
      return;
    }
    if (!description.trim()) {
      setError('Informe a descrição.');
      return;
    }

    const numericAmount = amount ? parseFloat(amount) : 0;
    if (isCreate && amount && (Number.isNaN(numericAmount) || numericAmount < 0)) {
      setError('Informe um valor inicial válido.');
      return;
    }
    if (isCreate && numericAmount > 0 && !date) {
      setError('Informe a data do aporte inicial.');
      return;
    }

    setIsSaving(true);
    try {
      if (isEdit && pot) {
        await updatePot({
          id: pot.id,
          person_id: personId,
          description: description.trim(),
        });
        toast.success('Cofrinho atualizado com sucesso!');
      } else {
        await createPot({
          person_id: personId,
          description: description.trim(),
          ...(numericAmount > 0 ? { amount: numericAmount, date } : {}),
        });
        toast.success('Cofrinho cadastrado com sucesso!');
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao salvar cofrinho.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={getTitle()}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error" message={error} />}

        <Select
          label="Pessoa"
          name="person_id"
          value={personId}
          onChange={(e) => setPersonId(e.target.value)}
          required
          disabled={isSaving || isViewOnly}
        >
          <option value="">Selecione uma pessoa</option>
          {persons.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>

        <Input
          label="Descrição"
          name="description"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ex: Reserva de emergência"
          maxLength={150}
          required
          disabled={isSaving || isViewOnly}
        />

        {isCreate && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Valor inicial (R$) (opcional)"
              name="amount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              disabled={isSaving}
            />

            <Input
              label="Data"
              name="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={isSaving || !amount || parseFloat(amount) <= 0}
            />
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSaving}>
            {isViewOnly ? 'Fechar' : 'Cancelar'}
          </Button>
          {!isViewOnly && (
            <Button type="submit" loading={isSaving}>
              {isEdit ? 'Salvar alterações' : 'Cadastrar'}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default ModalPot;
