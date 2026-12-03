import BankTransfer from '@/components/bankTransfer/BankTransfer';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function BankTransferPage() {
  return (
    <ProtectedRoute>
      <div>
        <BankTransfer />
      </div>
    </ProtectedRoute>
  );
}
