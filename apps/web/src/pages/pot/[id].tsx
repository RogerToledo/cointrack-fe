import { useRouter } from 'next/router';
import PotStatement from '@/components/pot/PotStatement';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function PotStatementPage() {
  const router = useRouter();
  const { id } = router.query;
  const potId = typeof id === 'string' ? id : '';

  return (
    <ProtectedRoute>
      <div>{potId ? <PotStatement potId={potId} /> : null}</div>
    </ProtectedRoute>
  );
}
