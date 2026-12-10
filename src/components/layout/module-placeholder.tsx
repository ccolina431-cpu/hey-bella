import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Construction } from "lucide-react";

export function ModulePlaceholder({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <Alert>
        <Construction className="h-4 w-4" />
        <AlertTitle>Módulo en desarrollo</AlertTitle>
        <AlertDescription>
          Este módulo todavía no está implementado. Consulta PROGRESS.md para ver en qué fase está previsto.
        </AlertDescription>
      </Alert>
    </div>
  );
}
