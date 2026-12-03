import type { Metadata } from "next";
import { TransactionView } from "@/components/transaction/transaction-view";

export const metadata: Metadata = { title: "Transaction — Kryptoflux" };

/** L'identifiant recherché est placé après « # » : jamais envoyé au serveur dans l'URL. */
export default function TransactionPage() {
  return <TransactionView />;
}
