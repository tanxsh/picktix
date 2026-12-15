import { handleCancelBooking, handleGetBooking, handleUpdateBooking } from "@/lib/bookingRequest";

export async function GET(_request: Request, ctx: RouteContext<"/api/bookings/[code]">) {
  const { code } = await ctx.params;
  return handleGetBooking(code);
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/bookings/[code]">) {
  const { code } = await ctx.params;
  return handleUpdateBooking(request, code);
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/bookings/[code]">) {
  const { code } = await ctx.params;
  return handleCancelBooking(code);
}
