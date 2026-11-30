import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "../../../lib/auth";
import { ChatWorkspace } from "../../../components/ChatWorkspace";

export const dynamic = "force-dynamic";

export default async function TeacherChatsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <div className="-m-4 h-[calc(100vh-4rem)] sm:-m-6">
      <ChatWorkspace currentUser={user} basePath="/teacher/chats" />
    </div>
  );
}
