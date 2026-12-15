import { handleGetBooking } from "@/lib/bookingRequest";

export async function GET(_request: Request, ctx: RouteContext<"/api/bookings/[code]">) {
  const { code } = await ctx.params;
  return handleGetBooking(code);
}
