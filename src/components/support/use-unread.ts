import { useEffect, useState } from "react";
import { listTickets, unreadForCustomer, watchSupport } from "@/lib/ansr/support";

/** How many support conversations have an ANSR reply this business hasn't opened. */
export function useSupportUnread(businessId: string | null | undefined) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!businessId) return;
    const load = () => {
      listTickets(businessId)
        .then((t) => setN(t.filter(unreadForCustomer).length))
        .catch(() => null);
    };
    load();
    return watchSupport(load);
  }, [businessId]);
  return n;
}
