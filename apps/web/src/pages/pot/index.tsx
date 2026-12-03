import Pot from '@/components/pot/Pot';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function PotPage() {
  return (
    <ProtectedRoute>
      <div>
        <Pot />
      </div>
    </ProtectedRoute>
  );
}
