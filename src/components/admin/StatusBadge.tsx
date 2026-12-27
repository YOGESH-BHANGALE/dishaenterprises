import type { InquiryStatus, NotificationStatus } from "@/types/database";
import { Badge } from "@/components/ui/badge";

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  switch (status) {
    case "New":
      return <Badge variant="info">New</Badge>;
    case "Contacted":
      return <Badge variant="warning">Contacted</Badge>;
    case "Quotation Sent":
      return <Badge variant="accent">Quotation Sent</Badge>;
    case "Closed":
      return <Badge variant="success">Closed</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

export function NotificationStatusBadge({
  status,
}: {
  status: NotificationStatus;
}) {
  switch (status) {
    case "sent":
      return <Badge variant="success">Sent</Badge>;
    case "failed":
      return <Badge variant="destructive">Failed</Badge>;
    case "skipped":
      return <Badge variant="secondary">Skipped</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}
