import { getAdminPageUser } from "@/lib/admin";
import PaymentsClient from "./client-page";

export const dynamic = "force-dynamic";

export default function PaymentsPage() {
  if (!getAdminPageUser()) return null;
  return <PaymentsClient />;
}
