import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, Search, Loader2, X, CheckCircle2, XCircle, MessageSquare, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { api, categoryLabel } from "@/lib/mock-service";
import { DeviationRequest, RiskAssessment } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";

export default function ApprovalQueue() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<DeviationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<DeviationRequest | null>(null);
  const [checking, setChecking] = useState(false);
  const [assessment, setAssessment] = useState<RiskAssessment | null>(null);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    api.getPendingRequests().then((r) => { setRequests(r); setLoading(false); });
  }, []);

  const handleSelect = (req: DeviationRequest) => {
    setSelected(req);
    setAssessment(null);
  };

  const runCheck = async () => {
    if (!selected) return;
    setChecking(true);
    const result = await api.runGuardrailCheck(selected.id);
    setAssessment(result);
    setChecking(false);
  };

  const handleAction = async (action: "approved" | "rejected" | "info_requested") => {
    if (!selected) return;
    setActing(true);
    await api.updateRequestStatus(selected.id, action);
    const labels = { approved: "Approved", rejected: "Rejected", info_requested: "More info requested" };
    toast({ title: labels[action], description: `Request ${selected.id} has been updated.` });
    setRequests((prev) => prev.filter((r) => r.id !== selected.id));
    setSelected(null);
    setAssessment(null);
    setActing(false);
  };

  const riskColor = (risk: string) =>
    risk === "low" ? "text-status-approved" : risk === "medium" ? "text-status-pending" : "text-destructive";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Approval Queue</h1>
        <p className="text-sm text-muted-foreground mt-1">Review pending deviation requests and run AI guardrail checks.</p>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading requests…
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <ShieldCheck className="h-10 w-10 mb-3 opacity-40" />
            <p className="text-sm">No pending requests in the queue.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[140px]">Request ID</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Submitter</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((r) => (
                <TableRow
                  key={r.id}
                  className={cn("cursor-pointer transition-colors", selected?.id === r.id && "bg-accent")}
                  onClick={() => handleSelect(r)}
                >
                  <TableCell className="font-mono text-xs">{r.id}</TableCell>
                  <TableCell>{categoryLabel(r.category)}</TableCell>
                  <TableCell className="text-right font-mono">${r.impactValue.toLocaleString()}</TableCell>
                  <TableCell>{r.submitter}</TableCell>
                  <TableCell><StatusBadge status={r.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Detail Panel */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
                Request Detail — {selected.id}
              </h2>
              <Button variant="ghost" size="icon" onClick={() => { setSelected(null); setAssessment(null); }}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left – Details */}
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-muted-foreground text-xs">Customer ID</p>
                    <p className="font-mono">{selected.customerId}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Category</p>
                    <p>{categoryLabel(selected.category)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Impact Value</p>
                    <p className="font-mono">${selected.impactValue.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Submitter</p>
                    <p>{selected.submitter}</p>
                  </div>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs mb-1">Context</p>
                  <p className="text-foreground/80 leading-relaxed">{selected.customerContext}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs mb-1">Justification</p>
                  <p className="text-foreground/80 leading-relaxed whitespace-pre-wrap font-mono text-xs bg-muted p-3 rounded-md">{selected.justification}</p>
                </div>
              </div>

              {/* Right – AI Guardrail */}
              <div className="space-y-4">
                <Button onClick={runCheck} disabled={checking} className="w-full">
                  {checking ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Running guardrail analysis…</>
                  ) : (
                    <><Search className="h-4 w-4 mr-2" />Run AI Guardrail Pre-Check</>
                  )}
                </Button>

                {checking && (
                  <div className="rounded-md bg-gradient-to-r from-muted via-accent to-muted bg-[length:200%_100%] animate-shimmer h-48" />
                )}

                <AnimatePresence>
                  {assessment && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="glass-card p-5 space-y-4 border-l-4"
                      style={{
                        borderLeftColor:
                          assessment.overallRisk === "low" ? "hsl(var(--status-approved))"
                          : assessment.overallRisk === "medium" ? "hsl(var(--status-pending))"
                          : "hsl(var(--destructive))",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">Risk Assessment Report</h3>
                        <div className="flex items-center gap-2">
                          <AlertTriangle className={cn("h-4 w-4", riskColor(assessment.overallRisk))} />
                          <span className={cn("text-xs font-bold uppercase", riskColor(assessment.overallRisk))}>
                            {assessment.overallRisk} risk · Score {assessment.score}/100
                          </span>
                        </div>
                      </div>
                      <ul className="space-y-2">
                        {assessment.findings.map((f, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-foreground/80">
                            <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-muted-foreground shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>
                      <div className="bg-muted p-3 rounded-md">
                        <p className="text-xs font-medium text-foreground">Recommendation</p>
                        <p className="text-xs text-muted-foreground mt-1">{assessment.recommendation}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-5 border-t border-border">
              <Button
                variant="outline"
                disabled={acting}
                onClick={() => handleAction("info_requested")}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Request More Info
              </Button>
              <Button
                variant="destructive"
                disabled={acting}
                onClick={() => handleAction("rejected")}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
              <Button
                disabled={acting}
                onClick={() => handleAction("approved")}
                className="bg-status-approved hover:bg-status-approved/90 text-primary-foreground"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Approve
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
