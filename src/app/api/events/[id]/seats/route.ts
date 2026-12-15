import { handleGetEventSeats } from "@/lib/bookingRequest";

export async function GET(_request: Request, ctx: RouteContext<"/api/events/[id]/seats">) {
  const { id } = await ctx.params;
  return handleGetEventSeats(id);
}
