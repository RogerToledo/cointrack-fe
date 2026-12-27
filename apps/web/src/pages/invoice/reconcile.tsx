import InvoiceReconcile from '@/components/invoice/InvoiceReconcile';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function InvoiceReconcilePage() {
  return (
    <ProtectedRoute>
      <InvoiceReconcile />
    </ProtectedRoute>
  );
}
