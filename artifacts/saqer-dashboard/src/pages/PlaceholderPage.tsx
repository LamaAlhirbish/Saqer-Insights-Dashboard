import { AppLayout } from "@/components/layout/AppLayout";
import { Wrench } from "lucide-react";

export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <AppLayout>
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mb-6 shadow-inner border border-border">
          <Wrench className="w-8 h-8 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-display font-bold text-foreground mb-2">{title}</h2>
        <p className="text-muted-foreground max-w-md">
          This module is part of the Saqer AI suite but is currently under active development. 
          Please return to the Dashboard for the operational overview.
        </p>
      </div>
    </AppLayout>
  );
}
