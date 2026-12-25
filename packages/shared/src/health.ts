export interface HealthBindingsStatus {
  readonly db: boolean;
  readonly contentBucket: boolean;
  readonly configKv: boolean;
}

export interface HealthResponse {
  readonly status: "ok";
  readonly service: "aaravs-little-world";
  readonly version: string;
  readonly timestamp: string;
  readonly bindings: HealthBindingsStatus;
}
