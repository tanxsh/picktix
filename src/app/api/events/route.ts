import { handleCreateEvent, handleListEvents } from "@/lib/eventRequest";

export async function GET() {
  return handleListEvents();
}

export async function POST(request: Request) {
  return handleCreateEvent(request);
}
