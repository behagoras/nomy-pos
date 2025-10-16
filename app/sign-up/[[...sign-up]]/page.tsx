import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";

export default function Page({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const ticket = searchParams?.__clerk_ticket;
  const hasTicket = Array.isArray(ticket) ? ticket.length > 0 : Boolean(ticket);

  if (!hasTicket) {
    redirect("/sign-in");
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <SignUp />
    </div>
  );
}


