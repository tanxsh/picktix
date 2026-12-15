import { handleDeleteEvent, handleGetEvent, handleUpdateEvent } from "@/lib/eventRequest";

export async function GET(_request: Request, ctx: RouteContext<"/api/events/[id]">) {
  const { id } = await ctx.params;
  return handleGetEvent(id);
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/events/[id]">) {
  const { id } = await ctx.params;
  return handleUpdateEvent(request, id);
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/events/[id]">) {
  const { id } = await ctx.params;
  return handleDeleteEvent(id);
}
