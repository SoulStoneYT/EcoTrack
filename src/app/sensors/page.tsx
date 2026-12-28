import { SensorsView } from "@/frontend/components/domain/SensorsView";
import { listEsp32Nodes } from "@/backend/services/nodes";

export const instant = false;

export default async function PublicSensorStatusPage() {
  const nodes = await listEsp32Nodes();
  return <SensorsView nodes={nodes} />;
}
