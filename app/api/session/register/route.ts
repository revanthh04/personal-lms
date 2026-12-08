import { sessionRequest } from "@/lib/session-http";
export async function POST(request: Request) { return sessionRequest("register",request); }
