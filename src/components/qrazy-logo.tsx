import { QrCode } from "lucide-react";
import { cn } from "@/lib/utils";

export function QrazyLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="p-2 bg-primary rounded-lg">
        <QrCode className="h-8 w-8 text-primary-foreground" />
      </div>
      <h1 className="text-4xl font-bold tracking-tighter text-gray-900 dark:text-gray-50 font-headline">
        QRazy
      </h1>
    </div>
  );
}
