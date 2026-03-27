import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { api, categoryLabel } from "@/lib/mock-service";
import { DeviationCategory } from "@/lib/types";
import { useAppContext } from "@/lib/app-context";

const CATEGORIES: DeviationCategory[] = ["fee_waiver", "kyc_deferral", "limit_increase"];

export default function InitiateRequest() {
  const { toast } = useToast();
  const { activeModel } = useAppContext();
  const [customerId, setCustomerId] = useState("");
  const [category, setCategory] = useState<string>("");
  const [impactValue, setImpactValue] = useState("");
  const [context, setContext] = useState("");
  const [justification, setJustification] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canDraft = category !== "" && context.trim().length > 0;
  const canSubmit = customerId.trim() && category && justification.trim();

  const handleDraft = async () => {
    if (!canDraft) return;
    setDrafting(true);
    try {
      const text = await api.generateJustification(category as DeviationCategory, context, Number(impactValue) || 0);
      setJustification(text);
      toast({ title: "Draft generated", description: `Using ${activeModel}` });
    } catch {
      toast({ title: "Generation failed", variant: "destructive" });
    } finally {
      setDrafting(false);
    }
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await api.submitRequest({
        customerId,
        category: category as DeviationCategory,
        impactValue: Number(impactValue) || 0,
        customerContext: context,
        justification,
        submitter: "Current User",
      });
      toast({ title: "Request submitted", description: "Routed to the approval queue." });
      setCustomerId("");
      setCategory("");
      setImpactValue("");
      setContext("");
      setJustification("");
    } catch {
      toast({ title: "Submission failed", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Initiate Deviation Request</h1>
        <p className="text-sm text-muted-foreground mt-1">Complete the form and use AI to draft your justification.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left – Data Entry */}
        <div className="glass-card p-6 space-y-5">
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">Request Details</h2>

          <div className="space-y-1.5">
            <Label htmlFor="customerId">Customer ID</Label>
            <Input id="customerId" placeholder="e.g. CUST-88421" value={customerId} onChange={(e) => setCustomerId(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label>Deviation Category</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as DeviationCategory)}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>{categoryLabel(c)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="impact">Impact Value ($)</Label>
            <Input id="impact" type="number" min={0} placeholder="0.00" value={impactValue} onChange={(e) => setImpactValue(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="context">Customer Context / Raw Notes</Label>
            <Textarea id="context" rows={5} placeholder="Provide relevant context about the customer and the deviation..." value={context} onChange={(e) => setContext(e.target.value)} />
          </div>
        </div>

        {/* Right – AI Assistance */}
        <div className="glass-card p-6 space-y-5 flex flex-col">
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">AI-Assisted Justification</h2>

          <Button
            onClick={handleDraft}
            disabled={!canDraft || drafting}
            className="w-full"
          >
            {drafting ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating with {activeModel}…</>
            ) : (
              <><Sparkles className="h-4 w-4 mr-2" />Auto-Draft Justification</>
            )}
          </Button>

          <AnimatePresence mode="wait">
            {drafting && (
              <motion.div
                key="shimmer"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 rounded-md bg-gradient-to-r from-muted via-accent to-muted bg-[length:200%_100%] animate-shimmer min-h-[200px]"
              />
            )}
          </AnimatePresence>

          <div className="space-y-1.5 flex-1 flex flex-col">
            <Label htmlFor="justification">Final Justification</Label>
            <Textarea
              id="justification"
              className="flex-1 min-h-[200px] font-mono text-[13px]"
              placeholder="AI-generated justification will appear here. You can edit it before submitting."
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end">
        <Button size="lg" disabled={!canSubmit || submitting} onClick={handleSubmit}>
          {submitting ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Submitting…</>
          ) : (
            <><Send className="h-4 w-4 mr-2" />Submit for Approval</>
          )}
        </Button>
      </div>
    </div>
  );
}
