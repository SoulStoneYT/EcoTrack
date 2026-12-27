import { AdminTablePageSkeleton } from "@/frontend/components/skeletons/PageSkeletons";

export default function Loading() {
  return <AdminTablePageSkeleton columns={5} rows={10} />;
}
