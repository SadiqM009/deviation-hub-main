import { useState, useEffect } from "react";
import { Loader2, FileText } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, categoryLabel } from "@/lib/mock-service";
import { DeviationRequest } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function MySubmissions() {
  const [requests, setRequests] = useState<DeviationRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMySubmissions("Current User").then((r) => { setRequests(r); setLoading(false); });
  }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">My Submissions</h1>
        <p className="text-sm text-muted-foreground mt-1">Track the status of your deviation requests.</p>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <FileText className="h-10 w-10 mb-3 opacity-40" />
            <p className="text-sm">No submissions yet.</p>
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
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">{r.id}</TableCell>
                  <TableCell>{categoryLabel(r.category)}</TableCell>
                  <TableCell className="text-right font-mono">${r.impactValue.toLocaleString()}</TableCell>
                  <TableCell>{r.submitter}</TableCell>
                  <TableCell><StatusBadge status={r.status} /></TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
