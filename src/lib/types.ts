export type Role = "relationship_manager" | "risk_manager";
export type AIModel = "gpt-4o" | "azure-openai" | "claude-3.5";
export type DeviationCategory = "fee_waiver" | "kyc_deferral" | "limit_increase";
export type RequestStatus = "pending" | "approved" | "rejected" | "info_requested";

export interface DeviationRequest {
  id: string;
  customerId: string;
  category: DeviationCategory;
  impactValue: number;
  customerContext: string;
  justification: string;
  submitter: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RiskAssessment {
  overallRisk: "low" | "medium" | "high";
  score: number;
  findings: string[];
  recommendation: string;
}

export interface AppState {
  activeRole: Role;
  activeModel: AIModel;
  setActiveRole: (role: Role) => void;
  setActiveModel: (model: AIModel) => void;
}
