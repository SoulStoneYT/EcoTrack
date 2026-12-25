import { createClient } from "@/backend/supabase/server";
import { pingMlService } from "@/backend/services/ml";
import { getTier2Status } from "@/backend/services/genai";

/**
 * Health check service used by `/api/health` to verify backend, database, ML, and GenAI services.
 */
export interface HealthStatus {
  status: "ok" | "degraded";
  service: "ecotrack-backend";
  database: "connected" | "unreachable";
  mlService: "online" | "offline" | "unconfigured";
  genAiService: "online" | "fallback";
  timestamp: string;
}

export async function getBackendHealth(): Promise<HealthStatus> {
  let database: "connected" | "unreachable" = "unreachable";

  const [dbResult, mlService] = await Promise.all([
    (async () => {
      try {
        const supabase = await createClient();
        const { error } = await supabase
          .from("water_bodies")
          .select("id", { count: "exact", head: true });
        return !error;
      } catch {
        return false;
      }
    })(),
    pingMlService(),
  ]);

  if (dbResult) database = "connected";

  return {
    status: database === "connected" ? "ok" : "degraded",
    service: "ecotrack-backend",
    database,
    mlService,
    genAiService: getTier2Status(),
    timestamp: new Date().toISOString(),
  };
}
