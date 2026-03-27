import { useAppContext } from "@/lib/app-context";
import { Role, AIModel } from "@/lib/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Landmark, Cpu } from "lucide-react";

const ROLES: { value: Role; label: string }[] = [
  { value: "relationship_manager", label: "Relationship Manager" },
  { value: "risk_manager", label: "Risk Manager" },
];

const MODELS: { value: AIModel; label: string }[] = [
  { value: "genailab-maas-gpt-35-turbo", label: "GPT-Turbo" },
  { value: "azure-openai", label: "Azure OpenAI" },
  { value: "claude-3.5", label: "Claude 3.5" },
];

export function TopNav() {
  const { activeRole, setActiveRole, activeModel, setActiveModel } = useAppContext();

  return (
    <header className="h-14 border-b border-border bg-card flex items-center justify-between px-6 shrink-0">
      <div className="flex items-center gap-2.5">
        <Landmark className="h-5 w-5 text-primary" />
        <span className="font-semibold text-foreground tracking-tight text-[15px]">
          Deviation Orchestrator
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Role</span>
          <Select value={activeRole} onValueChange={(v) => setActiveRole(v as Role)}>
            <SelectTrigger className="w-[180px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r.value} value={r.value} className="text-xs">
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-px h-6 bg-border" />

        <div className="flex items-center gap-2">
          <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
          <Select value={activeModel} onValueChange={(v) => setActiveModel(v as AIModel)}>
            <SelectTrigger className="w-[140px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODELS.map((m) => (
                <SelectItem key={m.value} value={m.value} className="text-xs">
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </header>
  );
}
