import { AdminTablePageSkeleton } from "@/frontend/components/skeletons/PageSkeletons";

export default function Loading() {
  return <AdminTablePageSkeleton columns={4} rows={8} showActionButton />;
}
