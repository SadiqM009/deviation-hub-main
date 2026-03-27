import { API_BASE_URL } from "./utils";
import { DeviationRequest, RiskAssessment, DeviationCategory } from "./types";

export const categoryLabel = (c: DeviationCategory) => {
  const CATEGORY_LABELS: Record<DeviationCategory, string> = {
    fee_waiver: "Fee Waiver",
    kyc_deferral: "KYC Deferral",
    limit_increase: "Limit Increase",
  };
  return CATEGORY_LABELS[c];
};

export const api = {
  async generateJustification(
    category: DeviationCategory,
    customerContext: string,
    impactValue: number
  ): Promise<string> {
    const res = await fetch(`${API_BASE_URL}/draft-justification`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deviation_type: categoryLabel(category),
        amount: impactValue,
        context: customerContext,
        customer_id: "", // Optional, backend expects this field
      }),
    });
    if (!res.ok) throw new Error("Failed to generate justification");
    const data = await res.json();
    return data.draft_justification;
  },

  async submitRequest(request: Omit<DeviationRequest, "id" | "status" | "createdAt" | "updatedAt">): Promise<DeviationRequest> {
    const res = await fetch(`${API_BASE_URL}/requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_id: request.customerId,
        deviation_type: categoryLabel(request.category),
        amount: request.impactValue,
        context: request.customerContext,
        justification: request.justification,
      }),
    });
    if (!res.ok) throw new Error("Failed to submit request");
    const data = await res.json();
    return {
      id: data.id,
      customerId: data.customer_id,
      category: request.category,
      impactValue: data.amount,
      customerContext: data.context,
      justification: data.justification,
      submitter: request.submitter,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.created_at,
    };
  },

  async getPendingRequests(): Promise<DeviationRequest[]> {
    const res = await fetch(`${API_BASE_URL}/requests`);
    if (!res.ok) throw new Error("Failed to fetch requests");
    const data = await res.json();
    return data.map((item: any) => ({
      id: item.id,
      customerId: item.customer_id,
      category: (item.deviation_type || "fee_waiver") as DeviationCategory,
      impactValue: item.amount,
      customerContext: item.context,
      justification: item.justification,
      submitter: "", // Not tracked in backend
      status: item.status,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    }));
  },

  async getMySubmissions(submitter: string): Promise<DeviationRequest[]> {
    // For now, same as getPendingRequests (backend does not filter by submitter)
    return this.getPendingRequests();
  },

  async runGuardrailCheck(requestId: string): Promise<RiskAssessment> {
    const res = await fetch(`${API_BASE_URL}/evaluate?req_id=${encodeURIComponent(requestId)}` , {
      method: "POST"
    });
    if (!res.ok) throw new Error("Failed to run guardrail check");
    const data = await res.json();
    return {
      overallRisk: "medium", // Backend does not provide, so default
      score: 50, // Backend does not provide, so default
      findings: data.risk_assessment.split("\n").filter(Boolean),
      recommendation: data.risk_assessment,
    };
  },

  async updateRequestStatus(requestId: string, status: DeviationRequest["status"]): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/requests/${encodeURIComponent(requestId)}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: status === "approved" ? "Approve" : status === "rejected" ? "Reject" : "Request Info",
        actor: "frontend_user", // Replace with actual user if available
        comments: "Status updated from frontend",
      }),
    });
    if (!res.ok) throw new Error("Failed to update request status");
  },
};