import { handleCreateBooking } from "@/lib/bookingRequest";

export async function POST(request: Request, ctx: RouteContext<"/api/events/[id]/bookings">) {
  const { id } = await ctx.params;
  return handleCreateBooking(request, id);
}
