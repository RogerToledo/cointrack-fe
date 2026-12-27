import { useState, useEffect, useCallback } from 'react';
import { getCreditCards, CreditCard } from '@/services/creditCard';
import { getPaymentTypes } from '@/services/paymentType';
import { getPurchaseTypes } from '@/services/purchaseType';
import { useFamily } from '@/contexts/FamilyContext';
import { useAuth } from '@/contexts/AuthContext';
import { extractErrorMessage } from '@cointrack/utils';
import { Alert, Button, Input, Modal, Select } from '@/components/ui';
import { ReconcileDraftPurchase, parseBRLAmount } from './reconcileTypes';

interface ModalReconcilePurchaseProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDraft: (draft: ReconcileDraftPurchase) => void;
  defaultCreditCardId: string;
  defaultMonth: string;
}

interface PersonOption {
  id: string;
  name: string;
}

interface PaymentTypeOption {
  id: string;
  name: string;
  spot_payment: number;
}

interface PurchaseTypeOption {
  id: string;
  name: string;
}

function getDefaultDateForMonth(yearMonth: string): string {
  const today = new Date();
  const todayMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  if (yearMonth === todayMonth) {
    return `${yearMonth}-${String(today.getDate()).padStart(2, '0')}`;
  }
  if (/^\d{4}-\d{2}$/.test(yearMonth)) {
    return `${yearMonth}-01`;
  }
  return '';
}

