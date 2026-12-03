import { AddressView } from "@/components/adresse/address-view";

/**
 * L'adresse consultée est placée après « # » dans l'URL : cette partie n'est jamais envoyée au serveur,
 * donc jamais inscrite dans les journaux d'accès de l'hébergeur.
 */
export default function AdressePage() {
  return <AddressView />;
}
