import Users from "@/components/users/users";
import { ProtectedContent } from "@/components/common/ProtectedContent";

export default function Page() {
  return (
    <ProtectedContent permission="users.read">
      <Users />
    </ProtectedContent>
  );
}

