/**
 * ForensiDrive domain model — public surface.
 *
 * Import types and schemas from "@/domain", never from individual files, so the
 * contract stays discoverable and refactor-safe.
 */
export * from "./schemas/common";
export * from "./schemas/risk";
export * from "./schemas/vehicle";
export * from "./schemas/accident";
export * from "./schemas/claim";
export * from "./schemas/evidence";
export * from "./schemas/alert";
export * from "./schemas/entity";
export * from "./schemas/activity";
export * from "./schemas/investigation";
export * from "./schemas/scenario";
export * from "./schemas/dashboard";
