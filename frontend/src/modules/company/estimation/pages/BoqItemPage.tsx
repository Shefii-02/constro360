import { useNavigate, useParams } from 'react-router-dom';
import { useGetBoqQuery } from '../api/estimationApi';
import { BoqItemForm } from '../components/BoqItemForm';
import { Card, ErrorState, LoadingState, PageHeader } from '../../shared/components/ui';

/** Add (/boqs/:id/items/new) or edit (/boqs/:id/items/:itemId/edit) one BOQ line. */
export function BoqItemPage() {
  const { boqId, itemId } = useParams<{ boqId: string; itemId?: string }>();
  const id = Number(boqId);
  const navigate = useNavigate();
  const { data: boq, isLoading, isError } = useGetBoqQuery(id, { skip: !id });

  if (isLoading) return <div className="p-6 lg:p-8"><LoadingState label="Loading BOQ…" /></div>;
  if (isError || !boq) return <div className="p-6 lg:p-8"><ErrorState message="Couldn't load this BOQ." /></div>;

  const item = itemId ? boq.items?.find((i) => i.id === Number(itemId)) : undefined;
  if (itemId && !item) return <div className="p-6 lg:p-8"><ErrorState message="This BOQ line no longer exists." /></div>;

  const back = () => navigate(`/boqs/${id}`);

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-2xl">
      <PageHeader title={item ? 'Edit BOQ line' : 'Add BOQ line'} subtitle={`${boq.boq_code} · ${boq.title}`} />
      <Card>
        <div className="p-5">
          <BoqItemForm boqId={id} item={item} onSaved={back} onCancel={back} />
        </div>
      </Card>
    </div>
  );
}
