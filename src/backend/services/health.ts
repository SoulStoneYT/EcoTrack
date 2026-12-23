/**
 * Health check service used by `/api/health` to verify backend availability.
 */

export interface HealthStatus {
  status: "ok";
  service: "ecotrack-backend";
  timestamp: string;
}

/** Returns the current liveness status and ISO-8601 timestamp. */
export function getBackendHealth(): HealthStatus {
  return {
    status: "ok",
    service: "ecotrack-backend",
    timestamp: new Date().toISOString(),
  };
}
