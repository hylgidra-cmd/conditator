import type { ReactNode } from "react";
import { ClientMessages } from "@/i18n/client-messages";

// Redirect individual sahifalarda (login/register) ?switch=1 hisobga olinib tekshiriladi,
// shunda bitta brauzerda 2-3 ta akkauntga kirish va almashtirish imkoniyati ishlaydi.
export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <ClientMessages namespaces={["Auth"]}>{children}</ClientMessages>;
}