function ModalReconcilePurchase({
  isOpen,
  onClose,
  onAddDraft,
  defaultCreditCardId,
  defaultMonth,
}: ModalReconcilePurchaseProps) {
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    date: '',
    installment_number: 0,
    place: '',
    payment_type: '',
    credit_card: defaultCreditCardId,
    purchase_type: '',
    person: '',
  });

  const [persons, setPersons] = useState<PersonOption[]>([]);
  const [paymentTypes, setPaymentTypes] = useState<PaymentTypeOption[]>([]);
  const [types, setTypes] = useState<PurchaseTypeOption[]>([]);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { selectedFamily, isLoading: isFamilyLoading } = useFamily();
  const { user } = useAuth();

  const fetchMetadata = useCallback(async () => {
    try {
      const [paymentTypesData, cardsData, purchaseTypesData] = await Promise.all([
        getPaymentTypes(),
        getCreditCards(),
        getPurchaseTypes(),
      ]);

      const loadedPaymentTypes = Array.isArray(paymentTypesData.message)
        ? paymentTypesData.message
        : [];
      const loadedCards = Array.isArray(cardsData.message) ? cardsData.message : [];
      const loadedTypes = Array.isArray(purchaseTypesData.message)
        ? purchaseTypesData.message
        : [];

      setPaymentTypes(loadedPaymentTypes);
      setCards(loadedCards);
      setTypes(loadedTypes);

      const creditCardPaymentType = loadedPaymentTypes.find((pt) =>
        pt.name.toLowerCase().includes('cartão de crédito')
      );

      let defaultPersonId = '';
      if (!isFamilyLoading) {
        if (selectedFamily?.members && selectedFamily.members.length > 0) {
          const familyPersons = selectedFamily.members.map((member) => ({
            id: member.person_id,
            name: member.person_name,
          }));
          setPersons(familyPersons);
          if (user && familyPersons.some((p) => p.id === user.id)) {
            defaultPersonId = user.id;
          } else if (familyPersons.length === 1) {
            defaultPersonId = familyPersons[0].id;
          }
        } else if (user) {
          setPersons([{ id: user.id, name: user.name }]);
          defaultPersonId = user.id;
        }
      }

      setFormData((prev) => ({
        ...prev,
        payment_type: prev.payment_type || creditCardPaymentType?.id || '',
        credit_card: prev.credit_card || defaultCreditCardId,
        person: prev.person || defaultPersonId,
      }));
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar metadados do formulário.'));
    }
  }, [selectedFamily, isFamilyLoading, user, defaultCreditCardId]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setFormData({
      description: '',
      amount: '',
      date: getDefaultDateForMonth(defaultMonth),
      installment_number: 0,
      place: '',
      payment_type: '',
      credit_card: defaultCreditCardId,
      purchase_type: '',
      person: '',
    });
    fetchMetadata();
  }, [isOpen, defaultCreditCardId, defaultMonth, fetchMetadata]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const next = {
        ...prev,
        [name]: name === 'installment_number' ? Number(value) : value,
      };

      if (name === 'payment_type') {
        const selected = paymentTypes.find((pt) => pt.id === value);
        const isCard = selected?.name.toLowerCase().includes('cartão de crédito');
        const isFinancing = selected?.name.toLowerCase().includes('financiamento');

        if (!isCard) {
          next.credit_card = '';
        } else if (!next.credit_card) {
          next.credit_card = defaultCreditCardId;
        }

        if (selected?.spot_payment === 0 && !isFinancing) {
          next.installment_number = 0;
        }
      }

      return next;
    });
  };

  const isCreditCardSelected = () => {
    const selectedType = paymentTypes.find((pt) => pt.id === formData.payment_type);
    return selectedType?.name?.toLowerCase().includes('cartão de crédito') ?? false;
  };

  const isSpotPaymentSelected = () => {
    const selectedType = paymentTypes.find((pt) => pt.id === formData.payment_type);
    const isFinancing = selectedType?.name?.toLowerCase().includes('financiamento');
    if (isFinancing) return false;
    return selectedType?.spot_payment === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseBRLAmount(formData.amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }

    if (isCreditCardSelected() && !formData.credit_card) {
      setError('Selecione o cartão de crédito.');
      return;
    }

    const personObj = persons.find((p) => p.id === formData.person);
    const purchaseTypeObj = types.find((t) => t.id === formData.purchase_type);
    const cardObj = cards.find((c) => c.id === formData.credit_card);

    const draft: ReconcileDraftPurchase = {
      tempId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      description: formData.description.trim(),
      amount: parsedAmount,
      date: formData.date,
      installment_number: formData.installment_number,
      place: formData.place.trim(),
      payment_type_id: formData.payment_type,
      credit_card_id: formData.credit_card,
      purchase_type_id: formData.purchase_type,
      person_id: formData.person,
      person_name: personObj?.name || '-',
      purchase_type_name: purchaseTypeObj?.name || '-',
      credit_card_label: cardObj
        ? `${cardObj.card_name || cardObj.owner} — •••• ${cardObj.final_card_num}`
        : '-',
    };

    onAddDraft(draft);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Incluir Compra na Conferência"
      subtitle="Este lançamento ficará em rascunho até você consolidar e salvar"
      size="lg"
    >
      {error && (
        <Alert
          variant="error"
          message={error}
          onDismiss={() => setError(null)}
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="reconcile-purchase-description"
            name="description"
            label="Descrição"
            value={formData.description}
            onChange={handleChange}
            placeholder="O que foi comprado"
            required
          />
          <Input
            id="reconcile-purchase-place"
            name="place"
            label="Local"
            value={formData.place}
            onChange={handleChange}
            placeholder="Ex: Supermercado, Loja..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            id="reconcile-purchase-amount"
            name="amount"
            label="Valor Total (R$)"
            type="text"
            value={formData.amount}
            onChange={handleChange}
            placeholder="0,00"
            required
          />
          <Input
            id="reconcile-purchase-installments"
            name="installment_number"
            label="Parcelas"
            type="number"
            min={0}
            value={formData.installment_number}
            onChange={handleChange}
            disabled={isSpotPaymentSelected()}
            required
          />
          <Input
            id="reconcile-purchase-date"
            name="date"
            label="Data"
            type="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            id="reconcile-purchase-person"
            name="person"
            label="Pessoa"
            value={formData.person}
            onChange={handleChange}
            required
          >
            <option value="">Escolha a pessoa</option>
            {persons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>

          <Select
            id="reconcile-purchase-type"
            name="purchase_type"
            label="Tipo de Compra"
            value={formData.purchase_type}
            onChange={handleChange}
            required
          >
            <option value="">Selecione a categoria</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>

          <Select
            id="reconcile-purchase-payment-type"
            name="payment_type"
            label="Tipo de Pagamento"
            value={formData.payment_type}
            onChange={handleChange}
            required
          >
            <option value="">Selecione a forma</option>
            {paymentTypes.map((pt) => (
              <option key={pt.id} value={pt.id}>
                {pt.name}
              </option>
            ))}
          </Select>

          <Select
            id="reconcile-purchase-card"
            name="credit_card"
            label="Cartão de Crédito"
            value={formData.credit_card}
            onChange={handleChange}
            disabled={!isCreditCardSelected()}
          >
            <option value="">Nenhum</option>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.card_name || c.owner} — •••• {c.final_card_num}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">Adicionar à Conferência</Button>
        </div>
      </form>
    </Modal>
  );
}

export default ModalReconcilePurchase;
