import type { Metadata } from "next";

import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <Card className="mt-6">
        <CardHeader>
          <h2 className="text-base font-medium">Nothing here yet</h2>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Meal planning tools are not built yet.
        </CardContent>
      </Card>
    </>
  );
}
